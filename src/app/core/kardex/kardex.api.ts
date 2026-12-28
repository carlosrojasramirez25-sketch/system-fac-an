import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface KardexRow {
  id: string;
  occurred_at: string;
  tipo: 'ENTRADA' | 'SALIDA';
  origen: string;
  cantidad: string | number;
  costo_unit?: string | number | null;
  saldo_after?: string | number | null;
  referencia?: string | null;
  motivo?: string | null;
  entrada?: number | string;
  salida?: number | string;
  producto?: { id: string; codigo?: string | null; descripcion: string; unidad_codigo: string } | null;
}

@Injectable({ providedIn: 'root' })
export class KardexApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/kardex`;
  list(filter: { sucursal_id?: number; producto_id?: number; fecha?: string; fechal?: string }): Observable<KardexRow[]> {
    return this.http.post<KardexRow[]>(this.baseUrl, filter);
  }
}
