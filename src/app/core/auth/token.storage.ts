import { Injectable } from '@angular/core';
import { AuthUser } from './auth.models';

const USER_KEY = 'fs_auth_user';

@Injectable({ providedIn: 'root' })
export class TokenStorage {
  setUser(user: AuthUser): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  getUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  clear(): void {
    localStorage.removeItem(USER_KEY);
  }
}
