"""
MILP scheduler for surgical operations.
Returns (assignments, unscheduled_ids, objective_value).

Inclui intervalo obrigatório de 20 min entre cirurgias na mesma sala.
"""

import logging
import math
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Tuple

import pulp

from models import Assignment, Doctor, Room, Surgery

log = logging.getLogger("scheduler")

# ------------------------------------------------------------
# Parâmetros ajustáveis
# ------------------------------------------------------------
SLOT_MINUTES = 5                     # granularidade fina para encaixar 20 min
CLEANING_MINUTES = 20                # intervalo entre cirurgias na mesma sala
CLEANING_SLOTS = CLEANING_MINUTES // SLOT_MINUTES   # 4 slots de 5 min

DEFAULT_HORIZON_HOURS = 48
MAX_HORIZON_HOURS = 336              # 14 dias (atenção: com 5 min/slot o nº de slots triplica)


# ------------------------------------------------------------
# Funções auxiliares de tempo
# ------------------------------------------------------------
def _dt_to_slot(dt: datetime, ref: datetime) -> int:
    """Slot index (0‑based) que contém o instante `dt`."""
    return max(0, int((dt - ref).total_seconds() / (60 * SLOT_MINUTES)))


def _slot_to_dt(slot: int, ref: datetime) -> datetime:
    return ref + timedelta(minutes=slot * SLOT_MINUTES)


def _range_slots(start: datetime, end: datetime, ref: datetime) -> Tuple[int, int]:
    """
    Devolve (first_slot, last_slot) dos slots que intersectam [start, end).
    last_slot é o último slot cujo início é estritamente menor que `end`.
    """
    first = _dt_to_slot(start, ref)
    last = max(0, int((end - timedelta.resolution - ref).total_seconds() / (60 * SLOT_MINUTES)))
    return first, last


# ------------------------------------------------------------
# Validação pós‑solução com intervalo real
# ------------------------------------------------------------
def _validate_no_overlaps(
    assignments: List[Assignment],
    surgeries: List[Surgery],
) -> Tuple[List[Assignment], List[str]]:
    """
    Verifica conflitos reais usando os horários originais das cirurgias.
    Aplica um gap de CLEANING_MINUTES apenas às salas.
    Em caso de conflito, remove a de menor prioridade.
    """
    surgery_map = {s.id: s for s in surgeries}
    weights = {s.id: s.urgency_level + 10.0 * s.delay_risk for s in surgeries}

    sorted_assign = sorted(assignments, key=lambda a: weights.get(a.surgery_id, 0), reverse=True)

    valid: List[Assignment] = []
    removed: List[str] = []

    doctor_usage: Dict[str, List[Tuple[datetime, datetime, str]]] = {}
    room_usage: Dict[str, List[Tuple[datetime, datetime, str]]] = {}

    def overlaps(s1, e1, s2, e2):
        """Sobreposição simples (sem gap)."""
        return s1 < e2 and s2 < e1

    def room_overlaps(s1, e1, s2, e2):
        """Sobreposição com gap de limpeza (aplica‑se apenas a salas)."""
        return s1 < e2 + timedelta(minutes=CLEANING_MINUTES) and s2 < e1 + timedelta(minutes=CLEANING_MINUTES)

    for a in sorted_assign:
        s = surgery_map.get(a.surgery_id)
        if s is None:
            valid.append(a)
            continue

        # Usar o intervalo REAL da cirurgia
        if s.is_fixed and s.scheduled_start:
            real_start = s.scheduled_start
            real_end = real_start + timedelta(minutes=s.duration)
        else:
            real_start = a.scheduled_start
            real_end = a.scheduled_end

        conflict = False

        # Verificar médico (sem gap extra)
        for (occ_start, occ_end, occ_sid) in doctor_usage.get(a.doctor_id, []):
            if overlaps(real_start, real_end, occ_start, occ_end):
                conflict = True
                log.warning(
                    "Sobreposição médico %s: %s (%s-%s) vs %s (%s-%s)",
                    a.doctor_id, a.surgery_id, real_start, real_end,
                    occ_sid, occ_start, occ_end,
                )
                break

        # Verificar sala (COM gap de 20 min)
        if not conflict:
            for (occ_start, occ_end, occ_sid) in room_usage.get(a.room_id, []):
                if room_overlaps(real_start, real_end, occ_start, occ_end):
                    conflict = True
                    log.warning(
                        "Sobreposição/gap sala %s: %s (%s-%s) vs %s (%s-%s)",
                        a.room_id, a.surgery_id, real_start, real_end,
                        occ_sid, occ_start, occ_end,
                    )
                    break

        if conflict:
            removed.append(a.surgery_id)
            log.error("Cirurgia %s removida por conflito real", a.surgery_id)
        else:
            valid.append(a)
            doctor_usage.setdefault(a.doctor_id, []).append((real_start, real_end, a.surgery_id))
            room_usage.setdefault(a.room_id, []).append((real_start, real_end, a.surgery_id))

    return valid, removed


