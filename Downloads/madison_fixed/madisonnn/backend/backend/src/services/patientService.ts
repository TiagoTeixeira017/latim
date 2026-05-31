import * as repo from '../repositories/patientRepository';
import { AppError } from '../middlewares/errorHandler';
import { buildMeta } from '../types';

export async function findAll(page: number, pageSize: number) {
  const { data, total } = await repo.findAll(page, pageSize);
  return { data, meta: buildMeta(page, pageSize, total) };
}

export async function findById(id: string) {
  const patient = await repo.findById(id);
  if (!patient) throw new AppError(404, 'NOT_FOUND', `Patient ${id} not found`);
  return { data: patient };
}

export async function create(input: repo.CreatePatientInput) {
  const patient = await repo.create(input);
  return { data: patient };
}

export async function update(id: string, input: repo.UpdatePatientInput) {
  await findById(id);
  const patient = await repo.update(id, input);
  return { data: patient };
}

export async function remove(id: string) {
  await findById(id);
  await repo.remove(id);
}
