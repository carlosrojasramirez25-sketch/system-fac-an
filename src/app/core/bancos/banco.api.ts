import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Banco { id: string; nombre: string; activo: boolean; }
export interface BancoPayload { nombre: string; activo?: boolean; }

@Injectable({ providedIn: 'root' })
export class BancoApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/bancos`;
  list(): Observable<Banco[]> { return this.http.get<Banco[]>(this.baseUrl); }
  create(payload: BancoPayload): Observable<Banco> { return this.http.post<Banco>(this.baseUrl, payload); }
  update(id: string, payload: Partial<BancoPayload>): Observable<Banco> { return this.http.patch<Banco>(`${this.baseUrl}/${id}`, payload); }
  remove(id: string): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/${id}`); }
}