# ------------------------------------------------------------
# Motor principal de agendamento
# ------------------------------------------------------------
def schedule_surgeries(
    surgeries: List[Surgery],
    doctors: List[Doctor],
    rooms: List[Room],
    start_date: datetime | None = None,
    horizon_hours: int | None = None,
) -> Tuple[List[Assignment], List[str], float]:
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    ref = now

    if horizon_hours is None:
        fixed_ends = []
        for s in surgeries:
            if s.is_fixed and s.scheduled_end:
                fixed_ends.append(s.scheduled_end)
        if fixed_ends:
            latest_fixed = max(fixed_ends)
            needed = max(DEFAULT_HORIZON_HOURS,
                         (latest_fixed - now).total_seconds() / 3600 + 2)
            horizon_hours = min(needed, MAX_HORIZON_HOURS)
        else:
            horizon_hours = DEFAULT_HORIZON_HOURS

    horizon_end = now + timedelta(hours=horizon_hours)
    total_slots = _dt_to_slot(horizon_end, ref) + 1

    log.info("Planeamento: %d slots de %d min (até %s, %d horas) – intervalo sala: %d min",
             total_slots, SLOT_MINUTES, horizon_end.isoformat(), horizon_hours, CLEANING_MINUTES)

    # Compatibilidades e durações (em slots reais)
    valid_doctors: Dict[str, List[str]] = {}
    valid_rooms: Dict[str, List[str]] = {}
    slot_duration: Dict[str, int] = {}      # nº de slots ocupados pela cirurgia (sem gap)
    weights: Dict[str, float] = {}

    for s in surgeries:
        valid_doctors[s.id] = [d.id for d in doctors if d.specialty == s.specialty]
        valid_rooms[s.id] = [r.id for r in rooms
                             if s.specialty in r.supported_specialties and r.available]
        # Determinar intervalo real
        if s.is_fixed and s.scheduled_start:
            real_start = s.scheduled_start
            real_end = real_start + timedelta(minutes=s.duration)
            first_slot, last_slot = _range_slots(real_start, real_end, ref)
            slot_duration[s.id] = last_slot - first_slot + 1
            s._fixed_slot = first_slot   # tipo: ignore (atributo dinâmico)
        else:
            dur = max(1, (s.duration + SLOT_MINUTES - 1) // SLOT_MINUTES)
            slot_duration[s.id] = dur
        weights[s.id] = s.urgency_level + 10.0 * s.delay_risk

    # Criação do problema
    prob = pulp.LpProblem("OR_Scheduling", pulp.LpMaximize)

    x: Dict[Tuple, pulp.LpVariable] = {}

    for s in surgeries:
        sid = s.id
        docs = valid_doctors[sid]
        roos = valid_rooms[sid]
        dur = slot_duration[sid]
        if s.is_fixed and s.scheduled_start:
            t_start = s._fixed_slot
            if t_start + dur + CLEANING_SLOTS > total_slots:   # garantir espaço para limpeza
                log.warning("Cirurgia fixa %s excede horizonte com limpeza", sid)
                continue
            for d in docs:
                for r in roos:
                    x[sid, d, r, t_start] = pulp.LpVariable(
                        f"x_{sid}_{d}_{r}_{t_start}", cat="Binary")
        else:
            # deixar espaço para a limpeza no fim do horizonte
            max_t = total_slots - (dur + CLEANING_SLOTS)
            for t in range(max_t + 1):
                for d in docs:
                    for r in roos:
                        x[sid, d, r, t] = pulp.LpVariable(
                            f"x_{sid}_{d}_{r}_{t}", cat="Binary")

    log.info("Variáveis criadas: %d", len(x))

    # Restrições de unicidade
    for s in surgeries:
        if s.is_fixed and s.scheduled_start:
            t_fixed = s._fixed_slot
            vars_fixed = [x.get((s.id, d, r, t_fixed))
                          for d in valid_doctors[s.id]
                          for r in valid_rooms[s.id]
                          if (s.id, d, r, t_fixed) in x]
            if vars_fixed:
                prob += pulp.lpSum(vars_fixed) == 1, f"fix_{s.id}"
        else:
            vars_s = [var for key, var in x.items() if key[0] == s.id]
            if vars_s:
                prob += pulp.lpSum(vars_s) <= 1, f"one_{s.id}"

    # Restrições de capacidade (médico e sala)
    doc_slot_vars: Dict[Tuple[str, int], List[pulp.LpVariable]] = {}
    room_slot_vars: Dict[Tuple[str, int], List[pulp.LpVariable]] = {}

    for key, var in x.items():
        sid, did, rid, t_start = key
        dur_real = slot_duration[sid]                # duração clínica
        dur_room = dur_real + CLEANING_SLOTS         # duração com limpeza

        # Ocupação do médico (sem intervalo extra)
        for offset in range(dur_real):
            slot = t_start + offset
            if slot < total_slots:
                doc_slot_vars.setdefault((did, slot), []).append(var)

        # Ocupação da sala (com intervalo de limpeza)
        for offset in range(dur_room):
            slot = t_start + offset
            if slot < total_slots:
                room_slot_vars.setdefault((rid, slot), []).append(var)

    for (did, slot), vars_list in doc_slot_vars.items():
        if len(vars_list) > 1:
            prob += pulp.lpSum(vars_list) <= 1, f"doc_{did}_{slot}"
    for (rid, slot), vars_list in room_slot_vars.items():
        if len(vars_list) > 1:
            prob += pulp.lpSum(vars_list) <= 1, f"room_{rid}_{slot}"

    # Objetivo com penalização temporal
    obj_terms = []
    for key, var in x.items():
        sid, _, _, t_start = key
        w = weights[sid]
        penalty = 0.01 * t_start
        obj_terms.append((w - penalty) * var)
    prob += pulp.lpSum(obj_terms), "TotalWeight"

    # Resolver
    log.info("A resolver MILP com %d variáveis e %d restrições…",
             len(prob.variables()), len(prob.constraints))
    solver = pulp.PULP_CBC_CMD(msg=False, timeLimit=30)
    status = prob.solve(solver)
    log.info("Status: %s (%s)", pulp.LpStatus[status], status)

    # =================================================================
    # VALIDAÇÃO DO STATUS – descarta solução inviável
    # =================================================================
    if pulp.LpStatus[status] not in ('Optimal', 'Feasible'):
        log.error("Solução inviável ou não encontrada (status %s). A descartar agendamento.",
                  pulp.LpStatus[status])
        unscheduled_all = [s.id for s in surgeries if not s.is_fixed]
        return [], unscheduled_all, 0.0

    # Extrair solução
    assignments: List[Assignment] = []
    unscheduled: List[str] = []
    scheduled_ids = set()

    for key, var in x.items():
        if pulp.value(var) is not None and pulp.value(var) > 0.5:
            sid, did, rid, t = key
            s = next((s for s in surgeries if s.id == sid), None)
            if s is None:
                continue
            start_dt = _slot_to_dt(t, ref)
            end_dt = start_dt + timedelta(minutes=s.duration)   # fim clínico, sem adicionar limpeza
            assignments.append(Assignment(
                surgery_id=sid,
                doctor_id=did,
                room_id=rid,
                scheduled_start=start_dt,
                scheduled_end=end_dt,
                is_fixed=s.is_fixed,
            ))
            scheduled_ids.add(sid)

    for s in surgeries:
        if not s.is_fixed and s.id not in scheduled_ids:
            unscheduled.append(s.id)

    # Validação pós‑solução com horários REAIS (agora respeita o gap de limpeza)
    valid_assignments, conflict_ids = _validate_no_overlaps(assignments, surgeries)
    unscheduled.extend(conflict_ids)

    objective = pulp.value(prob.objective) if pulp.value(prob.objective) else 0.0

    log.info("Resultado: %d agendadas (válidas), %d não agendadas, obj=%.2f",
             len(valid_assignments), len(unscheduled), objective)

    return valid_assignments, unscheduled, objective