import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse, PageParams } from '../models/api.model';
import { Surgery, CreateSurgery, UpdateSurgery } from '../models/surgery.model';

@Injectable({ providedIn: 'root' })
export class SurgeryService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/surgeries`;

  getAll(params: PageParams) {
    const p = new HttpParams()
      .set('page', params.page)
      .set('pageSize', params.pageSize);
    return this.http.get<ApiResponse<Surgery[]>>(this.base, { params: p });
  }

  getById(id: string) {
    return this.http.get<ApiResponse<Surgery>>(`${this.base}/${id}`);
  }

  create(body: CreateSurgery) {
    return this.http.post<ApiResponse<Surgery>>(this.base, body);
  }

  update(id: string, body: UpdateSurgery) {
    return this.http.put<ApiResponse<Surgery>>(`${this.base}/${id}`, body);
  }

  remove(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
