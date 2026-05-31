export type Sex = 'MALE' | 'FEMALE' | 'OTHER';

export interface Patient {
  id: string;
  name: string;
  age: number;
  sex: Sex;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePatient {
  name: string;
  age: number;
  sex: Sex;
}

export type UpdatePatient = Partial<CreatePatient>;
