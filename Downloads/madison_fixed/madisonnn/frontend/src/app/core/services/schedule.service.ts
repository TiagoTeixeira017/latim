import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { Surgery } from '../models/surgery.model';

export interface ScheduleFilters {
  date?: string;
  roomId?: string;
  doctorId?: string;
}

@Injectable({ providedIn: 'root' })
export class ScheduleService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/schedule`;

  getSchedule(filters: ScheduleFilters = {}) {
    let p = new HttpParams();
    if (filters.date)     p = p.set('date',     filters.date);
    if (filters.roomId)   p = p.set('roomId',   filters.roomId);
    if (filters.doctorId) p = p.set('doctorId', filters.doctorId);
    return this.http.get<ApiResponse<Surgery[]>>(this.base, { params: p });
  }
}
