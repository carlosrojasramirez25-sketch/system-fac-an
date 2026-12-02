import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PlanModulo {
  module_code: string;
  enabled: boolean;
}

export interface PlanResponse {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  precio: string;
  meses: number;
  max_usuarios: number | null;
  max_cias: number | null;
  max_sucursales: number | null;
  max_docs_mes: number | null;
  max_docs_ilimitado: boolean;
  incluye_busquedas: boolean;
  activo: boolean;
  modulos: PlanModulo[];
}

@Injectable({ providedIn: 'root' })
export class PlanApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/plan`;

  list(): Observable<PlanResponse[]> {
    return this.http.get<PlanResponse[]>(this.baseUrl);
  }
}
