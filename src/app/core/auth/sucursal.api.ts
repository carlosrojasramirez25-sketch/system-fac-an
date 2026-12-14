import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Sucursal {
  id: string;
  cia_id: string;
  nombre: string;
  codigo?: string | null;
  direccion?: string | null;
  ubigeo?: string | null;
  cod_local?: string | null;
  nro_serie?: number | null;
  activa: boolean;
}

export interface SucursalPayload {
  nombre: string;
  codigo?: string | null;
  direccion?: string | null;
  ubigeo?: string | null;
  cod_local?: string | null;
  nro_serie?: number | null;
  activa?: boolean;
}

@Injectable({ providedIn: 'root' })
export class SucursalApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/sucursal`;

  list(): Observable<Sucursal[]> {
    return this.http.get<Sucursal[]>(this.baseUrl);
  }

  listByCia(ciaId: string | number): Observable<Sucursal[]> {
    return this.http.get<Sucursal[]>(`${this.baseUrl}?ciaId=${encodeURIComponent(String(ciaId))}`);
  }
  getOne(id: string): Observable<Sucursal> {
    return this.http.get<Sucursal>(`${this.baseUrl}/${id}`);
  }
  create(payload: SucursalPayload): Observable<Sucursal> {
    return this.http.post<Sucursal>(this.baseUrl, payload);
  }
  update(id: string, payload: Partial<SucursalPayload>): Observable<Sucursal> {
    return this.http.patch<Sucursal>(`${this.baseUrl}/${id}`, payload);
  }
  remove(id: string): Observable<Sucursal> {
    return this.http.delete<Sucursal>(`${this.baseUrl}/${id}`);
  }
}
