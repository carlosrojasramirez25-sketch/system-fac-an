import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Cobranza { id: string; venta_id: string; fecha: string; monto: string|number; moneda: string; referencia?: string|null; estado: string; metodo_pago?: {nombre:string}|null; banco?: {nombre:string}|null; billetera_digital?: {nombre:string}|null; }

@Injectable({ providedIn: 'root' })
export class CobranzaApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/cobranzas`;
  listByVenta(ventaId: string): Observable<Cobranza[]> { return this.http.get<Cobranza[]>(`${this.baseUrl}/venta/${ventaId}`); }
  create(payload: any): Observable<Cobranza> { return this.http.post<Cobranza>(this.baseUrl, payload); }
  anular(id: string): Observable<Cobranza> { return this.http.patch<Cobranza>(`${this.baseUrl}/${id}/anular`, {}); }
}
