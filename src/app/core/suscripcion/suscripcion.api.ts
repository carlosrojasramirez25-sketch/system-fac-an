import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PlanSuscripcion {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  precio: string;
  meses: number;
  max_usuarios: number;
  max_cias: number;
  max_sucursales: number;
  max_docs_mes: number | null;
  max_docs_ilimitado: boolean;
  incluye_busquedas: boolean;
}

export interface SuscripcionActual {
  id: string;
  estado: string;
  tipo_acceso: string;
  origen: string | null;
  es_prueba: boolean;
  inicia_en: string;
  vence_en: string | null;
  gracia_hasta?: string | null;
  cortesia_hasta?: string | null;
  acceso_hasta?: string | null;
  en_gracia?: boolean;
  dias_restantes: number | null;
  plan: PlanSuscripcion;
}

export interface PagoSuscripcion {
  id: string;
  estado: 'PENDIENTE' | 'CONFIRMADO' | 'RECHAZADO' | 'ANULADO';
  monto: string;
  moneda: string;
  medio_pago: string;
  referencia_externa: string | null;
  voucher_url: string | null;
  notas: string | null;
  plan: { id: string; codigo: string; nombre: string; precio: string; meses: number } | null;
  periodo_inicio: string | null;
  periodo_fin: string | null;
  confirmado_at: string | null;
  created_at: string;
}

export interface PagoAdmin extends PagoSuscripcion {
  usuario: { id: string; nombre: string; email: string } | null;
}

export interface SuscripcionMe {
  sin_suscripcion: boolean;
  solo_lectura: boolean;
  pago_pendiente: PagoSuscripcion | null;
  suscripcion: SuscripcionActual | null;
  trial: { vigente: boolean; dias_restantes: number; vence_en: string | null } | null;
}

@Injectable({ providedIn: 'root' })
export class SuscripcionApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/suscripcion`;

  me(): Observable<SuscripcionMe> {
    return this.http.get<SuscripcionMe>(`${this.baseUrl}/me`);
  }

  misPagos(): Observable<PagoSuscripcion[]> {
    return this.http.get<PagoSuscripcion[]>(`${this.baseUrl}/pagos`);
  }

  pagar(formData: FormData): Observable<PagoSuscripcion> {
    return this.http.post<PagoSuscripcion>(`${this.baseUrl}/pagos`, formData);
  }

  listarPagosAdmin(estado?: string): Observable<PagoAdmin[]> {
    const params = estado ? { estado } : undefined;
    return this.http.get<PagoAdmin[]>(`${environment.apiUrl}/admin/pagos`, { params });
  }

  aceptarPago(id: string): Observable<PagoSuscripcion> {
    return this.http.patch<PagoSuscripcion>(`${environment.apiUrl}/admin/pagos/${id}/aceptar`, {});
  }

  rechazarPago(id: string, motivo: string): Observable<PagoSuscripcion> {
    return this.http.patch<PagoSuscripcion>(`${environment.apiUrl}/admin/pagos/${id}/rechazar`, { motivo });
  }

  voucherBlob(id: string): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}/admin/pagos/${id}/voucher`, { responseType: 'blob' });
  }
}
