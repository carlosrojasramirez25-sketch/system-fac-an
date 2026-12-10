import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Proveedor {
  id: string;
  tipo_doc_codigo: string;
  nro_doc: string;
  razon_social: string;
  direccion?: string | null;
  email?: string | null;
  telefono?: string | null;
  activo: boolean;
}

@Injectable({ providedIn: 'root' })
export class ProveedorApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/proveedores`;

  list(): Observable<Proveedor[]> {
    return this.http.get<Proveedor[]>(this.baseUrl);
  }

  create(payload: { tipo_doc_codigo: string; nro_doc: string; razon_social: string; direccion?: string | null; email?: string | null; telefono?: string | null; activo?: boolean }): Observable<Proveedor> {
    return this.http.post<Proveedor>(this.baseUrl, payload);
  }
}
