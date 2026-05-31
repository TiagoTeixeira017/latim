import * as repo from '../repositories/optimizationLogRepository';
import { AppError } from '../middlewares/errorHandler';
import { buildMeta } from '../types';

export async function findAll(page: number, pageSize: number) {
  const { data, total } = await repo.findAll(page, pageSize);
  return { data, meta: buildMeta(page, pageSize, total) };
}

export async function findById(id: string) {
  const log = await repo.findById(id);
  if (!log) throw new AppError(404, 'NOT_FOUND', `OptimizationLog ${id} not found`);
  return { data: log };
}
