import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { VentaApi, type VentaListItem, type VentaDetail, type VentaEstado } from '../../core/ventas/venta.api';
import { TipoDocumentoApi } from '../../core/catalogos/tipo-documento.api';

@Component({
  selector: 'app-ventas-page',
  imports: [FormsModule, DatePipe, DecimalPipe],
  template: `
    <div class="space-y-4">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Ventas</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ total() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Registros encontrados</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Total listado</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">S/ {{ sumTotal() | number:'1.2-2' }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Suma del filtro</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">IGV</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">S/ {{ sumIgv() | number:'1.2-2' }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Suma del filtro</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Saldo</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-amber-700">S/ {{ sumSaldo() | number:'1.2-2' }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Pendiente de cobro</p>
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
          <div class="flex flex-1 flex-col gap-3 md:flex-row md:items-center md:flex-wrap">
            <select [ngModel]="tipoFilter()" (ngModelChange)="onTipoChange($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-700 outline-none transition hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 md:w-48">
              <option value="">Tipo: Todos</option>
              <option value="01">Factura</option>
              <option value="03">Boleta</option>
              <option value="07">Nota de crédito</option>
              <option value="08">Nota de débito</option>
              <option value="NV">Nota de venta</option>
            </select>
            <input [ngModel]="serieFilter()" (ngModelChange)="onSerieChange($event)" type="text" placeholder="Serie (F001/B001)"
              class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 md:w-36" />
            <input [ngModel]="correlativoFilter()" (ngModelChange)="onCorrelativoChange($event)" type="text" inputmode="numeric" placeholder="Correlativo"
              class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 md:w-32" />
            <div class="relative w-full md:max-w-xs">
              <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
              <input [ngModel]="search()" (ngModelChange)="onSearchChange($event)" type="text" placeholder="Buscar cliente / serie / nro..."
                class="h-9 w-full rounded border border-slate-300 bg-white pl-9 pr-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
            </div>
            <button type="button" (click)="clearFilters()" class="inline-flex h-9 items-center justify-center rounded px-3 text-[13px] font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900">Limpiar</button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr class="border-b border-slate-300 bg-[#f8f9fa]">
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Comprobante</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Cliente</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Fecha</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700 text-right">Total</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">SUNAT</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Estado</th>
                <th class="px-4 py-2.5 text-[13px] font-semibold text-slate-700 text-right">AcciÃ³n</th>
              </tr>
            </thead>
            <tbody>
              @for (v of ventas(); track v.id) {
                <tr class="border-b border-slate-200 bg-white transition-colors duration-100 hover:bg-[#eef5ff]">
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-semibold text-slate-900">{{ v.serie }}-{{ padCorr(v.correlativo) }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ tipoLabel(v.tipo_documento_codigo) }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-medium text-slate-900">{{ v.cliente_nombre || v.cliente?.razon_social || 'â€”' }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ v.cliente_nro_doc || v.cliente?.nro_doc || 'Sin documento' }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-700">{{ v.fecha_emision | date:'dd/MM/yyyy' }}</td>
                  <td class="border-r border-slate-100 px-4 py-3 text-right text-[13px] font-semibold text-slate-900">{{ v.moneda || 'PEN' }} {{ toNum(v.total) | number:'1.2-2' }}</td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <span class="inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium" [class]="sunatBadge(v.sunat_estado)">{{ sunatLabel(v.sunat_estado) }}</span>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <span class="inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium" [class]="estadoBadge(v.estado)">{{ estadoLabel(v.estado) }}</span>
                  </td>
                  <td class="px-4 py-3 text-right">
                    <button type="button" (click)="verDetalle(v)" class="text-[13px] font-medium text-[#714B67] hover:underline">Ver</button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="px-5 py-14">
                    <div class="mx-auto flex max-w-sm flex-col items-center text-center">
                      <div class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"/></svg>
                      </div>
                      <p class="m-0 mt-4 text-[13px] font-medium text-slate-800">{{ loading() ? 'Cargando ventas...' : 'No se encontraron ventas' }}</p>
                      <p class="m-0 mt-1 text-[13px] text-slate-500">{{ loading() ? 'Espere un momento.' : (loadError() || 'AÃºn no hay registros.') }}</p>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="flex flex-col gap-2 border-t border-slate-300 bg-[#f8f9fa] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p class="m-0 text-[13px] text-slate-600">{{ ventas().length }} / {{ total() }}</p>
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

      @if (selected()) {
        <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/45 p-4 sm:p-6" (click)="closeDetalle()">
          <div class="w-full max-w-3xl rounded-2xl bg-white shadow-xl ring-1 ring-slate-200" (click)="$event.stopPropagation()">
            <div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 class="m-0 text-base font-semibold text-slate-900">Venta {{ selected()?.serie }}-{{ selected()?.correlativo ?? 'â€”' }}</h2>
                <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ tipoLabel(selected()?.tipo_documento_codigo || '') }} Â· {{ selected()?.fecha_emision | date:'dd/MM/yyyy' }}</p>
              </div>
              <button type="button" (click)="closeDetalle()" class="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800">âœ•</button>
            </div>
            <div class="space-y-4 px-5 py-4">
              <div class="grid gap-3 sm:grid-cols-3 text-[13px]">
                <div><p class="m-0 text-slate-500">Cliente</p><p class="m-0 font-medium text-slate-900">{{ selected()?.cliente_nombre || selected()?.cliente?.razon_social || 'â€”' }}</p></div>
                <div><p class="m-0 text-slate-500">Documento</p><p class="m-0 font-medium text-slate-900">{{ selected()?.cliente_nro_doc || selected()?.cliente?.nro_doc || 'â€”' }}</p></div>
                <div><p class="m-0 text-slate-500">Total</p><p class="m-0 font-semibold text-slate-900">{{ selected()?.moneda || 'PEN' }} {{ toNum(selected()?.total) | number:'1.2-2' }}</p></div>
              </div>
              <div class="overflow-x-auto rounded border border-slate-200">
                <table class="w-full min-w-[520px] text-left">
                  <thead><tr class="bg-slate-50 text-[12px] text-slate-600">
                    <th class="px-3 py-2 font-semibold">#</th>
                    <th class="px-3 py-2 font-semibold">DescripciÃ³n</th>
                    <th class="px-3 py-2 font-semibold text-right">Cant.</th>
                    <th class="px-3 py-2 font-semibold">Und.</th>
                    <th class="px-3 py-2 font-semibold text-right">P. Unit.</th>
                    <th class="px-3 py-2 font-semibold text-right">Importe</th>
                  </tr></thead>
                  <tbody>
                    @for (d of selected()?.detalles ?? []; track d.nro_item) {
                      <tr class="border-t border-slate-100 text-[12px] text-slate-800">
                        <td class="px-3 py-2 text-slate-500">{{ d.nro_item }}</td>
                        <td class="px-3 py-2">{{ d.descripcion }}</td>
                        <td class="px-3 py-2 text-right">{{ toNum(d.cantidad) | number:'1.2-4' }}</td>
                        <td class="px-3 py-2">{{ d.unidad_codigo || 'NIU' }}</td>
                        <td class="px-3 py-2 text-right">{{ toNum(d.precio_unitario) | number:'1.2-4' }}</td>
                        <td class="px-3 py-2 text-right font-medium">{{ toNum(d.total) | number:'1.2-2' }}</td>
                      </tr>
                    } @empty {
                      <tr><td colspan="6" class="px-3 py-6 text-center text-[12px] text-slate-500">{{ detailLoading() ? 'Cargando detalle...' : 'Sin detalle.' }}</td></tr>
                    }
                  </tbody>
                </table>
              </div>
              @if (detailError()) { <p class="m-0 rounded bg-red-50 px-3 py-2 text-[12px] text-red-700">{{ detailError() }}</p> }
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class VentasPage {
  private readonly api = inject(VentaApi);
  private readonly tipoDocumentoApi = inject(TipoDocumentoApi);
  private readonly proformaCodes = signal<Set<string>>(new Set());
  private readonly nvCodes = signal<Set<string>>(new Set());
  private readonly codeByKind = { '01': [] as string[], '03': [] as string[], '07': [] as string[], '08': [] as string[], NV: [] as string[] };

  readonly estadoTabs: { label: string; value: 'TODOS' | VentaEstado }[] = [
    { label: 'Todas', value: 'TODOS' },
    { label: 'Emitidas', value: 'EMITIDO' },
    { label: 'Borradores', value: 'BORRADOR' },
    { label: 'Anuladas', value: 'ANULADO' },
  ];

  readonly ventas = signal<VentaListItem[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly total = signal(0);
  readonly page = signal(1);
  readonly lastPage = signal(1);
  readonly limit = 15;
  readonly search = signal('');
  readonly serieFilter = signal('');
  readonly correlativoFilter = signal('');
  readonly tipoFilter = signal<'' | '01' | '03' | '07' | '08' | 'NV'>('');
  readonly estadoFilter = signal<'TODOS' | VentaEstado>('TODOS');
  readonly sumTotal = signal(0);
  readonly sumIgv = signal(0);
  readonly sumSaldo = signal(0);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly selected = signal<VentaDetail | null>(null);
  readonly detailLoading = signal(false);
  readonly detailError = signal('');

  constructor() { this.loadTipos(); }

  private loadTipos(): void {
    this.tipoDocumentoApi.list().subscribe({
      next: (rows) => {
        const proforma = new Set<string>();
        const nv = new Set<string>();
        this.codeByKind['01'] = []; this.codeByKind['03'] = []; this.codeByKind['07'] = []; this.codeByKind['08'] = []; this.codeByKind.NV = [];
        for (const r of rows ?? []) {
          const code = this.norm(r.codigo);
          const desc = this.norm(r.descripcion);
          const sigla = this.norm(r.sigla);
          const isFactura = code === '01' || sigla === 'F' || desc.includes('FACTURA');
          const isBoleta = code === '03' || sigla === 'B' || desc.includes('BOLETA');
          const isNC = code === '07' || (desc.includes('NOTA') && desc.includes('CREDITO'));
          const isND = code === '08' || (desc.includes('NOTA') && desc.includes('DEBITO'));
          if (isFactura) { this.codeByKind['01'].push(code); continue; }
          if (isBoleta) { this.codeByKind['03'].push(code); continue; }
          if (isNC) { this.codeByKind['07'].push(code); continue; }
          if (isND) { this.codeByKind['08'].push(code); continue; }
          const isNV = (desc.includes('NOTA') && desc.includes('VENTA')) || sigla === 'NV' || code === 'NV' || code === 'NOTA_VENTA' || code === 'NOTA VENTA';
          const isProforma = desc.includes('PROFORMA') || desc.includes('COTIZ') || sigla === 'PF' || sigla === 'COT' || code === 'PF' || code.startsWith('PROF') || code.startsWith('COT');
          if (isNV) { nv.add(code); this.codeByKind.NV.push(code); continue; }
          if (isProforma) { proforma.add(code); continue; }
          // desconocido no-SUNAT: por defecto proforma (no venta)
          proforma.add(code);
        }
        this.proformaCodes.set(proforma);
        this.nvCodes.set(nv);
        this.load();
      },
      error: () => this.load(),
    });
  }

  private norm(v: unknown): string {
    return String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  }

  private isFactura(v: VentaListItem): boolean {
    const code = this.norm(v.tipo_documento_codigo); const desc = this.norm(v.tipo_documento?.descripcion); const sigla = this.norm(v.tipo_documento?.sigla);
    return code === '01' || sigla === 'F' || (desc.includes('FACTURA') && !desc.includes('NOTA'));
  }
  private isBoleta(v: VentaListItem): boolean {
    const code = this.norm(v.tipo_documento_codigo); const desc = this.norm(v.tipo_documento?.descripcion); const sigla = this.norm(v.tipo_documento?.sigla);
    return code === '03' || sigla === 'B' || (desc.includes('BOLETA') && !desc.includes('NOTA'));
  }
  private isNC(v: VentaListItem): boolean {
    const code = this.norm(v.tipo_documento_codigo); const desc = this.norm(v.tipo_documento?.descripcion);
    return code === '07' || (desc.includes('NOTA') && desc.includes('CREDITO'));
  }
  private isND(v: VentaListItem): boolean {
    const code = this.norm(v.tipo_documento_codigo); const desc = this.norm(v.tipo_documento?.descripcion);
    return code === '08' || (desc.includes('NOTA') && desc.includes('DEBITO'));
  }
  private isProforma(v: VentaListItem): boolean {
    const code = this.norm(v.tipo_documento_codigo);
    if (this.proformaCodes().has(code)) return true;
    if (this.nvCodes().has(code)) return false;
    const sigla = this.norm(v.tipo_documento?.sigla);
    const desc = this.norm(v.tipo_documento?.descripcion);
    const serie = this.norm(v.serie);
    if (this.isFactura(v) || this.isBoleta(v) || this.isNC(v) || this.isND(v)) return false;
    const looksProforma = code === 'PROFORMA' || code === 'PF' || code === 'PROF' || code.startsWith('PROF') || code.startsWith('COT')
      || sigla === 'PF' || sigla === 'PROF' || sigla === 'COT'
      || desc.includes('PROFORMA') || desc.includes('COTIZ') || desc.includes('PRESUP')
      || serie.startsWith('PF') || serie.startsWith('COT') || serie.startsWith('PROF');
    if (looksProforma) return true;
    const looksNV = code === 'NV' || code === 'NOTA_VENTA' || code === 'NOTA VENTA' || sigla === 'NV' || (desc.includes('NOTA') && desc.includes('VENTA')) || serie.startsWith('NV');
    if (looksNV) return false;
    // desconocido: no forzar a proforma (evita ocultar ventas)
    return false;
  }
  private isNotaVenta(v: VentaListItem): boolean {
    if (this.isFactura(v) || this.isBoleta(v) || this.isNC(v) || this.isND(v) || this.isProforma(v)) return false;
    return true;
  }

  private isAllowedVentaTipo(v: VentaListItem): boolean {
    return !this.isProforma(v);
  }

  private matchesTipoFilter(v: VentaListItem): boolean {
    const tf = this.tipoFilter();
    if (!tf) return true;
    if (tf === '01') return this.isFactura(v);
    if (tf === '03') return this.isBoleta(v);
    if (tf === '07') return this.isNC(v);
    if (tf === '08') return this.isND(v);
    if (tf === 'NV') return this.isNotaVenta(v);
    return this.norm(v.tipo_documento_codigo) === this.norm(tf);
  }

  load(): void {
    this.loading.set(true); this.loadError.set('');
    const tipo = this.tipoFilter();
    const q = this.search().trim();
    const serie = this.serieFilter().trim();
    const corrRaw = this.correlativoFilter().trim();
    const corr = (corrRaw && /^\d+$/.test(corrRaw)) ? Number(corrRaw) : undefined;

    const known = tipo ? (this.codeByKind[tipo] ?? []) : [];
    const codes = (tipo ? (known.length ? known : ['']) : ['']).filter((c, i, a) => a.indexOf(c) === i);

    let pending = codes.length;
    const all: VentaListItem[] = [];
    let baseTotal = 0; let baseLast = 1; let sumTotal = 0; let sumIgv = 0; let sumSaldo = 0; let hadError = '';
    const finish = () => {
      pending -= 1;
      if (pending > 0) return;
      const uniq = new Map<string, VentaListItem>();
      for (const v of all) {
        if (!this.isAllowedVentaTipo(v)) continue;
        if (!this.matchesTipoFilter(v)) continue;
        uniq.set(String(v.id), v);
      }
      const data = Array.from(uniq.values()).sort((a, b) => String(b.fecha_emision || '').localeCompare(String(a.fecha_emision || '')));
      const filteredByTipo = !!tipo;
      this.ventas.set(data);
      this.total.set(filteredByTipo ? data.length : baseTotal);
      this.lastPage.set(filteredByTipo ? 1 : baseLast);
      this.sumTotal.set(filteredByTipo ? data.reduce((a, v) => a + this.toNum(v.total), 0) : sumTotal);
      this.sumIgv.set(filteredByTipo ? 0 : sumIgv);
      this.sumSaldo.set(filteredByTipo ? data.reduce((a, v) => a + this.toNum(v.saldo), 0) : sumSaldo);
      this.loading.set(false);
      if (!data.length && hadError) this.loadError.set(hadError);
    };

    for (const code of codes) {
      const filter: any = { page: (tipo ? 1 : this.page()), limit: (tipo ? 200 : this.limit) };
      if (q) filter.search = q;
      if (serie) filter.serie = serie;
      if (corr) filter.correlativo = corr;
      if (code) filter.tipo_documento_codigo = code;
      if (this.estadoFilter() !== 'TODOS') filter.estado = this.estadoFilter();
      this.api.list(filter).subscribe({
        next: (res) => {
          all.push(...(res.data ?? []));
          if (!code && !tipo) {
            baseTotal = res.meta?.total ?? (res.data?.length ?? 0);
            baseLast = res.meta?.lastPage ?? 1;
            sumTotal = this.toNum(res.summary?.total);
            sumIgv = this.toNum(res.summary?.igv);
            sumSaldo = this.toNum(res.summary?.saldo);
          }
          finish();
        },
        error: (err) => { hadError = err?.error?.message || err?.error?.error || 'No se pudo cargar ventas.'; finish(); },
      });
    }
  }

  setEstadoFilter(v: 'TODOS' | VentaEstado): void { this.estadoFilter.set(v); this.page.set(1); this.load(); }
  onSearchChange(v: string): void { this.search.set(v); this.debounceLoad(); }
  onSerieChange(v: string): void { this.serieFilter.set(v); this.debounceLoad(); }
  onCorrelativoChange(v: string): void { this.correlativoFilter.set(v.replace(/\D/g, '')); this.debounceLoad(); }
  onTipoChange(v: '' | '01' | '03' | '07' | '08' | 'NV'): void { this.tipoFilter.set(v); this.page.set(1); this.load(); }
  private debounceLoad(): void { if (this.searchTimer) clearTimeout(this.searchTimer); this.searchTimer = setTimeout(() => { this.page.set(1); this.load(); }, 300); }
  clearFilters(): void { this.search.set(''); this.serieFilter.set(''); this.correlativoFilter.set(''); this.tipoFilter.set(''); this.estadoFilter.set('TODOS'); this.page.set(1); this.load(); }

  padCorr(v: number | string | null | undefined): string {
    if (v == null || v === '') return '-';
    const n = Number(v);
    return Number.isFinite(n) ? String(n).padStart(8, '0') : String(v);
  }
  prevPage(): void { if (this.page() > 1) { this.page.update((p) => p - 1); this.load(); } }
  nextPage(): void { if (this.page() < this.lastPage()) { this.page.update((p) => p + 1); this.load(); } }

  verDetalle(v: VentaListItem): void {
    this.selected.set(v as VentaDetail); this.detailError.set(''); this.detailLoading.set(true);
    this.api.getOne(v.id).subscribe({
      next: (d) => { this.selected.set(d); this.detailLoading.set(false); },
      error: (err) => { this.detailLoading.set(false); this.detailError.set(err?.error?.message || err?.error?.error || 'No se pudo cargar el detalle.'); },
    });
  }
  closeDetalle(): void { this.selected.set(null); this.detailError.set(''); }

  toNum(v: unknown): number { const n = Number(v); return Number.isFinite(n) ? n : 0; }
  tipoLabel(code: string): string {
    const c = (code || '').toUpperCase();
    if (c === '01') return 'Factura';
    if (c === '03') return 'Boleta';
    if (c === '07') return 'Nota de crédito';
    if (c === '08') return 'Nota de débito';
    if (c === 'NV' || c.includes('NOTA DE VENTA')) return 'Nota de venta';
    return code || '—';
  }
  estadoLabel(v?: string): string { return ({ BORRADOR: 'Borrador', EMITIDO: 'Emitido', ANULADO: 'Anulado' } as Record<string,string>)[v ?? ''] ?? (v || 'â€”'); }
  estadoBadge(v?: string): string { return ({ BORRADOR: 'bg-slate-200 text-slate-700', EMITIDO: 'bg-emerald-100 text-emerald-800', ANULADO: 'bg-red-100 text-red-700' } as Record<string,string>)[v ?? ''] ?? 'bg-slate-100 text-slate-700'; }
  sunatLabel(v?: string): string { return ({ PENDIENTE_ENVIO: 'Pendiente', ENVIADO: 'Enviado', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado', ANULADO: 'Anulado', OBSERVADO: 'Observado', ERROR: 'Error' } as Record<string,string>)[v ?? ''] ?? (v || 'â€”'); }
  sunatBadge(v?: string): string { return ({ PENDIENTE_ENVIO: 'bg-amber-100 text-amber-800', ENVIADO: 'bg-blue-100 text-blue-800', ACEPTADO: 'bg-emerald-100 text-emerald-800', RECHAZADO: 'bg-red-100 text-red-700', ANULADO: 'bg-slate-200 text-slate-700', OBSERVADO: 'bg-orange-100 text-orange-800', ERROR: 'bg-red-100 text-red-700' } as Record<string,string>)[v ?? ''] ?? 'bg-slate-100 text-slate-700'; }
}

