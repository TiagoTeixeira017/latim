"""
Optimizer microservice  —  POST /optimize
"""

import logging
import os
import time
import traceback
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv()

from db import (
    apply_schedule,
    fetch_doctors,
    fetch_rooms,
    fetch_surgeries,
    fetch_fixed_surgeries,            # ← NOVA
    get_connection,
    write_optimization_log,
)
from scheduler import schedule_surgeries   # ✅ devolve (assignments, unscheduled, objective)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)-8s] %(name)s — %(message)s",
    datefmt="%H:%M:%S",
)
logging.getLogger("pulp").setLevel(logging.WARNING)

log = logging.getLogger("optimizer")


@asynccontextmanager
async def lifespan(app: FastAPI):
    log.info("OR Optimizer starting…")
    conn = get_connection()
    conn.close()
    log.info("Database OK")
    yield
    log.info("Shutdown")


app = FastAPI(title="OR Optimizer", version="4.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class OptimizeRequest(BaseModel):
    triggeredBy: str
    surgeryId: Optional[str] = None
    forceRerun: bool = False


class OptimizeResponse(BaseModel):
    success: bool
    status: str
    scheduledCount: int = 0
    failedCount: int = 0
    objectiveValue: float = 0.0
    durationMs: int = 0
    logId: Optional[str] = None
    method: str = "MILP"


@app.get("/health")
def health():
    try:
        conn = get_connection()
        conn.close()
        db = "connected"
    except Exception as e:
        db = str(e)
    return {"status": "ok", "version": "4.0.0", "database": db}


@app.post("/optimize", response_model=OptimizeResponse)
async def optimize(req: OptimizeRequest) -> OptimizeResponse:
    t0 = time.time()
    conn = None
    log.info(
        "Optimize request: triggeredBy=%s surgeryId=%s",
        req.triggeredBy,
        req.surgeryId,
    )

    try:
        conn = get_connection()
        doctors = fetch_doctors(conn)
        rooms = fetch_rooms(conn)
        surgeries = fetch_surgeries(conn)                # eletivas e já agendadas (não fixas)
        fixed_surgeries = fetch_fixed_surgeries(conn)    # fixas ativas com hora marcada
        all_surgeries = surgeries + fixed_surgeries       # lista completa para o otimizador

        log.info(
            "Loaded: %d doctors, %d rooms, %d surgeries (%d elective + %d fixed)",
            len(doctors), len(rooms), len(all_surgeries),
            len(surgeries), len(fixed_surgeries),
        )

        if not all_surgeries:
            conn2 = get_connection()
            log_id = write_optimization_log(
                conn2,
                triggered_by=req.triggeredBy,
                surgery_id=req.surgeryId,
                status="SUCCESS",
                duration_ms=0,
                error_msg="No surgeries",
            )
            conn2.commit()
            conn2.close()
            return OptimizeResponse(success=True, status="SUCCESS", logId=log_id)

        # ✅ Chamada ao scheduler MILP – devolve (assignments, unscheduled_ids, objective)
        with ThreadPoolExecutor(max_workers=1) as ex:
            future = ex.submit(
                schedule_surgeries,
                all_surgeries,   # <-- lista completa (fixas + eletivas)
                doctors,
                rooms,
                None,            # start_date não usado
            )
            assignments, unscheduled_ids, objective = future.result(timeout=60)

        # Persistir o plano — passamos a lista completa para corrigir fixas
        conn = get_connection()
        try:
            apply_schedule(conn, assignments, unscheduled_ids, all_surgeries)
            conn.commit()
        except Exception:
            conn.rollback()
            raise

        duration_ms = int((time.time() - t0) * 1000)

        # Contagem de cirurgias efectivamente reagendadas (excluindo fixas que já tinham hora)
        fixed_ids = {s.id for s in all_surgeries if s.is_fixed and s.scheduled_start}
        new_sched = [a for a in assignments if a.surgery_id not in fixed_ids]

        log.info(
            "Done: %d scheduled, %d unscheduled, obj=%.2f, %dms",
            len(new_sched),
            len(unscheduled_ids),
            objective,
            duration_ms,
        )

        log_id = write_optimization_log(
            conn,
            triggered_by=req.triggeredBy,
            surgery_id=req.surgeryId,
            status="SUCCESS",
            duration_ms=duration_ms,
            scheduled_count=len(new_sched),
            failed_count=len(unscheduled_ids),
            objective_value=round(objective, 4),
        )
        conn.commit()
        conn.close()

        return OptimizeResponse(
            success=True,
            status="SUCCESS",
            scheduledCount=len(new_sched),
            failedCount=len(unscheduled_ids),
            objectiveValue=round(objective, 2),
            durationMs=duration_ms,
            logId=log_id,
            method="MILP",
        )

    except Exception as exc:
        duration_ms = int((time.time() - t0) * 1000)
        msg = f"{type(exc).__name__}: {exc}"
        log.error("FAILED after %dms:\n%s", duration_ms, traceback.format_exc())

        if conn:
            try:
                conn.rollback()
                write_optimization_log(
                    conn,
                    triggered_by=req.triggeredBy,
                    surgery_id=req.surgeryId,
                    status="FAILED",
                    duration_ms=duration_ms,
                    error_msg=msg,
                )
                conn.commit()
                conn.close()
            except Exception:
                pass

        raise HTTPException(status_code=500, detail=msg) from exc

    finally:
        if conn:
            try:
                conn.close()
            except Exception:
                pass


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 8000)),
        reload=False,
    )