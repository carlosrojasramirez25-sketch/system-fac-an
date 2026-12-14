import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface UsuarioSucursal { id: string; nombre: string; activa?: boolean; }
export interface UsuarioRol { id: string; name: string; sucursalId?: string | null; }
export interface Usuario {
  id: string;
  nombre: string;
  apellido_paterno: string;
  apellido_materno?: string | null;
  email: string;
  telefono?: string | null;
  activo: boolean;
  created_at?: string;
  sucursales?: UsuarioSucursal[];
  roles?: UsuarioRol[];
}

export interface CreateUsuarioPayload {
  nombre: string;
  apellido_paterno: string;
  apellido_materno: string;
  email: string;
  password: string;
  telefono?: string;
  sucursalIds: number[];
  roleIds?: number[];
  activo?: boolean;
}

export interface UpdateUsuarioPayload extends Partial<Omit<CreateUsuarioPayload, 'password'>> {
  password?: string;
}

@Injectable({ providedIn: 'root' })
export class UserApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/user`;

  list(): Observable<Usuario[]> { return this.http.get<Usuario[]>(this.baseUrl); }
  getOne(id: string): Observable<Usuario> { return this.http.get<Usuario>(`${this.baseUrl}/${id}`); }
  create(payload: CreateUsuarioPayload | FormData): Observable<Usuario> { return this.http.post<Usuario>(this.baseUrl, payload); }
  update(id: string, payload: UpdateUsuarioPayload): Observable<Usuario> { return this.http.patch<Usuario>(`${this.baseUrl}/${id}`, payload); }
  remove(id: string): Observable<unknown> { return this.http.delete(`${this.baseUrl}/${id}`); }
}
