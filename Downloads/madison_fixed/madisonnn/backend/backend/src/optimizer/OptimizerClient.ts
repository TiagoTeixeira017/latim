import axios, { AxiosError } from 'axios';
import { logger } from '../middlewares/logger';

const OPTIMIZER_URL = process.env.OPTIMIZER_URL ?? 'http://localhost:8000';

export interface OptimizeTrigger {
  triggeredBy: string;
  surgeryId?: string;
  forceRerun?: boolean;
}

export interface OptimizeResult {
  success: boolean;
  status: 'SUCCESS' | 'FAILED' | 'UNAVAILABLE';
  scheduledCount?: number;
  failedCount?: number;
  objectiveValue?: number;
  durationMs?: number;
  errorMsg?: string;
  logId?: string;
  method?: string;
}

export async function triggerOptimization(trigger: OptimizeTrigger): Promise<OptimizeResult> {
  try {
    const response = await axios.post<OptimizeResult>(
      `${OPTIMIZER_URL}/optimize`,
      trigger,
      { timeout: 90_000 },   // 90 s para instâncias grandes com MILP
    );
    return response.data;
  } catch (err) {
    const axiosErr = err as AxiosError;
    const message = axiosErr.response
      ? `Optimizer returned ${axiosErr.response.status}`
      : `Optimizer unreachable: ${axiosErr.message}`;

    logger.error('Optimizer call failed', { message, trigger });

    return {
      success: false,
      status: 'UNAVAILABLE',
      errorMsg: message,
    };
  }
}
