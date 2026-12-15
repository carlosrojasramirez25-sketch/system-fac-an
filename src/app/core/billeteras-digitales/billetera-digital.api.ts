import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface BilleteraDigital { id: string; nombre: string; activo: boolean; }
export interface BilleteraDigitalPayload { nombre: string; activo?: boolean; }

@Injectable({ providedIn: 'root' })
export class BilleteraDigitalApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/billeteras-digitales`;
  list(): Observable<BilleteraDigital[]> { return this.http.get<BilleteraDigital[]>(this.baseUrl); }
  create(payload: BilleteraDigitalPayload): Observable<BilleteraDigital> { return this.http.post<BilleteraDigital>(this.baseUrl, payload); }
  update(id: string, payload: Partial<BilleteraDigitalPayload>): Observable<BilleteraDigital> { return this.http.patch<BilleteraDigital>(`${this.baseUrl}/${id}`, payload); }
  remove(id: string): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/${id}`); }
}
