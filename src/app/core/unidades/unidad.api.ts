import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Unidad { codigo: string; nombre: string; activo: boolean; }
export interface UnidadPayload { codigo?: string; nombre: string; activo?: boolean; }

@Injectable({ providedIn: 'root' })
export class UnidadApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/unidades`;
  list(): Observable<Unidad[]> { return this.http.get<Unidad[]>(this.baseUrl); }
  create(payload: UnidadPayload): Observable<Unidad> { return this.http.post<Unidad>(this.baseUrl, payload); }
  update(codigo: string, payload: Partial<UnidadPayload>): Observable<Unidad> { return this.http.patch<Unidad>(`${this.baseUrl}/${encodeURIComponent(codigo)}`, payload); }
  remove(codigo: string): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/${encodeURIComponent(codigo)}`); }
}
