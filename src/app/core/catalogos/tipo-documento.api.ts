import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface TipoDocumento {
  codigo: string;
  descripcion: string;
  sigla: string;
  codigo_sunat: string | null;
  activo: boolean;
}

@Injectable({ providedIn: 'root' })
export class TipoDocumentoApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tipos-documento`;

  list(): Observable<TipoDocumento[]> {
    return this.http.get<TipoDocumento[]>(this.baseUrl);
  }
}
