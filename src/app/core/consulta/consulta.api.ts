import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RucConsultaResponse {
  ruc: string;
  razon_social: string;
  estado: string;
  es_baja: boolean;
  condicion: string;
  direccion: string;
  ubigeo: string;
  departamento: string;
  provincia: string;
  distrito: string;
}

@Injectable({ providedIn: 'root' })
export class ConsultaApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  consultarRuc(ruc: string): Observable<RucConsultaResponse> {
    return this.http.get<RucConsultaResponse>(`${this.baseUrl}/sunat/${ruc}`);
  }
}
