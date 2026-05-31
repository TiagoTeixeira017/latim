import { Surgery } from '@prisma/client';
import prisma from '../prismaClient';

export interface CreateSurgeryInput {
  patientId:      string;
  specialty:      string;
  duration:       number;
  urgencyLevel:   number;
  delayRisk:      number;
  type:           'ELECTIVE' | 'URGENT';
  isFixed?:       boolean;
  status?:        'PENDING' | 'SCHEDULED' | 'CANCELLED';
  scheduledStart?: Date | null;
  scheduledEnd?:   Date | null;
}

export interface UpdateSurgeryInput {
  specialty?:       string;
  duration?:        number;
  urgencyLevel?:    number;
  delayRisk?:       number;
  type?:            'ELECTIVE' | 'URGENT';
  status?:          'PENDING' | 'SCHEDULED' | 'CANCELLED';
  isFixed?:         boolean;
  assignedDoctorId?: string | null;
  assignedRoomId?:   string | null;
  scheduledStart?:  Date | null;
  scheduledEnd?:    Date | null;
}

const include = { patient: true, doctor: true, room: true };

export async function findAll(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;
  const [data, total] = await Promise.all([
    prisma.surgery.findMany({ skip, take: pageSize, orderBy: { createdAt: 'desc' }, include }),
    prisma.surgery.count(),
  ]);
  return { data, total };
}

export async function findById(id: string) {
  return prisma.surgery.findUnique({ where: { id }, include });
}

export async function create(input: CreateSurgeryInput) {
  return prisma.surgery.create({ data: input, include });
}

export async function update(id: string, input: UpdateSurgeryInput) {
  return prisma.surgery.update({ where: { id }, data: input, include });
}

export async function remove(id: string): Promise<Surgery> {
  return prisma.surgery.delete({ where: { id } });
}
