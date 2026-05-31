import { Room } from '@prisma/client';
import prisma from '../prismaClient';

export interface CreateRoomInput {
  name: string;
  supportedSpecialties: string[];
  available?: boolean;
}

export type UpdateRoomInput = Partial<CreateRoomInput>;

export async function findAll(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;
  const [data, total] = await Promise.all([
    prisma.room.findMany({ skip, take: pageSize, orderBy: { name: 'asc' } }),
    prisma.room.count(),
  ]);
  return { data, total };
}

export async function findById(id: string): Promise<Room | null> {
  return prisma.room.findUnique({ where: { id } });
}

export async function create(input: CreateRoomInput): Promise<Room> {
  return prisma.room.create({ data: input });
}

export async function update(id: string, input: UpdateRoomInput): Promise<Room> {
  return prisma.room.update({ where: { id }, data: input });
}

export async function remove(id: string): Promise<Room> {
  return prisma.room.delete({ where: { id } });
}
