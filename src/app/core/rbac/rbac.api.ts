import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Permission { id: number | string; code: string; name?: string; module_code?: string; }
export interface Role { id: number | string; name: string; description?: string | null; permissions?: Permission[]; permissionIds?: number[]; }
export interface UserRoleAssignment {
  id: string | number;
  roleId?: string | number;
  role_id?: string | number;
  roleName?: string;
  roleSlug?: string;
  sucursalId?: string | number | null;
  sucursal_id?: string | number | null;
  sucursalNombre?: string | null;
}

@Injectable({ providedIn: 'root' })
export class RbacApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/rbac`;

  listPermissions(): Observable<Permission[]> { return this.http.get<Permission[]>(`${this.baseUrl}/permissions`); }
  listRoles(): Observable<Role[]> { return this.http.get<Role[]>(`${this.baseUrl}/roles`); }
  getRole(id: string | number): Observable<Role> { return this.http.get<Role>(`${this.baseUrl}/roles/${id}`); }
  createRole(payload: { name: string; description?: string; permissionIds?: number[] }): Observable<Role> { return this.http.post<Role>(`${this.baseUrl}/roles`, payload); }
  updateRole(id: string | number, payload: { name?: string; description?: string; permissionIds?: number[] }): Observable<Role> { return this.http.patch<Role>(`${this.baseUrl}/roles/${id}`, payload); }
  deleteRole(id: string | number): Observable<unknown> { return this.http.delete(`${this.baseUrl}/roles/${id}`); }
  getUserRoles(userId: string | number): Observable<UserRoleAssignment[]> { return this.http.get<UserRoleAssignment[]>(`${this.baseUrl}/users/${userId}/roles`); }
  assignUserRoles(userId: string | number, payload: { roleIds: number[]; sucursalId?: number | null }): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/users/${userId}/roles`, payload);
  }
  removeUserRole(userId: string | number, assignmentId: string | number): Observable<unknown> {
    return this.http.delete(`${this.baseUrl}/users/${userId}/roles/${assignmentId}`);
  }
}
