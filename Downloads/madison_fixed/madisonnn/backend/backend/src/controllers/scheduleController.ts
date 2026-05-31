import { Request, Response, NextFunction } from 'express';
import * as service from '../services/scheduleService';

export const getSchedule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { date, roomId, doctorId } = req.query as Record<string, string | undefined>;

    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'date must be in YYYY-MM-DD format' },
      });
      return;
    }

    res.json(await service.findScheduled({ date, roomId, doctorId }));
  } catch (err) { next(err); }
};
