import { Injectable, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { SuscripcionApi, SuscripcionMe } from './suscripcion.api';

@Injectable({ providedIn: 'root' })
export class SuscripcionStateService {
  private readonly api = inject(SuscripcionApi);

  readonly state = signal<SuscripcionMe | null>(null);
  readonly loading = signal(false);

  private loaded = false;

  load(force = false): void {
    if (this.loading() || (this.loaded && !force)) return;
    this.loading.set(true);
    this.api.me().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (state) => {
        this.state.set(state);
        this.loaded = true;
      },
      error: () => {
        this.loaded = true;
      },
    });
  }

  refresh(): void {
    this.load(true);
  }
}
