import os
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional, List

import psycopg2
import psycopg2.extras

from models import Doctor, Room, Surgery, Assignment

log = logging.getLogger("db")

# ─────────────────────────────────────────────────────────────────
# Conexão com timezone garantido a UTC
# ─────────────────────────────────────────────────────────────────
def get_connection():
    url = os.environ.get("DATABASE_URL", "postgresql://oruser:orpass@localhost:5432/ordb")
    try:
        conn = psycopg2.connect(url, cursor_factory=psycopg2.extras.RealDictCursor)
        conn.autocommit = False
        # Força a sessão a trabalhar em UTC – evita conversões indesejadas
        with conn.cursor() as cur:
            cur.execute("SET TIME ZONE 'UTC'")
        return conn
    except psycopg2.Error as e:
        raise RuntimeError(f"Falha ao conectar ao banco de dados: {e}")


# ─────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────
def _to_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None or not isinstance(dt, datetime):
        return None
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


# ─────────────────────────────────────────────────────────────────
# Fetch
# ─────────────────────────────────────────────────────────────────
def fetch_doctors(conn) -> list[Doctor]:
    with conn.cursor() as cur:
        cur.execute('SELECT id, name, specialty, "experienceLevel" FROM "Doctor"')
        rows = cur.fetchall()
    doctors = []
    for row in rows:
        if not row.get("id") or not row.get("specialty"):
            continue
        doctors.append(Doctor(
            id=row["id"],
            name=row.get("name", ""),
            specialty=row["specialty"],
            experience_level=row.get("experienceLevel", 0),
        ))
    return doctors


def fetch_rooms(conn) -> list[Room]:
    with conn.cursor() as cur:
        cur.execute('SELECT id, name, "supportedSpecialties", available FROM "Room"')
        rows = cur.fetchall()
    rooms = []
    for row in rows:
        if not row.get("id"):
            continue
        specialties = row.get("supportedSpecialties", [])
        if isinstance(specialties, str):
            specialties = [s.strip() for s in specialties.strip("{}").split(",") if s.strip()]
        elif specialties is None:
            specialties = []
        rooms.append(Room(
            id=row["id"],
            name=row.get("name", ""),
            supported_specialties=list(specialties),
            available=bool(row.get("available", True)),
        ))
    return rooms


def fetch_surgeries(conn) -> list[Surgery]:
    """
    Devolve as cirurgias que ainda precisam de ser agendadas:
    - Electivas (isFixed = FALSE)
    - Fixas que ainda não têm hora marcada (scheduledStart IS NULL)
    Exclui as fixas já agendadas, que são tratadas separadamente.
    """
    with conn.cursor() as cur:
        cur.execute("""
            SELECT id, "patientId", specialty, duration, "urgencyLevel", "delayRisk",
                   type, status, "isFixed", "assignedDoctorId", "assignedRoomId",
                   "scheduledStart", "scheduledEnd", "createdAt"
            FROM "Surgery"
            WHERE status <> 'CANCELLED'
              AND ("isFixed" = FALSE OR "scheduledStart" IS NULL)
            ORDER BY "createdAt"
        """)
        rows = cur.fetchall()
    surgeries = []
    for row in rows:
        if not row.get("id") or not row.get("specialty") or not row.get("duration"):
            continue
        surgeries.append(Surgery(
            id=row["id"],
            patient_id=row.get("patientId", ""),
            specialty=row["specialty"],
            duration=row["duration"],
            urgency_level=row.get("urgencyLevel", 1),
            delay_risk=float(row.get("delayRisk", 0.0)),
            type=row.get("type", "ELECTIVE"),
            status=row.get("status", "PENDING"),
            is_fixed=bool(row.get("isFixed", False)),
            assigned_doctor_id=row.get("assignedDoctorId"),
            assigned_room_id=row.get("assignedRoomId"),
            scheduled_start=_to_utc(row.get("scheduledStart")),
            scheduled_end=_to_utc(row.get("scheduledEnd")),
            created_at=_to_utc(row.get("createdAt")) or datetime.now(timezone.utc),
        ))
    return surgeries


