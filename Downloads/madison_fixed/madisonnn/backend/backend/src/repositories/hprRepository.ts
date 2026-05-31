import { HPR } from '@prisma/client';
import prisma from '../prismaClient';

export interface CreateHPRInput {
  patientId: string;
  priorityScore: number;
}

export interface UpdateHPRInput {
  priorityScore?: number;
}

const include = { patient: true };

export async function findAll(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;
  const [data, total] = await Promise.all([
    prisma.hPR.findMany({ skip, take: pageSize, orderBy: { priorityScore: 'desc' }, include }),
    prisma.hPR.count(),
  ]);
  return { data, total };
}

export async function findById(id: string) {
  return prisma.hPR.findUnique({ where: { id }, include });
}

export async function create(input: CreateHPRInput) {
  return prisma.hPR.create({ data: input, include });
}

export async function update(id: string, input: UpdateHPRInput) {
  return prisma.hPR.update({ where: { id }, data: input, include });
}

export async function remove(id: string): Promise<HPR> {
  return prisma.hPR.delete({ where: { id } });
}
