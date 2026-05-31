import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as service from '../services/hprService';
import { parsePagination } from '../types';

const createSchema = z.object({
  patientId: z.string().uuid(),
  priorityScore: z.number().min(0).max(100),
});

const updateSchema = z.object({
  priorityScore: z.number().min(0).max(100).optional(),
});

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
