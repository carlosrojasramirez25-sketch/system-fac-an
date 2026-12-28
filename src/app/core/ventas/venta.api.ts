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
  referencia_venta_id?: string | number | null;
  referencia_tipo_documento_codigo?: string | null;
  referencia_serie?: string | null;
  referencia_correlativo?: number | string | null;
  motivo_nc_nd_codigo?: string | null;
  motivo_nc_nd?: string | null;
  sunat_codigo?: string | null;
  sunat_mensaje?: string | null;
  sunat_enviado_at?: string | null;
  sunat_aceptado_at?: string | null;
  es_anticipo?: boolean;
  anticipo_total?: number | string;
  tipo_documento?: { codigo: string; descripcion?: string; sigla?: string } | null;
  cliente?: { id: string | number; razon_social?: string; nro_doc?: string } | null;
}

export interface VentaDetalle {
  nro_item: number;
  producto_id?: string | number | null;
  codigo_producto?: string | null;
  codigo_sunat?: string | null;
  descripcion: string;
  unidad_codigo?: string | null;
  cantidad: number | string;
  valor_unitario?: number | string;
  precio_unitario?: number | string;
  descuento?: number | string;
  afectacion_igv?: string | null;
  codigo_afectacion?: string | null;
  igv_porcentaje?: number | string;
  valor_venta?: number | string;
  igv?: number | string;
  isc?: number | string;
  icbper?: number | string;
  total?: number | string;
}

export interface VentaAnticipoAplicado {
  id?: string | number;
  anticipo_venta_id?: string | number;
  venta_id?: string | number;
  monto: number | string;
  base?: number | string;
  igv?: number | string;
  serie?: string | null;
  correlativo?: string | number | null;
  numero?: string | null;
  fecha_emision?: string | null;
  total_anticipo?: number | string | null;
  total_venta?: number | string | null;
  estado?: string | null;
  sunat_estado?: string | null;
}

export interface AvailableAdvance {
  id: string | number;
  serie: string;
  correlativo: string | number | null;
  numero: string;
  fecha_emision: string;
  moneda: string;
  total: number | string;
  aplicado: number | string;
  disponible: number | string;
  cliente_id?: string | number | null;
  cliente_nombre?: string | null;
  cliente_nro_doc?: string | null;
  sunat_estado?: string | null;
}

export interface NotaMotivo {
  codigo: string;
  descripcion: string;
}

export interface CreditNotesBalance {
  cliente_nro_doc: string;
  saldo_total: number;
  notas: {
    id: string | number;
    serie: string;
    correlativo: string | number | null;
    numero: string;
    fecha_emision: string;
    moneda: string;
    total: number | string;
    saldo: number | string;
    motivo_nc_nd_codigo?: string | null;
    motivo_nc_nd?: string | null;
  }[];
}

export interface VentaDetail extends VentaListItem {
  detalles?: VentaDetalle[];
  observacion?: string | null;
  descuento_global?: number | string;
  op_gravada?: number | string;
  op_exonerada?: number | string;
  op_inafecta?: number | string;
  op_gratuita?: number | string;
  igv?: number | string;
  total_bruto?: number | string;
  anticipo_aplicado_total?: number | string;
  anticipo_disponible?: number | string;
  emisor_snapshot?: Record<string, unknown> | null;
  anticipos_aplicados?: VentaAnticipoAplicado[];
  anticipos_usados?: VentaAnticipoAplicado[];
  referencia_venta?: {
    id: string | number;
    tipo_documento_codigo: string;
    serie: string;
    correlativo: string | number | null;
    fecha_emision?: string;
    total?: number | string;
  } | null;
  notas?: {
    id: string | number;
    tipo_documento_codigo: string;
    serie: string;
    correlativo: string | number | null;
    fecha_emision?: string;
    total?: number | string;
    motivo_nc_nd_codigo?: string | null;
    motivo_nc_nd?: string | null;
    estado?: string;
    sunat_estado?: string | null;
  }[];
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

  getSeries(tipoDocumentoCodigo: string, ref?: string): Observable<any[]> {
    let params = new HttpParams();
    if (ref) params = params.set('ref', ref);
    return this.http.get<any[]>(`${this.baseUrl}/series/${encodeURIComponent(tipoDocumentoCodigo)}`, { params });
  }

  getNoteMotives(tipoDocumentoCodigo: string): Observable<NotaMotivo[]> {
    return this.http.get<NotaMotivo[]>(`${this.baseUrl}/note-motivos/${encodeURIComponent(tipoDocumentoCodigo)}`);
  }

  getAdvances(params: { cliente_nro_doc?: string; moneda?: string; serie?: string; venta_anticipo_id?: string | number } = {}): Observable<AvailableAdvance[]> {
    let httpParams = new HttpParams();
    if (params.cliente_nro_doc) httpParams = httpParams.set('cliente_nro_doc', params.cliente_nro_doc);
    if (params.moneda) httpParams = httpParams.set('moneda', params.moneda);
    if (params.serie) httpParams = httpParams.set('serie', params.serie);
    if (params.venta_anticipo_id != null) httpParams = httpParams.set('venta_anticipo_id', String(params.venta_anticipo_id));
    return this.http.get<AvailableAdvance[]>(`${this.baseUrl}/advances`, { params: httpParams });
  }

  getCreditNotesBalance(clienteNroDoc: string): Observable<CreditNotesBalance> {
    return this.http.get<CreditNotesBalance>(`${this.baseUrl}/credit-notes/balance/${encodeURIComponent(clienteNroDoc)}`);
  }

  sendToSunat(id: string | number): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/${id}/sunat`, {});
  }

  anularSunat(id: string | number, motivo?: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/${id}/sunat/anular`, { motivo });
  }

  resumenDiario(ventaId: string | number): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/sunat/resumen-diario`, { venta_id: Number(ventaId) });
  }

  updateProformaAventa(id: string | number, payload: { tip_doc_cod: string; serie: string; correlativo: number }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/proformaAventa/${id}`, payload);
  }

  pdfUrl(id: string | number): string {
    return `${environment.apiUrl}/pdf/ventas/${id}`;
  }
}
