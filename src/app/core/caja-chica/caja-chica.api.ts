import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface CajaChicaMotivo { id: string; nombre: string; tipo?: 'INGRESO' | 'EGRESO' | null; activo: boolean; }
export interface CajaChicaMovimiento { id: string; fecha: string; monto: string|number; tipo: 'INGRESO'|'EGRESO'; descripcion?: string|null; referencia?: string|null; motivo?: CajaChicaMotivo|null; }

@Injectable({ providedIn: 'root' })
export class CajaChicaApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/caja-chica`;
  listMotivos(): Observable<CajaChicaMotivo[]> { return this.http.get<CajaChicaMotivo[]>(`${this.baseUrl}/motivos`); }
  createMotivo(payload: { nombre: string; tipo?: 'INGRESO' | 'EGRESO' }): Observable<CajaChicaMotivo> { return this.http.post<CajaChicaMotivo>(`${this.baseUrl}/motivos`, payload); }
  listMovimientos(fecha?: string, fechal?: string): Observable<CajaChicaMovimiento[]> {
    let params = new HttpParams();
    if (fecha) params = params.set('fecha', fecha);
    if (fechal) params = params.set('fechal', fechal);
    return this.http.get<CajaChicaMovimiento[]>(`${this.baseUrl}/movimientos`, { params });
  }
  createMovimiento(payload: any): Observable<CajaChicaMovimiento> { return this.http.post<CajaChicaMovimiento>(`${this.baseUrl}/movimientos`, payload); }
}
