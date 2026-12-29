import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, of, throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { NetworkService } from './network.service';
import { OfflineQueueService } from './offline-queue.service';

export const offlineInterceptor: HttpInterceptorFn = (req, next) => {
  const network = inject(NetworkService);
  const queue = inject(OfflineQueueService);

  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase());

  if (!network.online() && isMutation && queue.shouldQueue(req)) {
    return from(queue.enqueue(req)).pipe(
      switchMap((item) => of(new HttpResponse({ status: 202, body: { offlineQueued: true, queueId: item.id, message: 'Guardado sin conexión. Se enviará al recuperar internet.' } })))
    );
  }

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 0 && isMutation && queue.shouldQueue(req)) {
        return from(queue.enqueue(req)).pipe(
          switchMap((item) => of(new HttpResponse({ status: 202, body: { offlineQueued: true, queueId: item.id, message: 'Guardado sin conexión. Se enviará al recuperar internet.' } })))
        );
      }
      return throwError(() => error);
    }),
  );
};
