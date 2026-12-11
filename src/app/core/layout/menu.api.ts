import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface MenuItem {
  code: string;
  label: string;
  icon: string | null;
  route: string;
  moduleCode?: string | null;
  permissions?: string[];
  children?: MenuItem[];
}

@Injectable({ providedIn: 'root' })
export class MenuApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/menu`;
  private menu$?: Observable<MenuItem[]>;

  getMenu(force = false): Observable<MenuItem[]> {
    if (force || !this.menu$) {
      this.menu$ = this.http.get<MenuItem[]>(this.baseUrl).pipe(shareReplay(1));
    }
    return this.menu$;
  }

  clearCache(): void {
    this.menu$ = undefined;
  }
}
