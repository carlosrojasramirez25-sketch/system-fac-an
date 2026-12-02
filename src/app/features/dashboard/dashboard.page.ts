import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-dashboard-page',
  template: `
    <div class="min-h-dvh bg-slate-50 text-slate-900">
      <div class="mx-auto w-[min(1100px,calc(100%-2rem))] py-8">
        <header class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p class="mb-1.5 text-xs font-bold uppercase tracking-[0.12em] text-brand-600">Panel</p>
            <h1 class="m-0 text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold tracking-[-0.02em]">
              Bienvenido{{ displayName() ? ', ' + displayName() : '' }}
            </h1>
            <p class="mt-2 m-0 text-slate-600">Sesión iniciada correctamente en Facturación System.</p>
          </div>
          <button
            type="button"
            (click)="logout()"
            class="cursor-pointer rounded-[10px] border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-900 transition hover:bg-slate-100"
          >
            Cerrar sesión
          </button>
        </header>

        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 class="m-0 mb-2 text-base font-bold">Estado</h2>
          <p class="m-0 leading-relaxed text-slate-600">
            Autenticación por cookie httpOnly activa. Contexto:
            <code class="rounded-md bg-brand-50 px-1.5 py-0.5 text-[0.92em] text-brand-700">
              tenant {{ user()?.tenantId ?? '—' }} / sucursal {{ user()?.sucursalId ?? '—' }}
            </code>
          </p>
        </section>
      </div>
    </div>
  `,
})
export class DashboardPage {
  private readonly auth = inject(AuthService);
  readonly user = this.auth.user;
  readonly displayName = computed(() => {
    const u = this.user();
    if (!u) return '';
    const full = [u.nombre, u.apellido_paterno].filter(Boolean).join(' ').trim();
    return full || u.email;
  });
  logout(): void {
    this.auth.logout();
  }
}
