import * as repo from '../repositories/hprRepository';
import { AppError } from '../middlewares/errorHandler';
import { buildMeta } from '../types';

export async function findAll(page: number, pageSize: number) {
  const { data, total } = await repo.findAll(page, pageSize);
  return { data, meta: buildMeta(page, pageSize, total) };
}

export async function findById(id: string) {
  const hpr = await repo.findById(id);
  if (!hpr) throw new AppError(404, 'NOT_FOUND', `HPR ${id} not found`);
  return { data: hpr };
}

export async function create(input: repo.CreateHPRInput) {
  const hpr = await repo.create(input);
  return { data: hpr };
}

export async function update(id: string, input: repo.UpdateHPRInput) {
  await findById(id);
  const hpr = await repo.update(id, input);
  return { data: hpr };
}

export async function remove(id: string) {
  await findById(id);
  await repo.remove(id);
}
