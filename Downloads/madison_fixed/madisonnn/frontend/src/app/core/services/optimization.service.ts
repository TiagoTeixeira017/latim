import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';

export interface OptimizationLog {
  id: string;
  triggeredBy: string;
  surgeryId: string | null;
  status: 'SUCCESS' | 'FAILED' | 'RUNNING';
  scheduledCount: number | null;
  failedCount: number | null;
  objectiveValue: number | null;
  durationMs: number | null;
  errorMsg: string | null;
  createdAt: string;
}

export interface OptimizeResult {
  success: boolean;
  status: string;
  scheduledCount: number;
  failedCount: number;
  objectiveValue: number;
  durationMs: number;
  errorMsg: string | null;
  logId: string | null;
  method?: string;
}

@Injectable({ providedIn: 'root' })
export class OptimizationService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/optimization`;

  getLogs(params: { page: number; pageSize: number }) {
    const p = new HttpParams()
      .set('page', params.page)
      .set('pageSize', params.pageSize);
    return this.http.get<ApiResponse<OptimizationLog[]>>(
      `${this.base}/logs`, { params: p }
    );
  }

  getLog(id: string) {
    return this.http.get<{ data: OptimizationLog }>(
      `${this.base}/logs/${id}`
    );
  }

  /**
   * POST /api/optimization/run
   * O pedido vai ao backend Node que por sua vez chama o microserviço Python.
   * Assim o frontend não precisa de saber o endereço do Python.
   */
  runOptimizer(triggeredBy = 'manual', forceRerun = false) {
    return this.http.post<OptimizeResult>(
      `${this.base}/run`,
      { triggeredBy, forceRerun }
    );
  }
}
