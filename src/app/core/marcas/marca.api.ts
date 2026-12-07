import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Marca { id: string; nombre: string; activo: boolean; }

@Injectable({ providedIn: 'root' })
export class MarcaApi {
  private readonly http = inject(HttpClient);
  list(): Observable<Marca[]> { return this.http.get<Marca[]>(`${environment.apiUrl}/marcas`); }
}
