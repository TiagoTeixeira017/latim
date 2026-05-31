import { Doctor, Prisma } from '@prisma/client';
import prisma from '../prismaClient';

export interface CreateDoctorInput {
  name: string;
  birthDate: Date;
  specialty: string;
  experienceLevel: 'HIGH' | 'MEDIUM' | 'LOW';
}

export type UpdateDoctorInput = Partial<CreateDoctorInput>;

export async function findAll(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;
  const [data, total] = await Promise.all([
    prisma.doctor.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.doctor.count(),
  ]);
  return { data, total };
}

export async function findById(id: string): Promise<Doctor | null> {
  return prisma.doctor.findUnique({ where: { id } });
}

export async function create(input: CreateDoctorInput): Promise<Doctor> {
  return prisma.doctor.create({ data: input });
}

export async function update(id: string, input: UpdateDoctorInput): Promise<Doctor> {
  return prisma.doctor.update({ where: { id }, data: input });
}

export async function remove(id: string): Promise<Doctor> {
  return prisma.doctor.delete({ where: { id } });
}