def fetch_fixed_surgeries(conn) -> List[Surgery]:
    """
    Devolve todas as cirurgias fixas que já estão agendadas (com hora marcada)
    e que ainda não foram canceladas nem terminaram.
    Estas cirurgias serão respeitadas como imutáveis pelo otimizador.
    """
    with conn.cursor() as cur:
        cur.execute("""
            SELECT id, "patientId", specialty, duration, "urgencyLevel", "delayRisk",
                   type, status, "isFixed", "assignedDoctorId", "assignedRoomId",
                   "scheduledStart", "scheduledEnd", "createdAt"
            FROM "Surgery"
            WHERE "isFixed" = TRUE
              AND "scheduledStart" IS NOT NULL
              AND status <> 'CANCELLED'
              AND "scheduledEnd" >= NOW()   -- ignora as que já terminaram
            ORDER BY "scheduledStart"
        """)
        rows = cur.fetchall()
    surgeries = []
    for row in rows:
        if not row.get("id") or not row.get("specialty") or not row.get("duration"):
            continue
        surgeries.append(Surgery(
            id=row["id"],
            patient_id=row.get("patientId", ""),
            specialty=row["specialty"],
            duration=row["duration"],
            urgency_level=row.get("urgencyLevel", 1),
            delay_risk=float(row.get("delayRisk", 0.0)),
            type=row.get("type", "FIXED"),
            status=row.get("status", "SCHEDULED"),
            is_fixed=True,
            assigned_doctor_id=row.get("assignedDoctorId"),
            assigned_room_id=row.get("assignedRoomId"),
            scheduled_start=_to_utc(row.get("scheduledStart")),
            scheduled_end=_to_utc(row.get("scheduledEnd")),
            created_at=_to_utc(row.get("createdAt")) or datetime.now(timezone.utc),
        ))
    return surgeries


# ─────────────────────────────────────────────────────────────────
# Verificação de integridade (já com sessão UTC)
# ─────────────────────────────────────────────────────────────────
def _verify_schedule(conn) -> None:
    """
    Verifica se a tabela Surgery contém conflitos de horário para
    o mesmo médico ou a mesma sala. Levanta IntegrityError se existirem.
    """
    with conn.cursor() as cur:
        # Conflitos de médico
        cur.execute("""
            SELECT a.id AS id_a, a."scheduledStart" AS start_a, a."scheduledEnd" AS end_a,
                   b.id AS id_b, b."scheduledStart" AS start_b, b."scheduledEnd" AS end_b
            FROM "Surgery" a
            JOIN "Surgery" b ON a."assignedDoctorId" = b."assignedDoctorId"
            WHERE a.id <> b.id
              AND a.status = 'SCHEDULED'
              AND b.status = 'SCHEDULED'
              AND a."scheduledStart" < b."scheduledEnd"
              AND b."scheduledStart" < a."scheduledEnd"
            LIMIT 1
        """)
        doc_conflict = cur.fetchone()
        if doc_conflict:
            raise psycopg2.IntegrityError(
                f"Conflito de médico: {doc_conflict['id_a']} "
                f"({doc_conflict['start_a']} → {doc_conflict['end_a']}) vs "
                f"{doc_conflict['id_b']} ({doc_conflict['start_b']} → {doc_conflict['end_b']})"
            )

        # Conflitos de sala
        cur.execute("""
            SELECT a.id AS id_a, a."scheduledStart" AS start_a, a."scheduledEnd" AS end_a,
                   b.id AS id_b, b."scheduledStart" AS start_b, b."scheduledEnd" AS end_b
            FROM "Surgery" a
            JOIN "Surgery" b ON a."assignedRoomId" = b."assignedRoomId"
            WHERE a.id <> b.id
              AND a.status = 'SCHEDULED'
              AND b.status = 'SCHEDULED'
              AND a."scheduledStart" < b."scheduledEnd"
              AND b."scheduledStart" < a."scheduledEnd"
            LIMIT 1
        """)
        room_conflict = cur.fetchone()
        if room_conflict:
            raise psycopg2.IntegrityError(
                f"Conflito de sala: {room_conflict['id_a']} "
                f"({room_conflict['start_a']} → {room_conflict['end_a']}) vs "
                f"{room_conflict['id_b']} ({room_conflict['start_b']} → {room_conflict['end_b']})"
            )


