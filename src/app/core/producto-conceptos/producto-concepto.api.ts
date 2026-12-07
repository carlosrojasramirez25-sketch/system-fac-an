import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ProductoConcepto { id: string; codigo: string; nombre: string; activo: boolean; }

@Injectable({ providedIn: 'root' })
export class ProductoConceptoApi {
  private readonly http = inject(HttpClient);
  list(): Observable<ProductoConcepto[]> { return this.http.get<ProductoConcepto[]>(`${environment.apiUrl}/productos-conceptos`); }
}
