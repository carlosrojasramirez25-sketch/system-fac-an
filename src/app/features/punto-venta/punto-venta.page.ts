import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { TipoDocumentoApi, type TipoDocumento } from '../../core/catalogos/tipo-documento.api';

interface Product { id: number; name: string; price: number; category: string; stock: number; }
interface CartItem { product: Product; qty: number; price: number; }

@Component({
  selector: 'app-punto-venta-page',
  imports: [FormsModule, DecimalPipe],
  template: `
    <div class="grid gap-3 xl:h-[calc(100dvh-2.5rem)] xl:grid-cols-[minmax(0,1fr)_auto] xl:grid-rows-[auto_minmax(0,1fr)] xl:overflow-hidden">
      <section class="flex flex-col gap-3 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-sm xl:col-start-1 xl:row-start-1">
        <div class="grid gap-3 pt-1 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_170px_150px]">
          <div class="sm:col-span-2 xl:col-span-1">
            <div class="relative">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">{{ isFactura() ? 'RUC (11 dígitos)' : 'DNI (8 dígitos)' }}</span>
              <input [ngModel]="docInput()" (ngModelChange)="onDocNumberChange($event)" (focus)="docFocused.set(true)" (blur)="hideDocOptions()" (keydown)="onDocKeydown($event)" [attr.placeholder]="isFactura() ? 'Ingresar RUC (11 dígitos)...' : 'Ingresar DNI (8 dígitos)...'" autocomplete="off" inputmode="numeric" [attr.maxlength]="docMaxLen()"
                class="peer h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
              @if (docFocused() && docMatches().length > 0) {
                <div class="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_10px_30px_-10px_rgba(15,23,42,0.25)]">
                  @for (c of docMatches(); track c.doc; let i = $index) {
                    <button type="button" (mousedown)="selectClient(c)" (mouseenter)="docActiveIndex.set(i)" class="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-blue-50/70" [class.bg-blue-50]="docActiveIndex() === i">
                      <span class="font-medium text-slate-900">{{ c.doc }}</span>
                      <span class="truncate text-xs text-slate-500">{{ c.name }}</span>
                    </button>
                  }
                </div>
              }
            </div>
            @if (docNumber() && !docValid()) {
              <span class="mt-1.5 block px-1 text-[11px] text-amber-600">Debe tener {{ docMaxLen() }} dígitos.</span>
            }
          </div>
          <label class="relative block self-end">
            <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">Comprobante</span>
            <select [ngModel]="docType()" (ngModelChange)="docType.set($event); onDocTypeChange()" class="peer h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
              @for (td of docTypes(); track td.codigo) {
                <option [value]="td.codigo">{{ td.descripcion }}</option>
              }
            </select>
          </label>
          <div class="relative self-end">
            <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Serie</span>
            <div class="flex h-11 w-full items-center rounded-xl border border-slate-200/80 bg-slate-50/50 px-3.5 text-sm font-semibold tracking-wide text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">{{ series() }}</div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-4 rounded-xl border border-slate-100 bg-white px-3 pb-3 pt-4">
          <div class="inline-flex h-11 items-center self-end rounded-xl border border-slate-200/80 bg-slate-50/60 p-1 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <button type="button" (click)="paymentType.set('contado')" class="inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold transition" [class.bg-blue-600]="paymentType() === 'contado'" [class.text-white]="paymentType() === 'contado'" [class.shadow-sm]="paymentType() === 'contado'" [class.text-slate-600]="paymentType() !== 'contado'" [class.hover:text-slate-900]="paymentType() !== 'contado'">Contado</button>
            <button type="button" (click)="paymentType.set('credito')" class="inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold transition" [class.bg-blue-600]="paymentType() === 'credito'" [class.text-white]="paymentType() === 'credito'" [class.shadow-sm]="paymentType() === 'credito'" [class.text-slate-600]="paymentType() !== 'credito'" [class.hover:text-slate-900]="paymentType() !== 'credito'">Crédito</button>
          </div>
          <label class="relative">
            <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">Fecha de emisión</span>
            <input type="date" [ngModel]="issueDate()" (ngModelChange)="issueDate.set($event)"
              class="peer h-11 min-w-[170px] rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
          </label>
        </div>
      </section>

        <section class="rounded-2xl border border-blue-100/80 bg-blue-50/40 p-3 shadow-sm sm:p-4 xl:col-start-1 xl:row-start-2 xl:min-h-0 xl:overflow-y-auto">
          <div class="flex flex-col gap-3 pt-1 sm:flex-row">
            <label class="relative flex-1">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">Buscar producto</span>
              <svg class="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
              <input [ngModel]="query()" (ngModelChange)="query.set($event)" type="text" placeholder="Nombre o código..."
                class="peer h-11 w-full rounded-xl border border-slate-200/80 bg-white pl-10 pr-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>
            <label class="relative sm:w-[240px]">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">Categoría</span>
              <select [ngModel]="category()" (ngModelChange)="category.set($event)" class="peer h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                <option value="Todos">Todas las categorías</option>
                @for (c of categories; track c) { <option [value]="c">{{ c }}</option> }
              </select>
            </label>
          </div>

          <div class="mt-3 grid gap-2.5 [grid-template-columns:repeat(auto-fill,minmax(180px,1fr))]">
            @for (p of filtered(); track p.id) {
              <button type="button" (click)="add(p)" class="group flex cursor-pointer flex-col rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
                <div class="flex items-start justify-between gap-2">
                  <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-700">
                    {{ p.name.slice(0,2).toUpperCase() }}
                  </div>
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">{{ p.stock }} und</span>
                </div>
                <p class="m-0 mt-3 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5 text-slate-900">{{ p.name }}</p>
                <p class="m-0 mt-0.5 text-[11px] text-slate-500">{{ p.category }}</p>
                <div class="mt-3 flex items-center justify-between">
                  <span class="text-[15px] font-extrabold text-slate-900">S/ {{ p.price | number:'1.2-2' }}</span>
                  <span class="grid h-7 w-7 place-items-center rounded-md bg-blue-600 text-white shadow-sm transition group-hover:bg-blue-700">
                    <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
                  </span>
                </div>
              </button>
            } @empty {
              <div class="col-span-full rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center text-sm text-slate-500">No se encontraron productos.</div>
            }
          </div>
        </section>

        <aside class="relative flex w-full flex-col rounded-2xl border border-slate-200/70 bg-white shadow-sm xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:h-full xl:min-h-0 xl:overflow-hidden xl:w-[var(--ticket-w)]" [style.--ticket-w.px]="ticketWidth()">
          <div class="absolute inset-y-0 left-0 z-10 hidden w-2 cursor-col-resize xl:block" (mousedown)="startTicketResize($event)" title="Arrastra para cambiar ancho">
            <div class="absolute inset-y-6 left-0 w-px bg-slate-200/80"></div>
          </div>
          <div class="border-b border-slate-100 px-4 py-3">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h2 class="m-0 text-[15px] font-bold text-slate-900">Venta actual</h2>
                <p class="m-0 mt-0.5 text-xs text-slate-500">{{ count() }} artículo(s)</p>
              </div>
              @if (cart().length) {
                <button type="button" (click)="clear()" class="mr-14 text-xs font-semibold text-red-500 hover:text-red-600">Vaciar</button>
              }
            </div>
          </div>

          <div class="overflow-auto px-4 py-3 xl:min-h-0 xl:flex-1 [scrollbar-gutter:stable]">
            @if (!cart().length) {
              <div class="flex h-full min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-5 text-center">
                <div class="grid h-12 w-12 place-items-center rounded-xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
                  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"/></svg>
                </div>
                <p class="m-0 mt-3 text-sm font-semibold text-slate-700">Carrito vacío</p>
                <p class="m-0 mt-1 text-xs text-slate-500">Selecciona productos para iniciar una venta.</p>
              </div>
            } @else {
              <div class="w-max min-w-full space-y-2.5 pr-1">
                @for (item of cart(); track item.product.id) {
                  <div class="w-full rounded-2xl border border-sky-100 bg-sky-50/70 p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-sky-200 hover:bg-sky-50">
                    <div class="flex items-start justify-between gap-2">
                      <p class="m-0 min-w-[180px] max-w-[260px] pr-2 text-[13px] font-semibold leading-5 text-slate-800">{{ item.product.name }}</p>
                        <button type="button" (click)="remove(item.product.id)" class="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-500" aria-label="Quitar">
                          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
                        </button>
                      </div>
                      <div class="mt-2 pb-0.5">
                        <div class="flex items-end gap-3 pt-1.5 pr-1">
                          <label class="relative block w-[118px] shrink-0">
                            <span class="pointer-events-none absolute left-2.5 top-0 z-[1] -translate-y-1/2 bg-white px-1 text-[10px] font-semibold uppercase tracking-[0.06em] leading-none text-slate-500">Precio</span>
                            <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">S/</span>
                            <input type="number" min="0" step="1" [ngModel]="item.price" (ngModelChange)="setPrice(item.product.id, $event)"
                              class="h-9 w-full rounded-xl border border-slate-200/80 bg-white pl-8 pr-2.5 text-[13px] font-medium text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
                          </label>
                          <div class="relative shrink-0">
                            <span class="pointer-events-none absolute left-1/2 top-0 z-[1] -translate-x-1/2 -translate-y-1/2 bg-white px-1 text-[10px] font-semibold uppercase tracking-[0.06em] leading-none text-slate-500">Cant.</span>
                            <div class="inline-flex h-9 items-center rounded-xl border border-slate-200/80 bg-white p-0.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                              <button type="button" (click)="dec(item.product.id)" class="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900" aria-label="Disminuir">
                                <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" d="M5 12h14"/></svg>
                              </button>
                              <span class="min-w-7 px-1 text-center text-[13px] font-semibold text-slate-800">{{ item.qty }}</span>
                              <button type="button" (click)="inc(item.product.id)" class="grid h-8 w-8 place-items-center rounded-lg text-blue-600 transition hover:bg-blue-50 hover:text-blue-700" aria-label="Aumentar">
                                <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" d="M12 5v14m7-7H5"/></svg>
                              </button>
                            </div>
                          </div>
                          <div class="shrink-0 pb-0.5 pl-1 text-right">
                            <p class="m-0 text-[10px] font-medium uppercase tracking-[0.04em] text-slate-400">Importe</p>
                            <p class="m-0 mt-0.5 whitespace-nowrap text-sm font-bold text-slate-900">S/ {{ item.price * item.qty | number:'1.2-2' }}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                }
              </div>
            }
          </div>

          <div class="border-t border-slate-100 px-4 py-3">
            <div class="space-y-1.5 text-sm">
              <div class="flex justify-between text-slate-500"><span>Subtotal</span><span>S/ {{ subtotal() | number:'1.2-2' }}</span></div>
              <div class="flex justify-between text-slate-500"><span>IGV (18%)</span><span>S/ {{ igv() | number:'1.2-2' }}</span></div>
              <div class="mt-1 flex items-center justify-between border-t border-slate-200 pt-3"><span class="text-base font-bold text-slate-800">Total</span><span class="text-2xl font-extrabold tracking-[-0.02em] text-slate-900">S/ {{ total() | number:'1.2-2' }}</span></div>
            </div>
            <button type="button" [disabled]="!cart().length || !docValid()" class="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,.8)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
              Cobrar venta
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"/></svg>
            </button>
          </div>
        </aside>
    </div>
  `,
})
export class PuntoVentaPage {
  private readonly tipoDocumentoApi = inject(TipoDocumentoApi);

