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
  codigo_sunat?: string | null;
  descripcion: string;
  imagen_url?: string | null;
  tipo: 'PRODUCTO' | 'SERVICIO';
  moneda: string;
  precio_venta: string | number | null;
  precio_incluye_igv: boolean;
  costo?: string | number | null;
  peso?: string | number | null;
  afectacion_igv: string;
  controla_stock: boolean;
  activo: boolean;
  categoria?: { id: string; nombre: string } | null;
  marca?: { id: string; nombre: string } | null;
  concepto?: { id: string; codigo: string; nombre: string } | null;
  unidad?: { codigo: string; nombre: string } | null;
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
  marca_id?: number | string;
  producto_concepto_id?: number | string;
  tipo?: 'PRODUCTO' | 'SERVICIO';
  activo?: boolean;
}

export interface CreateProductoPayload {
  descripcion: string;
  codigo?: string;
  codigo_sunat?: string;
  imagen_url?: string;
  categoria_id?: number;
  marca_id?: number;
  producto_concepto_id?: number;
  unidad_codigo?: string;
  tipo?: 'PRODUCTO' | 'SERVICIO';
  moneda?: string;
  precio_venta?: number;
  precio_incluye_igv?: boolean;
  costo?: number;
  peso?: number;
  afectacion_igv?: string;
  controla_stock?: boolean;
  activo?: boolean;
}

export type UpdateProductoPayload = Partial<CreateProductoPayload>;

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
    if (filter.marca_id !== undefined && filter.marca_id !== '') params = params.set('marca_id', String(filter.marca_id));
    if (filter.producto_concepto_id !== undefined && filter.producto_concepto_id !== '') params = params.set('producto_concepto_id', String(filter.producto_concepto_id));
    if (filter.tipo) params = params.set('tipo', filter.tipo);
    if (filter.activo !== undefined) params = params.set('activo', String(filter.activo));
    return this.http.get<ProductoListResponse>(this.baseUrl, { params });
  }

  create(payload: CreateProductoPayload): Observable<Producto> {
    return this.http.post<Producto>(this.baseUrl, payload);
  }

  update(id: string, payload: UpdateProductoPayload): Observable<Producto> {
    return this.http.patch<Producto>(`${this.baseUrl}/${id}`, payload);
  }

  uploadImage(file: File): Observable<{ url: string }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ url: string }>(`${this.baseUrl}/upload-image`, form);
  }
}
