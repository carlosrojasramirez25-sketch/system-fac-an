import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type TipoPersona = 'NATURAL' | 'JURIDICA';

export interface Cliente {
  id: string;
  tipo_doc_codigo: string;
  nro_doc: string;
  tipo_persona: TipoPersona;
  razon_social: string;
  nombre_comercial?: string | null;
  direccion?: string | null;
  ubigeo?: string | null;
  email?: string | null;
  telefono?: string | null;
  retenedor: boolean;
  activo: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateClientePayload {
  tipo_doc_codigo: string;
  nro_doc: string;
  tipo_persona?: TipoPersona;
  razon_social: string;
  nombre_comercial?: string | null;
  direccion?: string | null;
  ubigeo?: string | null;
  email?: string | null;
  telefono?: string | null;
  retenedor?: boolean;
  activo?: boolean;
}

export type UpdateClientePayload = Partial<CreateClientePayload>;

@Injectable({ providedIn: 'root' })
export class ClienteApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/clientes`;

  list(): Observable<Cliente[]> {
    return this.http.get<Cliente[]>(this.baseUrl);
  }

  getOne(id: string): Observable<Cliente> {
    return this.http.get<Cliente>(`${this.baseUrl}/${id}`);
  }

  create(payload: CreateClientePayload): Observable<Cliente> {
    return this.http.post<Cliente>(this.baseUrl, payload);
  }

  update(id: string, payload: UpdateClientePayload): Observable<Cliente> {
    return this.http.patch<Cliente>(`${this.baseUrl}/${id}`, payload);
  }

  remove(id: string): Observable<Cliente> {
    return this.http.delete<Cliente>(`${this.baseUrl}/${id}`);
  }
}
