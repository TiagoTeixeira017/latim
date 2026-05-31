import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as service from '../services/roomService';
import { parsePagination } from '../types';

const VALID_SPECIALTIES = [
  'ORTHOPEDICS', 'CARDIOLOGY', 'NEUROLOGY',
  'GENERAL_SURGERY', 'UROLOGY', 'OPHTHALMOLOGY', 'GYNECOLOGY',
] as const;

const createSchema = z.object({
  name: z.string().min(1).max(60),
  supportedSpecialties: z.array(z.enum(VALID_SPECIALTIES)).min(1),
  available: z.boolean().optional().default(true),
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
    res.status(201).json(await service.create(body));
  } catch (err) { next(err); }
};

export const put = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = updateSchema.parse(req.body);
    res.json(await service.update(req.params.id, body));
  } catch (err) { next(err); }
};

export const del = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await service.remove(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
};
