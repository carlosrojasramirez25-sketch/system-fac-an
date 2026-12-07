import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Unidad { codigo: string; nombre: string; activo: boolean; }

@Injectable({ providedIn: 'root' })
export class UnidadApi {
  private readonly http = inject(HttpClient);
  list(): Observable<Unidad[]> { return this.http.get<Unidad[]>(`${environment.apiUrl}/unidades`); }
}
