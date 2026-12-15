import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type VentaEstado = 'BORRADOR' | 'EMITIDO' | 'ANULADO';
export type SunatEstado = 'PENDIENTE_ENVIO' | 'ENVIADO' | 'ACEPTADO' | 'RECHAZADO' | 'ANULADO' | 'OBSERVADO' | 'ERROR';

export interface VentaListItem {
  id: string | number;
  tipo_documento_codigo: string;
  serie: string;
  correlativo: number | null;
  fecha_emision: string;
  cliente_nombre?: string | null;
  cliente_nro_doc?: string | null;
  cliente_tipo_doc_codigo?: string | null;
  cliente_direccion?: string | null;
  cliente_id?: string | number | null;
  moneda?: string;
  total?: number | string;
  saldo?: number | string;
  estado?: VentaEstado | string;
  sunat_estado?: SunatEstado | string;
  forma_pago?: string | null;
  tipo_documento?: { codigo: string; descripcion?: string; sigla?: string } | null;
  cliente?: { id: string | number; razon_social?: string; nro_doc?: string } | null;
}

export interface VentaDetalle {
  nro_item: number;
  producto_id?: string | number | null;
  codigo_producto?: string | null;
  descripcion: string;
  unidad_codigo?: string | null;
  cantidad: number | string;
  precio_unitario?: number | string;
  total?: number | string;
}

export interface VentaDetail extends VentaListItem {
  detalles?: VentaDetalle[];
  observacion?: string | null;
  op_gravada?: number | string;
  op_exonerada?: number | string;
  op_inafecta?: number | string;
  igv?: number | string;
  cliente?: { id: string | number; razon_social?: string; nro_doc?: string; tipo_doc_codigo?: string; direccion?: string } | null;
}

export interface VentaListResponse {
  data: VentaListItem[];
  meta: { total: number; page: number; limit: number; lastPage: number };
  summary?: { total?: number | string; igv?: number | string; saldo?: number | string };
}

export interface VentaFilter {
  tipo_documento_codigo?: string;
  serie?: string;
  correlativo?: number;
  page?: number;
  limit?: number;
  search?: string;
  cliente?: string;
  estado?: VentaEstado;
  fecha_inicio?: string;
  fecha_fin?: string;
}

@Injectable({ providedIn: 'root' })
export class VentaApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/ventas`;

  list(filter: VentaFilter = {}): Observable<VentaListResponse> {
    let params = new HttpParams();
    if (filter.tipo_documento_codigo) params = params.set('tipo_documento_codigo', filter.tipo_documento_codigo);
    if (filter.serie?.trim()) params = params.set('serie', filter.serie.trim());
    if (filter.correlativo) params = params.set('correlativo', filter.correlativo);
    if (filter.page) params = params.set('page', filter.page);
    if (filter.limit) params = params.set('limit', filter.limit);
    if (filter.search?.trim()) params = params.set('search', filter.search.trim());
    if (filter.cliente?.trim()) params = params.set('cliente', filter.cliente.trim());
    if (filter.estado) params = params.set('estado', filter.estado);
    if (filter.fecha_inicio) params = params.set('fecha_inicio', filter.fecha_inicio);
    if (filter.fecha_fin) params = params.set('fecha_fin', filter.fecha_fin);
    return this.http.get<VentaListResponse>(this.baseUrl, { params });
  }

  getOne(id: string | number): Observable<VentaDetail> {
    return this.http.get<VentaDetail>(`${this.baseUrl}/${id}`);
  }

  create(payload: any): Observable<any> {
    return this.http.post<any>(this.baseUrl, payload);
  }

  getSeries(tipoDocumentoCodigo: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/series/${encodeURIComponent(tipoDocumentoCodigo)}`);
  }

  updateProformaAventa(id: string | number, payload: { tip_doc_cod: string; serie: string; correlativo: number }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/proformaAventa/${id}`, payload);
  }
}
