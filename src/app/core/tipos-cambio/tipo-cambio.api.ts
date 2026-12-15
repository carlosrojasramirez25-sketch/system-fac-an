import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface TipoCambio { id: string; fecha: string; compra: string | number; venta: string | number; }
export interface TipoCambioPayload { fecha: string; compra: number; venta: number; }

@Injectable({ providedIn: 'root' })
export class TipoCambioApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tipos-cambio`;
  list(): Observable<TipoCambio[]> { return this.http.get<TipoCambio[]>(this.baseUrl); }
  create(payload: TipoCambioPayload): Observable<TipoCambio> { return this.http.post<TipoCambio>(this.baseUrl, payload); }
  update(id: string, payload: Partial<TipoCambioPayload>): Observable<TipoCambio> { return this.http.patch<TipoCambio>(`${this.baseUrl}/${id}`, payload); }
  remove(id: string): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/${id}`); }
}
