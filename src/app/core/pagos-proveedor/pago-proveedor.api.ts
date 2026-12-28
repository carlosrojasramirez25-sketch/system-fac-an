import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PagoProveedor { id: string; fecha_pago: string; monto: string|number; moneda: string; estado: string; referencia?: string|null; proveedor?: { razon_social?: string; nro_doc?: string } | null; detalles?: any[]; }

@Injectable({ providedIn: 'root' })
export class PagoProveedorApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/pagos-proveedor`;
  list(): Observable<PagoProveedor[]> { return this.http.get<PagoProveedor[]>(this.baseUrl); }
  create(payload: any): Observable<PagoProveedor> { return this.http.post<PagoProveedor>(this.baseUrl, payload); }
  anular(id: string): Observable<PagoProveedor> { return this.http.patch<PagoProveedor>(`${this.baseUrl}/${id}/anular`, {}); }
}
