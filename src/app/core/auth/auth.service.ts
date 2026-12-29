import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, tap, throwError } from 'rxjs';
import { AuthApi } from './auth.api';
import { AuthResponse, AuthUser, LoginRequest, RegisterRequest } from './auth.models';
import { TokenStorage } from './token.storage';
import { MenuApi } from '../layout/menu.api';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(AuthApi);
  private readonly storage = inject(TokenStorage);
  private readonly router = inject(Router);
  private readonly menuApi = inject(MenuApi);

  private readonly userSignal = signal<AuthUser | null>(this.storage.getUser());
  private readonly loadingSignal = signal(false);

  readonly user = this.userSignal.asReadonly();
  readonly isLoading = this.loadingSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.userSignal());
  readonly needsOnboarding = computed(() => {
    const u = this.userSignal();
    return !!u && u.role === 'PROPIETARIO' && !u.tenantId;
  });

  login(payload: LoginRequest): Observable<AuthResponse> {
    this.loadingSignal.set(true);
    return this.api.login(payload).pipe(
      tap((res) => this.handleAuthSuccess(res)),
      catchError((err) => throwError(() => err)),
      finalize(() => this.loadingSignal.set(false)),
    );
  }

  register(payload: RegisterRequest): Observable<AuthResponse> {
    this.loadingSignal.set(true);
    return this.api.register(payload).pipe(
      tap((res) => this.handleAuthSuccess(res)),
      catchError((err) => throwError(() => err)),
      finalize(() => this.loadingSignal.set(false)),
    );
  }

  hydrate(): Observable<AuthUser | null> {
    if (!this.userSignal()) return of(null);
    return this.api.me().pipe(
      tap((res) => this.handleAuthSuccess(res)),
      map((res) => res.user),
      catchError((err) => {
        const status = (err as any)?.status;
        const offline = (typeof navigator !== 'undefined' && !navigator.onLine) || status === 0 || status === 504;
        if (!offline) this.clearSession();
        return of(this.userSignal());
      }),
    );
  }

  logout(): void {
    this.api.logout().subscribe({ error: () => undefined });
    this.clearSession();
    void this.router.navigate(['/auth/login']);
  }

  setSucursal(sucursalId: string | null): void {
    const current = this.userSignal();
    if (!current) return;
    const next = { ...current, sucursalId };
    this.storage.setUser(next);
    this.userSignal.set(next);
  }

  switchSucursal(sucursalId: string, tenantId?: string | null): Observable<AuthResponse> {
    const current = this.userSignal();
    const id = Number(sucursalId);
    const idCia = Number(tenantId ?? current?.tenantId);
    return this.api.switchSucursal({ id, idCia }).pipe(
      tap((res) => this.handleAuthSuccess(res)),
    );
  }

  handleAuthSuccess(response: AuthResponse): void {
    this.menuApi.clearCache();
    const perms = response.permissions ?? (response.user as any)?.permissions;
    const user = (Array.isArray(perms) ? { ...response.user, permissions: perms } : { ...response.user }) as AuthUser;
    this.storage.setUser(user);
    this.userSignal.set(user);
  }

  private clearSession(): void {
    this.menuApi.clearCache();
    this.storage.clear();
    this.userSignal.set(null);
  }
}
