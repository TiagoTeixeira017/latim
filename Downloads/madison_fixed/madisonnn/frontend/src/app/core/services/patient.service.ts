import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse, PageParams } from '../models/api.model';
import { Patient, CreatePatient, UpdatePatient } from '../models/patient.model';

@Injectable({ providedIn: 'root' })
export class PatientService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/patients`;

  getAll(params: PageParams) {
    const p = new HttpParams()
      .set('page', params.page)
      .set('pageSize', params.pageSize);
    return this.http.get<ApiResponse<Patient[]>>(this.base, { params: p });
  }

  getAllUnpaged() {
    const p = new HttpParams().set('page', 1).set('pageSize', 200);
    return this.http.get<ApiResponse<Patient[]>>(this.base, { params: p });
  }

  getById(id: string) {
    return this.http.get<ApiResponse<Patient>>(`${this.base}/${id}`);
  }

  create(body: CreatePatient) {
    return this.http.post<ApiResponse<Patient>>(this.base, body);
  }

  update(id: string, body: UpdatePatient) {
    return this.http.put<ApiResponse<Patient>>(`${this.base}/${id}`, body);
  }

  remove(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
