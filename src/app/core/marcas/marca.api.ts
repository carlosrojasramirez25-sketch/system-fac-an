import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Marca { id: string; nombre: string; activo: boolean; }
export interface MarcaPayload { nombre: string; activo?: boolean; }

@Injectable({ providedIn: 'root' })
export class MarcaApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/marcas`;
  list(): Observable<Marca[]> { return this.http.get<Marca[]>(this.baseUrl); }
  create(payload: MarcaPayload): Observable<Marca> { return this.http.post<Marca>(this.baseUrl, payload); }
  update(id: string, payload: Partial<MarcaPayload>): Observable<Marca> { return this.http.patch<Marca>(`${this.baseUrl}/${id}`, payload); }
  remove(id: string): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/${id}`); }
}
