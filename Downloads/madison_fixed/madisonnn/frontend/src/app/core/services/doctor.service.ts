import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse, PageParams } from '../models/api.model';
import { Doctor, CreateDoctor, UpdateDoctor } from '../models/doctor.model';

@Injectable({ providedIn: 'root' })
export class DoctorService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/doctors`;

  getAll(params: PageParams) {
    const p = new HttpParams()
      .set('page', params.page)
      .set('pageSize', params.pageSize);
    return this.http.get<ApiResponse<Doctor[]>>(this.base, { params: p });
  }

  getById(id: string) {
    return this.http.get<ApiResponse<Doctor>>(`${this.base}/${id}`);
  }

  create(body: CreateDoctor) {
    return this.http.post<ApiResponse<Doctor>>(this.base, body);
  }

  update(id: string, body: UpdateDoctor) {
    return this.http.put<ApiResponse<Doctor>>(`${this.base}/${id}`, body);
  }

  remove(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
