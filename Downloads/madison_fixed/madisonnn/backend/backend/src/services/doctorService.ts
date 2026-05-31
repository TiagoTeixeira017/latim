import * as repo from '../repositories/doctorRepository';
import { AppError } from '../middlewares/errorHandler';
import { buildMeta } from '../types';

export async function findAll(page: number, pageSize: number) {
  const { data, total } = await repo.findAll(page, pageSize);
  return { data, meta: buildMeta(page, pageSize, total) };
}

export async function findById(id: string) {
  const doctor = await repo.findById(id);
  if (!doctor) throw new AppError(404, 'NOT_FOUND', `Doctor ${id} not found`);
  return { data: doctor };
}

export async function create(input: repo.CreateDoctorInput) {
  const doctor = await repo.create(input);
  return { data: doctor };
}

export async function update(id: string, input: repo.UpdateDoctorInput) {
  await findById(id);
  const doctor = await repo.update(id, input);
  return { data: doctor };
}

export async function remove(id: string) {
  await findById(id);
  await repo.remove(id);
}
