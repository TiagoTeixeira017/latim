import * as repo from '../repositories/surgeryRepository';
import { AppError } from '../middlewares/errorHandler';
import { buildMeta } from '../types';
import { triggerOptimization } from '../optimizer/OptimizerClient';
import { logger } from '../middlewares/logger';

export async function findAll(page: number, pageSize: number) {
  const { data, total } = await repo.findAll(page, pageSize);
  return { data, meta: buildMeta(page, pageSize, total) };
}

export async function findById(id: string) {
  const surgery = await repo.findById(id);
  if (!surgery) throw new AppError(404, 'NOT_FOUND', `Surgery ${id} not found`);
  return { data: surgery };
}

export async function create(input: repo.CreateSurgeryInput) {
  const surgery = await repo.create(input);
  fireOptimization(`POST /surgeries`, surgery.id);
  return { data: surgery };
}

export async function update(id: string, input: repo.UpdateSurgeryInput) {
  await findById(id);
  const surgery = await repo.update(id, input);
  fireOptimization(`PUT /surgeries/${id}`, id);
  return { data: surgery };
}

export async function remove(id: string) {
  await findById(id);
  await repo.remove(id);
  fireOptimization(`DELETE /surgeries/${id}`, id);
}

/** Fire-and-forget: does not block the HTTP response */
function fireOptimization(triggeredBy: string, surgeryId?: string): void {
  triggerOptimization({ triggeredBy, surgeryId }).then((result) => {
    if (!result.success) {
      logger.warn('Optimization did not succeed', { status: result.status, error: result.errorMsg });
    } else {
      logger.info('Optimization complete', {
        scheduled: result.scheduledCount,
        failed: result.failedCount,
        ms: result.durationMs,
      });
    }
  });
}
