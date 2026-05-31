from dataclasses import dataclass, field
from datetime import datetime
from typing import Optional


@dataclass
class Doctor:
    id: str
    name: str
    specialty: str
    experience_level: str


@dataclass
class Room:
    id: str
    name: str
    supported_specialties: list[str]
    available: bool


@dataclass
class Surgery:
    id: str
    patient_id: str
    specialty: str
    duration: int          # minutes
    urgency_level: int     # 1–10
    delay_risk: float      # 0.0–1.0
    type: str              # ELECTIVE | URGENT
    status: str            # PENDING | SCHEDULED | CANCELLED
    is_fixed: bool
    assigned_doctor_id: Optional[str]
    assigned_room_id: Optional[str]
    scheduled_start: Optional[datetime]
    scheduled_end: Optional[datetime]
    created_at: datetime


@dataclass
class TimeSlot:
    start: datetime
    end: datetime

    def overlaps(self, other: "TimeSlot") -> bool:
        return self.start < other.end and other.start < self.end


@dataclass
class Assignment:
    surgery_id: str
    doctor_id: str
    room_id: str
    scheduled_start: datetime
    scheduled_end: datetime
    is_fixed: bool = False