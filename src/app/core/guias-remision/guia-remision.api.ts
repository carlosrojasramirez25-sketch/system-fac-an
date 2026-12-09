import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type GuiaEstado = 'BORRADOR' | 'EMITIDO' | 'ANULADO' | 'ERROR';
export type SunatEstado = 'PENDIENTE_ENVIO' | 'ENVIADO' | 'ACEPTADO' | 'RECHAZADO' | 'ANULADO';
export type ModalidadTraslado = 'PUBLICO' | 'PRIVADO';

export interface GuiaRemision {
  id: string;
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
}

@Injectable({ providedIn: 'root' })
export class GuiaRemisionApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/guias-remision`;

  list(filter: GuiaRemisionFilter = {}): Observable<GuiaRemisionListResponse> {
    let params = new HttpParams();
    if (filter.page) params = params.set('page', filter.page);
    if (filter.limit) params = params.set('limit', filter.limit);
    if (filter.search?.trim()) params = params.set('search', filter.search.trim());
    if (filter.estado) params = params.set('estado', filter.estado);
    if (filter.sunat_estado) params = params.set('sunat_estado', filter.sunat_estado);
    return this.http.get<GuiaRemisionListResponse>(this.baseUrl, { params });
  }
}
