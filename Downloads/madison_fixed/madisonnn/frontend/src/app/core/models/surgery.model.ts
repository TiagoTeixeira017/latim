import { Doctor } from './doctor.model';
import { Patient } from './patient.model';
import { Room } from './room.model';

export type SurgeryType   = 'ELECTIVE' | 'URGENT';
export type SurgeryStatus = 'PENDING' | 'SCHEDULED' | 'CANCELLED';

export interface Surgery {
  id: string;
  patientId: string;
  specialty: string;
  duration: number;
  urgencyLevel: number;
  delayRisk: number;
  type: SurgeryType;
  status: SurgeryStatus;
  isFixed: boolean;
  assignedDoctorId: string | null;
  assignedRoomId: string | null;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  patient?: Patient;
  doctor?: Doctor;
  room?: Room;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSurgery {
  patientId: string;
  specialty: string;
  duration: number;
  urgencyLevel: number;
  delayRisk: number;
  type: SurgeryType;
  isFixed: boolean;
  scheduledStart?: string | null;
}

export type UpdateSurgery = Partial<CreateSurgery>;
