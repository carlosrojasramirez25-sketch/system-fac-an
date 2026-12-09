import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { GuiaRemisionApi, type GuiaRemision, type GuiaEstado, type SunatEstado } from '../../core/guias-remision/guia-remision.api';

@Component({
  selector: 'app-guias-remision-page',
  imports: [FormsModule, DatePipe],
  template: `
    <div class="space-y-4">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Guías</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ total() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Registros encontrados</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Emitidas</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-emerald-700">{{ emitidas() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">En la página actual</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Pendientes SUNAT</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-amber-700">{{ pendientesSunat() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Por enviar/aceptar</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Anuladas</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-red-600">{{ anuladas() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">En la página actual</p>
        </div>
      </div>

      <section class="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
        <div class="flex items-center border-b border-slate-300 bg-white px-4">
          @for (tab of estadoTabs; track tab.value) {
            <button type="button" (click)="setEstadoFilter(tab.value)" class="-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-[13px] font-semibold transition" [class]="estadoFilter() === tab.value ? 'border-[#714B67] text-[#714B67]' : 'border-transparent text-slate-500 hover:text-slate-800'">
              {{ tab.label }}
            </button>
          }
        </div>

        <div class="flex flex-col gap-3 border-b border-slate-300 bg-[#f8f9fa] px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div class="flex flex-1 flex-col gap-3 md:flex-row md:items-center">
            <div class="relative w-full md:max-w-sm">
              <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
              <input [ngModel]="search()" (ngModelChange)="onSearchChange($event)" type="text" placeholder="Buscar por serie, número o destinatario..."
                class="h-9 w-full rounded border border-slate-300 bg-white pl-9 pr-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
            </div>
            <button type="button" (click)="clearFilters()" class="inline-flex h-9 items-center justify-center rounded px-3 text-[13px] font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900">Limpiar</button>
          </div>
          <button type="button" disabled class="inline-flex h-9 items-center gap-2 rounded bg-blue-600 px-3.5 text-[13px] font-semibold text-white opacity-60 cursor-not-allowed" title="Crea la guía desde el backend (pendiente)">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
            Nueva guía
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr class="border-b border-slate-300 bg-[#f8f9fa]">
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Guía</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Destinatario</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Emisión / Traslado</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Motivo</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">SUNAT</th>
                <th class="px-4 py-2.5 text-[13px] font-semibold text-slate-700">Estado</th>
              </tr>
            </thead>
            <tbody>
              @for (g of guias(); track g.id) {
                <tr class="border-b border-slate-200 bg-white transition-colors duration-100 hover:bg-[#eef5ff]">
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-semibold text-slate-900">{{ g.serie }}-{{ g.correlativo ?? '—' }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">Guía de remisión</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-medium text-slate-900">{{ g.destinatario_nombre || '—' }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ g.destinatario_nro_doc || 'Sin documento' }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-700">
                    <p class="m-0">{{ g.fecha_emision | date:'dd/MM/yyyy' }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">Traslado: {{ g.fecha_traslado ? (g.fecha_traslado | date:'dd/MM/yyyy') : '—' }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-700">{{ motivoLabel(g.guia_motivo_codigo) }}</td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <span class="inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium" [class]="sunatBadge(g.sunat_estado)">{{ sunatLabel(g.sunat_estado) }}</span>
                  </td>
                  <td class="px-4 py-3">
                    <span class="inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium" [class]="estadoBadge(g.estado)">{{ estadoLabel(g.estado) }}</span>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-5 py-14">
                    <div class="mx-auto flex max-w-sm flex-col items-center text-center">
                      <div class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125"/></svg>
                      </div>
                      <p class="m-0 mt-4 text-[13px] font-medium text-slate-800">{{ loading() ? 'Cargando guías...' : 'No se encontraron guías de remisión' }}</p>
                      <p class="m-0 mt-1 text-[13px] text-slate-500">{{ loading() ? 'Espere un momento.' : (loadError() || 'Aún no hay registros. El alta se conectará al backend que estás construyendo.') }}</p>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="flex flex-col gap-2 border-t border-slate-300 bg-[#f8f9fa] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p class="m-0 text-[13px] text-slate-600">{{ guias().length }} / {{ total() }}</p>
          <div class="flex items-center gap-1.5">
            <button type="button" (click)="prevPage()" [disabled]="page() <= 1" class="inline-flex h-8 items-center rounded border border-slate-300 bg-white px-2.5 text-[13px] text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5"/></svg>
            </button>
            <span class="min-w-[72px] px-2 text-center text-[13px] text-slate-700">{{ page() }} / {{ lastPage() }}</span>
            <button type="button" (click)="nextPage()" [disabled]="page() >= lastPage()" class="inline-flex h-8 items-center rounded border border-slate-300 bg-white px-2.5 text-[13px] text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5"/></svg>
            </button>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class GuiasRemisionPage {
  private readonly api = inject(GuiaRemisionApi);

  readonly estadoTabs: { label: string; value: 'TODOS' | GuiaEstado }[] = [
    { label: 'Todas', value: 'TODOS' },
    { label: 'Borradores', value: 'BORRADOR' },
    { label: 'Emitidas', value: 'EMITIDO' },
    { label: 'Anuladas', value: 'ANULADO' },
  ];

  readonly guias = signal<GuiaRemision[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly total = signal(0);
  readonly page = signal(1);
  readonly lastPage = signal(1);
  readonly limit = 15;
  readonly search = signal('');
  readonly estadoFilter = signal<'TODOS' | GuiaEstado>('TODOS');
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true); this.loadError.set('');
    const filter: { page: number; limit: number; search?: string; estado?: GuiaEstado } = { page: this.page(), limit: this.limit };
    const q = this.search().trim(); if (q) filter.search = q;
    if (this.estadoFilter() !== 'TODOS') filter.estado = this.estadoFilter() as GuiaEstado;
    this.api.list(filter).subscribe({
      next: (res) => { this.guias.set(res.data ?? []); this.total.set(res.meta?.total ?? res.data?.length ?? 0); this.lastPage.set(res.meta?.lastPage ?? 1); this.loading.set(false); },
      error: (err) => { this.guias.set([]); this.total.set(0); this.lastPage.set(1); this.loading.set(false); this.loadError.set(err?.error?.message || err?.error?.error || 'No se pudo cargar (endpoint /guias-remision pendiente).'); },
    });
  }

  readonly emitidas = computed(() => this.guias().filter((g) => g.estado === 'EMITIDO').length);
  readonly anuladas = computed(() => this.guias().filter((g) => g.estado === 'ANULADO').length);
  readonly pendientesSunat = computed(() => this.guias().filter((g) => (g.sunat_estado ?? 'PENDIENTE_ENVIO') === 'PENDIENTE_ENVIO' && g.estado !== 'ANULADO').length);

  setEstadoFilter(v: 'TODOS' | GuiaEstado): void { this.estadoFilter.set(v); this.page.set(1); this.load(); }
  onSearchChange(v: string): void { this.search.set(v); if (this.searchTimer) clearTimeout(this.searchTimer); this.searchTimer = setTimeout(() => { this.page.set(1); this.load(); }, 300); }
  clearFilters(): void { this.search.set(''); this.estadoFilter.set('TODOS'); this.page.set(1); this.load(); }
  prevPage(): void { if (this.page() > 1) { this.page.update((p) => p - 1); this.load(); } }
  nextPage(): void { if (this.page() < this.lastPage()) { this.page.update((p) => p + 1); this.load(); } }

  estadoLabel(v: GuiaEstado): string { return ({ BORRADOR: 'Borrador', EMITIDO: 'Emitido', ANULADO: 'Anulado', ERROR: 'Error' } as Record<string,string>)[v] ?? v; }
  estadoBadge(v: GuiaEstado): string { return ({ BORRADOR: 'bg-slate-200 text-slate-700', EMITIDO: 'bg-emerald-100 text-emerald-800', ANULADO: 'bg-red-100 text-red-700', ERROR: 'bg-amber-100 text-amber-800' } as Record<string,string>)[v] ?? 'bg-slate-100 text-slate-700'; }
  sunatLabel(v?: SunatEstado): string { return ({ PENDIENTE_ENVIO: 'Pendiente', ENVIADO: 'Enviado', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado', ANULADO: 'Anulado' } as Record<string,string>)[v ?? 'PENDIENTE_ENVIO'] ?? 'Pendiente'; }
  sunatBadge(v?: SunatEstado): string { return ({ PENDIENTE_ENVIO: 'bg-amber-100 text-amber-800', ENVIADO: 'bg-blue-100 text-blue-800', ACEPTADO: 'bg-emerald-100 text-emerald-800', RECHAZADO: 'bg-red-100 text-red-700', ANULADO: 'bg-slate-200 text-slate-700' } as Record<string,string>)[v ?? 'PENDIENTE_ENVIO'] ?? 'bg-slate-100 text-slate-700'; }
  motivoLabel(code: string): string { return ({ '01': 'Venta', '02': 'Compra', '04': 'Traslado entre establecimientos', '08': 'Importación', '09': 'Exportación', '13': 'Otros' } as Record<string,string>)[code] ?? code; }
}
