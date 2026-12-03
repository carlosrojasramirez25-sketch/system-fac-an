import { Component, input } from '@angular/core';

@Component({
  selector: 'app-placeholder-page',
  template: `
    <div class="relative overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white shadow-[0_20px_60px_-24px_rgba(15,23,42,.18)]">
      <div class="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-blue-100/70 blur-3xl"></div>
      <div class="pointer-events-none absolute -bottom-24 left-10 h-48 w-48 rounded-full bg-indigo-100/60 blur-3xl"></div>

      <div class="relative border-b border-slate-100 px-6 py-7 sm:px-8">
        <div class="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-700">
          <span class="h-1.5 w-1.5 rounded-full bg-blue-500"></span>
          Módulo
        </div>
        <h1 class="m-0 mt-4 text-3xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-4xl">{{ title() }}</h1>
        <p class="m-0 mt-3 max-w-2xl text-sm leading-relaxed text-slate-500 sm:text-base">
          Estamos preparando esta sección para que puedas gestionar {{ title().toLowerCase() }} con una experiencia rápida y clara.
        </p>
      </div>

      <div class="relative grid gap-6 px-6 py-8 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:items-center">
        <div class="max-w-xl rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center sm:p-10">
          <div class="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_12px_30px_-12px_rgba(37,99,235,.8)]">
            <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7"><path stroke-linecap="round" stroke-linejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085"/></svg>
          </div>
          <p class="m-0 mt-5 text-lg font-bold text-slate-900">En construcción</p>
          <p class="m-0 mt-2 text-sm leading-relaxed text-slate-500">Pronto tendrás aquí las herramientas necesarias para trabajar con {{ title().toLowerCase() }}.</p>
          <div class="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-medium text-slate-500 shadow-sm ring-1 ring-slate-200">
            <span class="h-2 w-2 animate-pulse rounded-full bg-amber-400"></span>
            Disponible próximamente
          </div>
        </div>

        <div class="grid gap-3">
          @for (f of features; track f) {
            <div class="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-4 shadow-sm">
              <div class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5"/></svg>
              </div>
              <p class="m-0 text-sm font-medium text-slate-700">{{ f }}</p>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class PlaceholderPage {
  readonly title = input('Sección');
  readonly features = ['Interfaz moderna y rápida', 'Integrado con tu cuenta y permisos', 'Diseñado para flujo de trabajo diario'];
}
