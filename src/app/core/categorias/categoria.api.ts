import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Categoria { id: string; nombre: string; activo: boolean; }
export interface CategoriaPayload { nombre: string; activo?: boolean; }

@Injectable({ providedIn: 'root' })
export class CategoriaApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/categorias`;
  list(): Observable<Categoria[]> { return this.http.get<Categoria[]>(this.baseUrl); }
  create(payload: CategoriaPayload): Observable<Categoria> { return this.http.post<Categoria>(this.baseUrl, payload); }
  update(id: string, payload: Partial<CategoriaPayload>): Observable<Categoria> { return this.http.patch<Categoria>(`${this.baseUrl}/${id}`, payload); }
  remove(id: string): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/${id}`); }
}
