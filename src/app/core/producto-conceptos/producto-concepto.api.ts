import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ProductoConcepto { id: string; codigo: string; nombre: string; activo: boolean; }

@Injectable({ providedIn: 'root' })
export class ProductoConceptoApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/productos-conceptos`;
  list(): Observable<ProductoConcepto[]> { return this.http.get<ProductoConcepto[]>(this.baseUrl); }
  create(payload: { codigo: string; nombre: string; activo?: boolean }): Observable<ProductoConcepto> { return this.http.post<ProductoConcepto>(this.baseUrl, payload); }
  update(id: string, payload: Partial<{ codigo: string; nombre: string; activo: boolean }>): Observable<ProductoConcepto> { return this.http.patch<ProductoConcepto>(`${this.baseUrl}/${id}`, payload); }
  remove(id: string): Observable<ProductoConcepto> { return this.http.delete<ProductoConcepto>(`${this.baseUrl}/${id}`); }
}
