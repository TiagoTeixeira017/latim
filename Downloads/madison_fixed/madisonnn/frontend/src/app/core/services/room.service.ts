import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse, PageParams } from '../models/api.model';
import { Room, CreateRoom, UpdateRoom } from '../models/room.model';

@Injectable({ providedIn: 'root' })
export class RoomService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/rooms`;

  getAll(params: PageParams) {
    const p = new HttpParams()
      .set('page', params.page)
      .set('pageSize', params.pageSize);
    return this.http.get<ApiResponse<Room[]>>(this.base, { params: p });
  }

  getAllUnpaged() {
    const p = new HttpParams().set('page', 1).set('pageSize', 100);
    return this.http.get<ApiResponse<Room[]>>(this.base, { params: p });
  }

  getById(id: string) {
    return this.http.get<ApiResponse<Room>>(`${this.base}/${id}`);
  }

  create(body: CreateRoom) {
    return this.http.post<ApiResponse<Room>>(this.base, body);
  }

  update(id: string, body: UpdateRoom) {
    return this.http.put<ApiResponse<Room>>(`${this.base}/${id}`, body);
  }

  remove(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
