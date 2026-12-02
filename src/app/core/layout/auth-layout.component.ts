import { Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet],
  template: `
    <div class="relative min-h-dvh overflow-hidden bg-slate-50 text-slate-900">
      <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(1200px_600px_at_10%_-10%,#dbeafe_0%,transparent_60%),radial-gradient(900px_500px_at_110%_110%,rgba(253,230,138,.33)_0%,transparent_55%),linear-gradient(135deg,#f8fafc_0%,#eef2ff_100%)]"></div>
      <div class="pointer-events-none absolute -right-20 -top-30 h-105 w-105 rounded-full bg-blue-200/40 blur-[2px]"></div>
      <div class="pointer-events-none absolute -bottom-30 -left-15 h-80 w-80 rounded-full bg-amber-200/40 blur-[2px]"></div>

      @if (isRegister()) {
        <main class="relative z-10 mx-auto flex min-h-dvh w-[min(1120px,calc(100%-2rem))] items-center justify-center py-10">
          <router-outlet />
        </main>
      } @else {
        <main class="relative z-10 mx-auto grid min-h-dvh w-[min(1120px,calc(100%-2rem))] items-center gap-8 py-8 lg:grid-cols-[1.1fr_.9fr]">
          <section class="py-2">
            <div class="mb-5 grid h-13 w-13 place-items-center rounded-[14px] bg-linear-to-br from-blue-700 to-sky-500 font-bold tracking-tight text-white shadow-[0_10px_30px_rgba(29,78,216,.25)]">
              FS
            </div>
            <p class="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-brand-600">Facturación Inteligente</p>
            <h1 class="m-0 mb-4 max-w-[12ch] text-[clamp(2rem,5vw,3.5rem)] leading-[1.05] tracking-[-0.03em] font-extrabold">
              Controla tu facturación con claridad.
            </h1>
            <p class="m-0 mb-6 max-w-[52ch] text-base leading-7 text-slate-600">
              Plataforma moderna para gestionar clientes, comprobantes y cobros en un solo lugar.
            </p>
            <ul class="m-0 grid list-none gap-3 p-0">
              <li class="flex items-center gap-2.5 text-[0.95rem] text-slate-700">
                <span class="h-2 w-2 rounded-full bg-brand-600 shadow-[0_0_0_4px_rgba(37,99,235,.1)]"></span>
                Acceso seguro para tu equipo
              </li>
              <li class="flex items-center gap-2.5 text-[0.95rem] text-slate-700">
                <span class="h-2 w-2 rounded-full bg-brand-600 shadow-[0_0_0_4px_rgba(37,99,235,.1)]"></span>
                Flujos rápidos de emisión y seguimiento
              </li>
              <li class="flex items-center gap-2.5 text-[0.95rem] text-slate-700">
                <span class="h-2 w-2 rounded-full bg-brand-600 shadow-[0_0_0_4px_rgba(37,99,235,.1)]"></span>
                Arquitectura lista para escalar
              </li>
            </ul>
          </section>

          <section class="flex justify-center">
            <router-outlet />
          </section>
        </main>
      }
    </div>
  `,
})
export class AuthLayoutComponent {
  private readonly router = inject(Router);
  readonly isRegister = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.includes('/register')),
      startWith(this.router.url.includes('/register')),
    ),
    { initialValue: this.router.url.includes('/register') },
  );
}
