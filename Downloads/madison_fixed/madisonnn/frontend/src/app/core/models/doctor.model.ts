export type ExperienceLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export interface Doctor {
  id: string;
  name: string;
  birthDate: string;
  specialty: string;
  experienceLevel: ExperienceLevel;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDoctor {
  name: string;
  birthDate: string;
  specialty: string;
  experienceLevel: ExperienceLevel;
}

export type UpdateDoctor = Partial<CreateDoctor>;
