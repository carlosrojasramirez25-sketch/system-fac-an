import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface MetodoPago { id: string; nombre: string; activo: boolean; }
export interface MetodoPagoPayload { nombre: string; activo?: boolean; }

@Injectable({ providedIn: 'root' })
export class MetodoPagoApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/metodos-pago`;
  list(): Observable<MetodoPago[]> { return this.http.get<MetodoPago[]>(this.baseUrl); }
  create(payload: MetodoPagoPayload): Observable<MetodoPago> { return this.http.post<MetodoPago>(this.baseUrl, payload); }
  update(id: string, payload: Partial<MetodoPagoPayload>): Observable<MetodoPago> { return this.http.patch<MetodoPago>(`${this.baseUrl}/${id}`, payload); }
  remove(id: string): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/${id}`); }
}
