export const SPECIALTIES = [
  'ORTHOPEDICS',
  'CARDIOLOGY',
  'NEUROLOGY',
  'GENERAL_SURGERY',
  'UROLOGY',
  'OPHTHALMOLOGY',
  'GYNECOLOGY',
] as const;

export type Specialty = (typeof SPECIALTIES)[number];

export const SPECIALTY_LABELS: Record<Specialty, string> = {
  ORTHOPEDICS:     'Ortopedia',
  CARDIOLOGY:      'Cardiologia',
  NEUROLOGY:       'Neurologia',
  GENERAL_SURGERY: 'Cirurgia Geral',
  UROLOGY:         'Urologia',
  OPHTHALMOLOGY:   'Oftalmologia',
  GYNECOLOGY:      'Ginecologia',
};

export interface Room {
  id: string;
  name: string;
  supportedSpecialties: Specialty[];
  available: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoom {
  name: string;
  supportedSpecialties: Specialty[];
  available: boolean;
}

export type UpdateRoom = Partial<CreateRoom>;
