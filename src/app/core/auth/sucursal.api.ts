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
  activa: boolean;
}

@Injectable({ providedIn: 'root' })
export class SucursalApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/sucursal`;

  list(): Observable<Sucursal[]> {
    return this.http.get<Sucursal[]>(this.baseUrl);
  }
}
