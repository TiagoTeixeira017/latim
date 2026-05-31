import * as repo from '../repositories/roomRepository';
import { AppError } from '../middlewares/errorHandler';
import { buildMeta } from '../types';

export async function findAll(page: number, pageSize: number) {
  const { data, total } = await repo.findAll(page, pageSize);
  return { data, meta: buildMeta(page, pageSize, total) };
}

export async function findById(id: string) {
  const room = await repo.findById(id);
  if (!room) throw new AppError(404, 'NOT_FOUND', `Room ${id} not found`);
  return { data: room };
}

export async function create(input: repo.CreateRoomInput) {
  const room = await repo.create(input);
  return { data: room };
}

export async function update(id: string, input: repo.UpdateRoomInput) {
  await findById(id);
  const room = await repo.update(id, input);
  return { data: room };
}

export async function remove(id: string) {
  await findById(id);
  await repo.remove(id);
}
