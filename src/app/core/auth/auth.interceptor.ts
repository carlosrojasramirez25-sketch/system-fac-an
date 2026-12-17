import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { TokenStorage } from './token.storage';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const storage = inject(TokenStorage);
  const router = inject(Router);
  const authReq = req.clone({ withCredentials: true });

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 &&
        !req.url.includes('/auth/login') && !req.url.includes('/auth/register') && !req.url.includes('/auth/me')) {
        storage.clear();
        void router.navigate(['/auth/login']);
      }
      if (error instanceof HttpErrorResponse && error.status === 403) {
        const url = router.url || '';
        if (url !== '/dashboard' && !url.startsWith('/auth/')) {
          void router.navigate(['/dashboard'], { queryParams: { denied: '1' } });
        }
      }
      return throwError(() => error);
    }),
  );
};
