import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, tap, throwError } from 'rxjs';
import { AuthApi } from './auth.api';
import { AuthResponse, AuthUser, LoginRequest, RegisterRequest } from './auth.models';
import { TokenStorage } from './token.storage';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(AuthApi);
  private readonly storage = inject(TokenStorage);
  private readonly router = inject(Router);

  private readonly userSignal = signal<AuthUser | null>(this.storage.getUser());
  private readonly loadingSignal = signal(false);

  readonly user = this.userSignal.asReadonly();
  readonly isLoading = this.loadingSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.userSignal() && !!this.storage.getToken());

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

  logout(): void {
    this.storage.clear();
    this.userSignal.set(null);
    void this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return this.storage.getToken();
  }

  private handleAuthSuccess(response: AuthResponse): void {
    this.storage.setSession(response.accessToken, response.user);
    this.userSignal.set(response.user);
  }
}
