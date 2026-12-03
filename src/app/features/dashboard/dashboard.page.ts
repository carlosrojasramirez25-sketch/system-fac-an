import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-dashboard-page',
  template: `
    <div class="space-y-6">
      <section class="relative overflow-hidden rounded-3xl bg-slate-950 px-6 py-7 text-white shadow-[0_20px_50px_-20px_rgba(15,23,42,.6)] sm:px-8">
        <div class="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-500/20 blur-3xl"></div>
        <div class="pointer-events-none absolute -bottom-10 right-24 h-32 w-32 rounded-full bg-indigo-400/20 blur-2xl"></div>
        <p class="relative m-0 text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">Panel principal</p>
        <h1 class="relative mt-2 m-0 text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">
          Bienvenido{{ displayName() ? ', ' + displayName() : '' }}
        </h1>
        <p class="relative mt-2 m-0 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Sesión iniciada correctamente. Desde aquí podrás gestionar comprobantes, clientes y la configuración de tu empresa.
        </p>
      </section>

      <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        @for (c of cards; track c.label) {
          <article class="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="m-0 text-sm font-medium text-slate-500">{{ c.label }}</p>
                <p class="m-0 mt-2 text-2xl font-extrabold tracking-[-0.02em] text-slate-900">{{ c.value }}</p>
              </div>
              <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl" [class]="c.iconClass">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" [attr.d]="c.icon"/></svg>
              </div>
            </div>
            <p class="m-0 mt-3 text-xs text-slate-400">{{ c.hint }}</p>
          </article>
        }
      </section>

      <section class="grid gap-4 xl:grid-cols-3">
        <article class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm xl:col-span-2">
          <div class="flex items-center justify-between gap-3">
            <div>
              <h2 class="m-0 text-base font-bold text-slate-900">Actividad reciente</h2>
              <p class="m-0 mt-1 text-sm text-slate-500">Resumen rápido de tu espacio de trabajo.</p>
            </div>
            <span class="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Activo</span>
          </div>
          <div class="mt-6 grid gap-3 sm:grid-cols-3">
            <div class="rounded-xl bg-slate-50 p-4">
              <p class="m-0 text-xs font-medium uppercase tracking-wide text-slate-400">Tenant</p>
              <p class="m-0 mt-1 truncate text-sm font-semibold text-slate-800">{{ user()?.tenantId ?? '—' }}</p>
            </div>
            <div class="rounded-xl bg-slate-50 p-4">
              <p class="m-0 text-xs font-medium uppercase tracking-wide text-slate-400">Sucursal</p>
              <p class="m-0 mt-1 truncate text-sm font-semibold text-slate-800">{{ user()?.sucursalId ?? '—' }}</p>
            </div>
            <div class="rounded-xl bg-slate-50 p-4">
              <p class="m-0 text-xs font-medium uppercase tracking-wide text-slate-400">Sesión</p>
              <p class="m-0 mt-1 text-sm font-semibold text-slate-800">Cookie httpOnly</p>
            </div>
          </div>
        </article>

        <article class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <h2 class="m-0 text-base font-bold text-slate-900">Accesos rápidos</h2>
          <p class="m-0 mt-1 text-sm text-slate-500">Acciones comunes.</p>
          <div class="mt-5 space-y-2">
            @for (a of actions; track a.label) {
              <div class="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-3 text-sm font-medium text-slate-700 transition hover:border-slate-200 hover:bg-slate-50">
                <span class="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-600">
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" [attr.d]="a.icon"/></svg>
                </span>
                <span>{{ a.label }}</span>
              </div>
            }
          </div>
        </article>
      </section>
    </div>
  `,
})
export class DashboardPage {
  private readonly auth = inject(AuthService);
  readonly user = this.auth.user;
  readonly displayName = computed(() => {
    const u = this.user();
    if (!u) return '';
    return [u.nombre, u.apellido_paterno].filter(Boolean).join(' ').trim() || u.email;
  });

  readonly cards = [
    { label: 'Comprobantes', value: '—', hint: 'Módulo disponible próximamente', iconClass: 'bg-blue-50 text-blue-600', icon: 'M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z' },
    { label: 'Clientes', value: '—', hint: 'Módulo disponible próximamente', iconClass: 'bg-violet-50 text-violet-600', icon: 'M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z' },
    { label: 'Productos', value: '—', hint: 'Módulo disponible próximamente', iconClass: 'bg-amber-50 text-amber-600', icon: 'm20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z' },
    { label: 'Estado', value: 'OK', hint: 'Sistema operativo', iconClass: 'bg-emerald-50 text-emerald-600', icon: 'M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
  ];

  readonly actions = [
    { label: 'Crear comprobante', icon: 'M12 4.5v15m7.5-7.5h-15' },
    { label: 'Registrar cliente', icon: 'M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374 21c-2.331 0-4.512-.645-6.374-1.766Z' },
    { label: 'Ver configuración', icon: 'M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75' },
  ];
}
