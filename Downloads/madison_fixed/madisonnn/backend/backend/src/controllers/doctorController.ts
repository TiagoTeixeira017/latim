import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as service from '../services/doctorService';
import type { UpdateDoctorInput } from '../repositories/doctorRepository';
import { parsePagination } from '../types';

const ExperienceLevel = z.enum(['HIGH', 'MEDIUM', 'LOW']);

const createSchema = z.object({
  name: z.string().min(2).max(120),
  birthDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  specialty: z.string().min(2).max(60),
  experienceLevel: ExperienceLevel,
});

const updateSchema = createSchema.partial();

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page, pageSize } = parsePagination(req.query);
    res.json(await service.findAll(page, pageSize));
  } catch (err) { next(err); }
};

export const getOne = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json(await service.findById(req.params.id));
  } catch (err) { next(err); }
};

export const post = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = createSchema.parse(req.body);
    const result = await service.create({ ...body, birthDate: new Date(body.birthDate) });
    res.status(201).json(result);
  } catch (err) { next(err); }
};

export const put = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = updateSchema.parse(req.body);
    const { birthDate, ...rest } = body;
    const data: UpdateDoctorInput = {
      ...rest,
      ...(birthDate !== undefined ? { birthDate: new Date(birthDate) } : {}),
    };
    res.json(await service.update(req.params.id, data));
  } catch (err) { next(err); }
};

export const del = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await service.remove(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
};