# ─────────────────────────────────────────────────────────────────
# Aplicar plano
# ─────────────────────────────────────────────────────────────────
def apply_schedule(
    conn,
    assignments: list[Assignment],
    unscheduled_ids: list[str],
    surgeries: list[Surgery] | None = None,
) -> None:
    """
    Persiste o plano.
    - Cirurgias fixas: actualiza médico, sala e status.
      Corrige scheduledEnd com base na duração real, se necessário.
    - Cirurgias livres: actualiza todos os campos, incluindo horas.
    Após as atualizações, verifica conflitos; se existirem, faz rollback.
    """
    surgery_map = {}
    if surgeries:
        surgery_map = {s.id: s for s in surgeries}

    with conn.cursor() as cur:
        for a in assignments:
            s = surgery_map.get(a.surgery_id)
            duration = s.duration if s else None

            if getattr(a, 'is_fixed', False):
                # Busca o scheduledStart actual (fixo)
                cur.execute(
                    'SELECT "scheduledStart", "scheduledEnd" FROM "Surgery" WHERE id = %s',
                    (a.surgery_id,)
                )
                row = cur.fetchone()
                current_start = _to_utc(row["scheduledStart"]) if row else None
                current_end = _to_utc(row["scheduledEnd"]) if row else None

                # Calcula o fim esperado com base no início (imutável) e na duração real
                expected_end = None
                if current_start and duration:
                    expected_end = current_start + timedelta(minutes=duration)

                # Se o scheduledEnd estiver em falta ou não corresponder, corrige-o
                if current_end is None or (expected_end and current_end != expected_end):
                    log.info(
                        "Fixas: %s -> Corrigindo scheduledEnd para %s (duração %d min)",
                        a.surgery_id, expected_end, duration
                    )
                    cur.execute(
                        """
                        UPDATE "Surgery"
                        SET    status             = 'SCHEDULED',
                               "assignedDoctorId" = %s,
                               "assignedRoomId"   = %s,
                               "scheduledEnd"     = %s,
                               "updatedAt"        = NOW()
                        WHERE  id = %s
                        """,
                        (a.doctor_id, a.room_id, expected_end, a.surgery_id),
                    )
                else:
                    log.info(
                        "Fixas: %s -> doctor=%s room=%s (mantendo %s → %s)",
                        a.surgery_id, a.doctor_id, a.room_id,
                        current_start, current_end
                    )
                    cur.execute(
                        """
                        UPDATE "Surgery"
                        SET    status             = 'SCHEDULED',
                               "assignedDoctorId" = %s,
                               "assignedRoomId"   = %s,
                               "updatedAt"        = NOW()
                        WHERE  id = %s
                        """,
                        (a.doctor_id, a.room_id, a.surgery_id),
                    )
            else:
                log.info(
                    "Agendada: %s -> doctor=%s room=%s de %s a %s",
                    a.surgery_id, a.doctor_id, a.room_id,
                    a.scheduled_start, a.scheduled_end
                )
                cur.execute(
                    """
                    UPDATE "Surgery"
                    SET    status             = 'SCHEDULED',
                           "assignedDoctorId" = %s,
                           "assignedRoomId"   = %s,
                           "scheduledStart"   = %s,
                           "scheduledEnd"     = %s,
                           "updatedAt"        = NOW()
                    WHERE  id = %s
                    """,
                    (a.doctor_id, a.room_id,
                     a.scheduled_start, a.scheduled_end,
                     a.surgery_id),
                )

        for sid in unscheduled_ids:
            log.info("Não agendada: %s -> PENDING", sid)
            cur.execute(
                """
                UPDATE "Surgery"
                SET    status             = 'PENDING',
                       "assignedDoctorId" = NULL,
                       "assignedRoomId"   = NULL,
                       "scheduledStart"   = NULL,
                       "scheduledEnd"     = NULL,
                       "updatedAt"        = NOW()
                WHERE  id = %s
                """,
                (sid,),
            )

    # Verificação final (mesma transação)
    _verify_schedule(conn)


# ─────────────────────────────────────────────────────────────────
# Log de otimização
# ─────────────────────────────────────────────────────────────────
def write_optimization_log(
    conn,
    triggered_by: str,
    surgery_id: Optional[str],
    status: str,
    duration_ms: int,
    scheduled_count: int = 0,
    failed_count: int = 0,
    objective_value: float = 0.0,
    error_msg: Optional[str] = None,
) -> str:
    if not triggered_by:
        raise ValueError("triggered_by é obrigatório")
    if status not in ("SUCCESS", "FAILED", "TIMEOUT"):
        raise ValueError(f"Status inválido: {status}")
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO "OptimizationLog"
                (id, "triggeredBy", "surgeryId", status, "durationMs",
                 "scheduledCount", "failedCount", "objectiveValue", "errorMsg", "createdAt")
            VALUES
                (gen_random_uuid(), %s, %s, %s, %s, %s, %s, %s, %s, NOW())
            RETURNING id
            """,
            (triggered_by, surgery_id, status, duration_ms,
             scheduled_count, failed_count, objective_value,
             error_msg[:500] if error_msg else None),
        )
        result = cur.fetchone()
        if not result:
            raise RuntimeError("Falha ao criar log de otimização")
        return result["id"]