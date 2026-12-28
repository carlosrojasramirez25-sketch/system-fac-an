import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

export type GuiaEstado = 'BORRADOR' | 'EMITIDO' | 'ANULADO' | 'ERROR';
export type SunatEstado = 'PENDIENTE_ENVIO' | 'ENVIADO' | 'ACEPTADO' | 'RECHAZADO' | 'ANULADO' | 'ERROR';
export type ModalidadTraslado = 'PUBLICO' | 'PRIVADO';

export interface GuiaRemision {
  id: string | number;
  serie: string;
  correlativo?: number | null;
  guia_motivo_codigo: string;
  fecha_emision: string;
  fecha_traslado?: string | null;
  destinatario_nombre?: string | null;
  destinatario_nro_doc?: string | null;
  punto_partida?: string | null;
  punto_llegada?: string | null;
  modalidad_traslado?: ModalidadTraslado;
  estado: GuiaEstado;
  sunat_estado?: SunatEstado;
}

export interface GuiaRemisionListResponse {
  data: GuiaRemision[];
  meta: { total: number; page: number; limit: number; lastPage: number };
}

export interface GuiaRemisionFilter {
  page?: number;
  limit?: number;
  search?: string;
  estado?: GuiaEstado;
  sunat_estado?: SunatEstado;
  serie?: string;
  correlativo?: number;
  tipo_documento_codigo?: string;
}

export interface GuiaRemisionDetalleInput {
  nro_item: number;
  descripcion: string;
  cantidad: number;
  unidad_codigo?: string;
  producto_id?: number | null;
  codigo_producto?: string | null;
  peso?: number | null;
}

export interface TransporteSnapshot {
  conductor?: string;
  licencia?: string;
  placa?: string;
  empresa?: string;
  ruc?: string;
  mtc?: string;
}

export interface CreateGuiaRemisionPayload {
  guia_motivo_codigo: string;
  serie: string;
  fecha_emision: string;
  fecha_traslado?: string | null;
  modalidad_traslado: ModalidadTraslado;
  punto_partida: string;
  ubigeo_partida?: string | null;
  punto_llegada: string;
  ubigeo_llegada?: string | null;
  destinatario_tipo_doc_codigo?: string | null;
  destinatario_nro_doc?: string | null;
  destinatario_nombre?: string | null;
  peso_total?: number | null;
  unidad_peso?: string;
  observacion?: string | null;
  cliente_id?: number | null;
  venta_id?: number | null;
  transporte_snapshot?: TransporteSnapshot | null;
  detalles: GuiaRemisionDetalleInput[];
}

@Injectable({ providedIn: 'root' })
export class GuiaRemisionApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/guia-remision`;

  list(filter: GuiaRemisionFilter = {}): Observable<GuiaRemisionListResponse> {
    let params = new HttpParams();
    if (filter.page) params = params.set('page', filter.page);
    if (filter.limit) params = params.set('limit', filter.limit);
    if (filter.search?.trim()) params = params.set('search', filter.search.trim());
    if (filter.estado) params = params.set('estado', filter.estado);
    if (filter.sunat_estado) params = params.set('sunat_estado', filter.sunat_estado);
    if (filter.serie?.trim()) params = params.set('serie', filter.serie.trim());
    if (filter.correlativo) params = params.set('correlativo', filter.correlativo);
    if (filter.tipo_documento_codigo) params = params.set('tipo_documento_codigo', filter.tipo_documento_codigo);
    return this.http.get<any>(this.baseUrl, { params }).pipe(
      map((res) => {
        const data: GuiaRemision[] = Array.isArray(res) ? res : (res?.data ?? []);
        const total = Number(res?.meta?.total ?? res?.total ?? data.length) || 0;
        const page = Number(res?.meta?.page ?? filter.page ?? 1) || 1;
        const limit = Number(res?.meta?.limit ?? filter.limit ?? (data.length || 15)) || 15;
        const lastPage = Number(res?.meta?.lastPage ?? Math.max(1, Math.ceil(total / limit))) || 1;
        return { data, meta: { total, page, limit, lastPage } };
      }),
    );
  }

  create(payload: CreateGuiaRemisionPayload): Observable<GuiaRemision> {
    return this.http.post<GuiaRemision>(this.baseUrl, payload);
  }

  sendToSunat(id: string | number): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/${id}/sunat`, {});
  }

  getOne(id: string | number): Observable<GuiaRemision> {
    return this.http.get<GuiaRemision>(`${this.baseUrl}/${id}`);
  }
}
