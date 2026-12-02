import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, CreateCiaRequest } from './auth.models';

@Injectable({ providedIn: 'root' })
export class CiaApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/cia`;

  create(payload: CreateCiaRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(this.baseUrl, payload);
  }

  uploadLogo(file: File): Observable<{ url: string }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ url: string }>(`${this.baseUrl}/upload-logo`, form);
  }
}
