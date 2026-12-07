import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Producto {
  id: string;
  categoria_id?: string | null;
  marca_id?: string | null;
  producto_concepto_id?: string | null;
  unidad_codigo: string;
  codigo?: string | null;
  descripcion: string;
  tipo: 'BIEN' | 'SERVICIO';
  precio_venta: string | number | null;
  activo: boolean;
  categoria?: { id: string; nombre: string } | null;
}

export interface ProductoListResponse {
  data: Producto[];
  meta: { total: number; page: number; limit: number; lastPage: number };
}

export interface ProductoFilter {
  page?: number;
  limit?: number;
  search?: string;
  categoria_id?: number | string;
  activo?: boolean;
}

export interface CreateProductoPayload {
  descripcion: string;
  precio_venta?: number;
  categoria_id?: number;
  tipo?: 'BIEN' | 'SERVICIO';
  unidad_codigo?: string;
  activo?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ProductoApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/productos`;

  list(filter: ProductoFilter = {}): Observable<ProductoListResponse> {
    let params = new HttpParams();
    if (filter.page) params = params.set('page', filter.page);
    if (filter.limit) params = params.set('limit', filter.limit);
    if (filter.search?.trim()) params = params.set('search', filter.search.trim());
    if (filter.categoria_id !== undefined && filter.categoria_id !== '') params = params.set('categoria_id', String(filter.categoria_id));
    if (filter.activo !== undefined) params = params.set('activo', String(filter.activo));
    return this.http.get<ProductoListResponse>(this.baseUrl, { params });
  }

  create(payload: CreateProductoPayload): Observable<Producto> {
    return this.http.post<Producto>(this.baseUrl, payload);
  }
}
