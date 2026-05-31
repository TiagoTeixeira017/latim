import { Patient, Prisma } from '@prisma/client';
import prisma from '../prismaClient';

export interface CreatePatientInput {
  name: string;
  age: number;
  sex: 'MALE' | 'FEMALE' | 'OTHER';
}

export type UpdatePatientInput = Partial<CreatePatientInput>;

export async function findAll(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;
  const [data, total] = await Promise.all([
    prisma.patient.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
      include: { hpr: true },
    }),
    prisma.patient.count(),
  ]);
  return { data, total };
}

export async function findById(id: string) {
  return prisma.patient.findUnique({
    where: { id },
    include: { hpr: true, surgeries: true },
  });
}

export async function create(input: CreatePatientInput): Promise<Patient> {
  return prisma.patient.create({ data: input });
}

export async function update(id: string, input: UpdatePatientInput): Promise<Patient> {
  return prisma.patient.update({ where: { id }, data: input });
}

export async function remove(id: string): Promise<Patient> {
  return prisma.patient.delete({ where: { id } });
}
