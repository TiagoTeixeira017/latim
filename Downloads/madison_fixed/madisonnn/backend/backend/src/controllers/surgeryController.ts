import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as service from '../services/surgeryService';
import type { UpdateSurgeryInput } from '../repositories/surgeryRepository';
import { parsePagination } from '../types';

// ── Validation schemas ────────────────────────────────────────────────────────

const createSchema = z.object({
  patientId:      z.string().uuid(),
  specialty:      z.string().min(2).max(60),
  duration:       z.number().int().min(1),
  urgencyLevel:   z.number().int().min(1).max(10),
  delayRisk:      z.number().min(0).max(1),
  type:           z.enum(['ELECTIVE', 'URGENT']),
  isFixed:        z.boolean().optional().default(false),
  // When isFixed=true the user MUST supply scheduledStart
  scheduledStart: z.string().datetime({ offset: true }).nullable().optional(),
}).superRefine((data, ctx) => {
  if (data.isFixed && !data.scheduledStart) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['scheduledStart'],
      message: 'scheduledStart is required when isFixed is true',
    });
  }
});

const updateSchema = z.object({
  specialty:      z.string().min(2).max(60).optional(),
  duration:       z.number().int().min(1).optional(),
  urgencyLevel:   z.number().int().min(1).max(10).optional(),
  delayRisk:      z.number().min(0).max(1).optional(),
  type:           z.enum(['ELECTIVE', 'URGENT']).optional(),
  status:         z.enum(['PENDING', 'SCHEDULED', 'CANCELLED']).optional(),
  isFixed:        z.boolean().optional(),
  assignedDoctorId: z.string().uuid().nullable().optional(),
  assignedRoomId:   z.string().uuid().nullable().optional(),
  scheduledStart: z.string().datetime({ offset: true }).nullable().optional(),
  scheduledEnd:   z.string().datetime({ offset: true }).nullable().optional(),
}).superRefine((data, ctx) => {
  if (data.isFixed === true && data.scheduledStart === null) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['scheduledStart'],
      message: 'scheduledStart is required when isFixed is true',
    });
  }
});

// ── Handlers ──────────────────────────────────────────────────────────────────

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
    const result = await service.create({
      patientId:      body.patientId,
      specialty:      body.specialty,
      duration:       body.duration,
      urgencyLevel:   body.urgencyLevel,
      delayRisk:      body.delayRisk,
      type:           body.type,
      isFixed:        body.isFixed,
      // If fixed + scheduledStart provided → set start/end and mark SCHEDULED immediately
      ...(body.isFixed && body.scheduledStart
        ? {
            status:         'SCHEDULED' as const,
            scheduledStart: new Date(body.scheduledStart),
            scheduledEnd:   new Date(new Date(body.scheduledStart).getTime() + body.duration * 60_000),
          }
        : {}),
    });
    res.status(202).json(result);
  } catch (err) { next(err); }
};

export const put = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = updateSchema.parse(req.body);
    const { scheduledStart, scheduledEnd, duration, isFixed, ...rest } = body;

    const data: UpdateSurgeryInput = {
      ...rest,
      ...(duration    !== undefined ? { duration }    : {}),
      ...(isFixed     !== undefined ? { isFixed }     : {}),
      ...(scheduledStart !== undefined
        ? { scheduledStart: scheduledStart ? new Date(scheduledStart) : null }
        : {}),
      ...(scheduledEnd !== undefined
        ? { scheduledEnd: scheduledEnd ? new Date(scheduledEnd) : null }
        : {}),
    };

    // If fixing with a scheduledStart → auto-compute scheduledEnd and set SCHEDULED
    const sFix = body.isFixed === true && body.scheduledStart;
    if (sFix) {
      const start = new Date(body.scheduledStart!);
      const dur   = body.duration ?? 0;
      data.status         = 'SCHEDULED';
      data.scheduledStart = start;
      if (!body.scheduledEnd && dur > 0) {
        data.scheduledEnd = new Date(start.getTime() + dur * 60_000);
      }
    }

    const result = await service.update(req.params.id, data);
    res.status(202).json(result);
  } catch (err) { next(err); }
};

export const del = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await service.remove(req.params.id);
    res.status(202).json({ data: { message: 'Surgery deleted; schedule is being recalculated.' } });
  } catch (err) { next(err); }
};
