import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from './logger';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function notFound(req: Request, res: Response): void {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: `Route ${req.path} not found` } });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction): void {
  logger.error(err.message, { stack: err.stack, path: req.path });

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
    return;
  }

  if (err instanceof ZodError) {
    const message = err.errors
      .map((e) => `${e.path.join('.') || 'field'}: ${e.message}`)
      .join('; ');
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message } });
    return;
  }

  // Prisma known errors — check by constructor name to avoid circular import
  if (err.name === 'PrismaClientKnownRequestError') {
    const prismaErr = err as Error & { code: string };
    if (prismaErr.code === 'P2025') {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Record not found' } });
      return;
    }
    if (prismaErr.code === 'P2002') {
      res.status(409).json({ error: { code: 'CONFLICT', message: 'Unique constraint violation' } });
      return;
    }
    if (prismaErr.code === 'P2003') {
      res.status(400).json({ error: { code: 'FOREIGN_KEY_ERROR', message: 'Referenced record does not exist' } });
      return;
    }
  }

  if (err.name === 'PrismaClientValidationError') {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid data provided' } });
    return;
  }

  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
}
