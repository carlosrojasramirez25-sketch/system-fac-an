import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type CompraEstado = 'ACTIVO' | 'INACTIVO';
export type PagoEstado = 'PENDIENTE' | 'PARCIAL' | 'PAGADO';

export interface CompraDetalle {
  id?: string;
  producto_nombre: string;
  cantidad: number;
  costo_unitario: number;
  importe?: number;
}

export interface Compra {
  id: string;
  serie: string;
  numero: string;
  proveedor_nombre: string;
  proveedor_ruc?: string | null;
  tipo_comprobante?: string | null;
  fecha_emision: string;
  fecha_vencimiento?: string | null;
  almacen?: string | null;
  moneda: 'PEN' | 'USD';
  estado: CompraEstado;
  pago_estado: PagoEstado;
  observacion?: string | null;
  total: number | string;
  detalles?: CompraDetalle[];
}

export interface CompraListResponse {
  data: Compra[];
  meta: { total: number; page: number; limit: number; lastPage: number };
}

export interface CompraFilter {
  page?: number;
  limit?: number;
  search?: string;
  estado?: CompraEstado;
  pago_estado?: PagoEstado;
  mes?: string;
}

export interface CreateCompraPayload {
  proveedor_nombre: string;
  proveedor_ruc?: string;
  tipo_comprobante: string;
  serie: string;
  numero: string;
  fecha_emision: string;
  fecha_vencimiento?: string;
  almacen?: string;
  moneda: 'PEN' | 'USD';
  observacion?: string;
  detalles: { producto_id: number; producto_nombre: string; cantidad: number; costo_unitario: number }[];
}

@Injectable({ providedIn: 'root' })
export class CompraApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/compras`;

  list(filter: CompraFilter = {}): Observable<CompraListResponse> {
    let params = new HttpParams();
    if (filter.page) params = params.set('page', filter.page);
    if (filter.limit) params = params.set('limit', filter.limit);
    if (filter.search?.trim()) params = params.set('search', filter.search.trim());
    if (filter.estado) params = params.set('estado', filter.estado);
    if (filter.pago_estado) params = params.set('pago_estado', filter.pago_estado);
    if (filter.mes) params = params.set('mes', filter.mes);
    return this.http.get<CompraListResponse>(this.baseUrl, { params });
  }

  create(payload: CreateCompraPayload): Observable<Compra> {
    return this.http.post<Compra>(this.baseUrl, payload);
  }

  findOne(id: string): Observable<Compra> {
    return this.http.get<Compra>(`${this.baseUrl}/${id}`);
  }

  anular(id: string): Observable<Compra> {
    return this.http.patch<Compra>(`${this.baseUrl}/${id}/anular`, {});
  }

  pdfUrl(id: string): string {
    return `${environment.apiUrl}/pdf/compras/${id}`;
  }
}