  readonly query = signal('');
  readonly category = signal('Todos');
  readonly cart = signal<CartItem[]>([]);
  readonly ticketWidth = signal(420);
  private resizingTicket = false;
  private resizeStartX = 0;
  private resizeStartWidth = 420;
  readonly docTypes = signal<TipoDocumento[]>([
    { codigo: '03', descripcion: 'BOLETA', sigla: 'B', codigo_sunat: '03', activo: true },
    { codigo: '01', descripcion: 'FACTURA', sigla: 'F', codigo_sunat: '01', activo: true },
  ]);
  readonly docType = signal('03');
  readonly docNumber = signal('');
  readonly customerName = signal('');
  readonly docInput = signal('');
  readonly docActiveIndex = signal(-1);
  readonly paymentType = signal<'contado' | 'credito'>('contado');
  readonly isFactura = computed(() => {
    const sel = this.docTypes().find((t) => t.codigo === this.docType());
    const text = `${sel?.codigo ?? ''} ${sel?.codigo_sunat ?? ''} ${sel?.sigla ?? ''} ${sel?.descripcion ?? ''} ${this.docType()}`.toUpperCase();
    return text.includes('01') || text.includes('FACTURA') || text.includes('RUC') || sel?.sigla?.toUpperCase() === 'F';
  });
  readonly docMaxLen = computed(() => (this.isFactura() ? 11 : 8));
  readonly docValid = computed(() => this.docNumber().length === this.docMaxLen());
  readonly series = computed(() => (this.isFactura() ? 'F001' : 'B001'));
  readonly issueDate = signal((() => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  })());
  readonly docFocused = signal(false);
  readonly clients = [
    { doc: '12345678', name: 'Juan Pérez García', type: 'boleta' as const },
    { doc: '87654321', name: 'María López Ramos', type: 'boleta' as const },
    { doc: '45678912', name: 'Carlos Mendoza Díaz', type: 'boleta' as const },
    { doc: '20123456789', name: 'Comercial Andina S.A.C.', type: 'factura' as const },
    { doc: '20601234567', name: 'Servicios del Norte E.I.R.L.', type: 'factura' as const },
    { doc: '20519876543', name: 'Inversiones Pacífico S.R.L.', type: 'factura' as const },
  ];
  readonly docMatches = computed(() => {
    const raw = this.docInput().trim().toLowerCase();
    const q = raw.replace(/\D/g, '');
    const type = this.isFactura() ? 'factura' : 'boleta';
    if (!raw) return [];
    return this.clients.filter((c) => {
      if (c.type !== type) return false;
      const docMatch = q ? c.doc.startsWith(q) : false;
      const nameMatch = !q ? c.name.toLowerCase().includes(raw) : false;
      return docMatch || nameMatch;
    }).slice(0, 5);
  });

  constructor() {
    this.tipoDocumentoApi.list().subscribe({
      next: (rows) => {
        const allowed = new Set(['01', '03']);
        const filtered = rows.filter((r) => r.activo && (allowed.has(r.codigo) || allowed.has(r.codigo_sunat ?? '')));
        const list = filtered.length ? filtered : rows.filter((r) => r.activo);
        if (list.length) {
          this.docTypes.set(list);
          if (!list.some((r) => r.codigo === this.docType())) this.docType.set(list[0].codigo);
        }
      },
    });
  }

  startTicketResize(event: MouseEvent): void {
    event.preventDefault();
    this.resizingTicket = true;
    this.resizeStartX = event.clientX;
    this.resizeStartWidth = this.ticketWidth();
    const onMove = (e: MouseEvent) => {
      if (!this.resizingTicket) return;
      const next = this.resizeStartWidth + (this.resizeStartX - e.clientX);
      this.ticketWidth.set(Math.min(760, Math.max(280, next)));
    };
    const onUp = () => {
      this.resizingTicket = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  onDocTypeChange(): void {
    this.docNumber.set('');
    this.customerName.set('');
    this.docInput.set('');
  }

  onDocNumberChange(value: string): void {
    const digits = value.replace(/\D/g, '');
    const max = this.isFactura() ? 11 : 8;
    const next = digits.slice(0, max);
    this.docInput.set(next);
    this.docActiveIndex.set(0);
    this.docNumber.set(next);
    const type = this.isFactura() ? 'factura' : 'boleta';
    const exact = this.clients.find((c) => c.type === type && c.doc === next);
    this.customerName.set(exact ? exact.name : '');
  }

  onDocKeydown(event: KeyboardEvent): void {
    const options = this.docMatches();
    if (!options.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.docFocused.set(true);
      this.docActiveIndex.update((i) => (i + 1) % options.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.docFocused.set(true);
      this.docActiveIndex.update((i) => (i <= 0 ? options.length - 1 : i - 1));
      return;
    }
    if (event.key === 'Enter') {
      const idx = this.docActiveIndex();
      if (idx >= 0 && idx < options.length) {
        event.preventDefault();
        this.selectClient(options[idx]);
      }
      return;
    }
    if (event.key === 'Escape') {
      this.docFocused.set(false);
      this.docActiveIndex.set(-1);
    }
  }

  selectClient(c: { doc: string; name: string }): void {
    this.docNumber.set(c.doc);
    this.customerName.set(c.name);
    this.docInput.set(`${c.doc} - ${c.name}`);
    this.docFocused.set(false);
    this.docActiveIndex.set(-1);
  }

  hideDocOptions(): void {
    setTimeout(() => this.docFocused.set(false), 120);
  }

  readonly products: Product[] = [
    { id: 1, name: 'Coca Cola 500ml', price: 3.5, category: 'Bebidas', stock: 48 },
    { id: 2, name: 'Agua San Luis 625ml', price: 2, category: 'Bebidas', stock: 60 },
    { id: 3, name: 'Galleta Oreo', price: 2.5, category: 'Snacks', stock: 35 },
    { id: 4, name: 'Papas Lays Clásicas', price: 5, category: 'Snacks', stock: 22 },
    { id: 5, name: 'Arroz Costeño 1kg', price: 6.8, category: 'Abarrotes', stock: 40 },
    { id: 6, name: 'Aceite Primor 1L', price: 12.5, category: 'Abarrotes', stock: 18 },
    { id: 7, name: 'Detergente Ariel 500g', price: 9.9, category: 'Limpieza', stock: 25 },
    { id: 8, name: 'Lejía Clorox 1L', price: 4.2, category: 'Limpieza', stock: 30 },
    { id: 9, name: 'Yogurt Gloria 1L', price: 7.5, category: 'Lácteos', stock: 15 },
  ];
  readonly categories = ['Bebidas', 'Snacks', 'Abarrotes', 'Limpieza', 'Lácteos'];

  readonly filtered = computed(() => {
    const q = this.query().toLowerCase().trim();
    const c = this.category();
    return this.products.filter((p) => (c === 'Todos' || p.category === c) && (!q || p.name.toLowerCase().includes(q)));
  });
  readonly subtotal = computed(() => this.cart().reduce((s, i) => s + i.price * i.qty, 0));
  readonly igv = computed(() => +(this.subtotal() * 0.18).toFixed(2));
  readonly total = computed(() => +(this.subtotal() + this.igv()).toFixed(2));
  readonly count = computed(() => this.cart().reduce((s, i) => s + i.qty, 0));

  add(product: Product): void {
    const items = this.cart();
    const found = items.find((i) => i.product.id === product.id);
    this.cart.set(found ? items.map((i) => i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i) : [...items, { product, qty: 1, price: product.price }]);
  }
  inc(id: number): void { this.cart.update((items) => items.map((i) => i.product.id === id ? { ...i, qty: i.qty + 1 } : i)); }
  dec(id: number): void { this.cart.update((items) => items.map((i) => i.product.id === id ? { ...i, qty: i.qty - 1 } : i).filter((i) => i.qty > 0)); }
  remove(id: number): void { this.cart.update((items) => items.filter((i) => i.product.id !== id)); }
  clear(): void { this.cart.set([]); }
  setPrice(id: number, value: number | string): void {
    const price = Math.max(0, Number(value) || 0);
    this.cart.update((items) => items.map((i) => i.product.id === id ? { ...i, price } : i));
  }
}

