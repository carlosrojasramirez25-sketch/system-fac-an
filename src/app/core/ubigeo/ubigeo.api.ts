import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Departamento { codigo: string; nombre: string; }
export interface Provincia { departamento_codigo: string; codigo: string; nombre: string; }
export interface Distrito { departamento_codigo: string; provincia_codigo: string; codigo: string; nombre: string; }

@Injectable({ providedIn: 'root' })
export class UbigeoApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/ubigeo`;

  departamentos(): Observable<Departamento[]> {
    return this.http.get<Departamento[]>(`${this.baseUrl}/departamentos`);
  }

  provincias(dep: string): Observable<Provincia[]> {
    return this.http.get<Provincia[]>(`${this.baseUrl}/departamentos/${dep}/provincias`);
  }

  distritos(dep: string, prov: string): Observable<Distrito[]> {
    return this.http.get<Distrito[]>(`${this.baseUrl}/departamentos/${dep}/provincias/${prov}/distritos`);
  }
}
