import { Request, Response, NextFunction } from 'express';
import * as service from '../services/optimizationLogService';
import { parsePagination } from '../types';
import { triggerOptimization } from '../optimizer/OptimizerClient';

/**
 * GET /optimization/logs
 * Lista paginada do histórico de execuções do otimizador MILP.
 */
export const getLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page, pageSize } = parsePagination(req.query);
    res.json(await service.findAll(page, pageSize));
  } catch (err) { next(err); }
};

/**
 * GET /optimization/logs/:id
 * Detalhe de uma execução específica.
 */
export const getLog = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json(await service.findById(req.params.id));
  } catch (err) { next(err); }
};

/**
 * POST /optimization/run
 * Força execução imediata do otimizador MILP.
 * Aceita { forceRerun?: boolean } no body.
 *
 * Usado pelo botão "Forçar Execução" no frontend.
 * Bloqueia até receber resposta do serviço Python (max 90 s).
 */
export const runOptimizer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const forceRerun: boolean = req.body?.forceRerun === true;

    const result = await triggerOptimization({
      triggeredBy: 'manual',
      forceRerun,
    });

    if (result.success) {
      res.json({
        success: true,
        status: result.status,
        scheduledCount: result.scheduledCount ?? 0,
        failedCount:    result.failedCount    ?? 0,
        objectiveValue: result.objectiveValue ?? 0,
        durationMs:     result.durationMs     ?? 0,
        logId:          result.logId          ?? null,
        method:         result.method         ?? 'MILP',
        errorMsg:       null,
      });
    } else {
      res.status(503).json({
        success:  false,
        status:   result.status,
        errorMsg: result.errorMsg ?? 'Optimizer unavailable',
      });
    }
  } catch (err) { next(err); }
};
