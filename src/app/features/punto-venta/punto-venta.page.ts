import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe } from '@angular/common';

interface Product { id: number; name: string; price: number; category: string; stock: number; }
interface CartItem { product: Product; qty: number; }

@Component({
  selector: 'app-punto-venta-page',
  imports: [FormsModule, CurrencyPipe],
  template: `
    <div class="grid gap-3 xl:h-[calc(100dvh-2.5rem)] xl:grid-cols-[minmax(0,1.7fr)_minmax(340px,.9fr)] xl:grid-rows-[auto_minmax(0,1fr)] xl:overflow-hidden">
      <section class="flex flex-col gap-3 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-sm xl:col-start-1 xl:row-start-1">
        <div class="flex items-center justify-between gap-3">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-600">Punto de venta</p>
          <div class="flex shrink-0 items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-emerald-700 ring-1 ring-emerald-200/70">
            <span class="h-2 w-2 rounded-full bg-emerald-500"></span>
            <span class="text-xs font-medium">Caja abierta</span>
          </div>
        </div>

        <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-[150px_minmax(0,170px)_minmax(0,1fr)_150px]">
          <label class="grid gap-1">
            <span class="text-[11px] font-medium text-slate-500">Comprobante</span>
            <select [ngModel]="docType()" (ngModelChange)="docType.set($event); onDocTypeChange()" class="h-10 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10">
              <option value="boleta">Boleta</option>
              <option value="factura">Factura</option>
            </select>
          </label>
          <label class="grid gap-1">
            <span class="text-[11px] font-medium text-slate-500">{{ docType() === 'factura' ? 'RUC' : 'DNI' }}</span>
            <input [ngModel]="docNumber()" (ngModelChange)="onDocNumberChange($event)" [attr.maxlength]="docType() === 'factura' ? 11 : 8" [attr.placeholder]="docType() === 'factura' ? 'RUC (11 dígitos)' : 'DNI (8 dígitos)'" inputmode="numeric"
              class="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
          </label>
          <label class="grid gap-1 sm:col-span-2 xl:col-span-1">
            <span class="text-[11px] font-medium text-slate-500">{{ docType() === 'factura' ? 'Razón social' : 'Nombre del cliente' }}</span>
            <input [ngModel]="customerName()" (ngModelChange)="customerName.set($event)" [placeholder]="docType() === 'factura' ? 'Se mostrará al ingresar RUC' : 'Se mostrará al ingresar DNI'"
              class="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
          </label>
          <label class="grid gap-1">
            <span class="text-[11px] font-medium text-slate-500">Condición</span>
            <select [ngModel]="paymentType()" (ngModelChange)="paymentType.set($event)" class="h-10 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10">
              <option value="contado">Contado</option>
              <option value="credito">Crédito</option>
            </select>
          </label>
        </div>

        <div class="flex flex-wrap items-end gap-x-4 gap-y-2 rounded-xl bg-slate-50/70 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200/70">
          <span class="py-1.5">Serie: <b class="font-semibold text-slate-800">{{ series() }}</b></span>
          <span class="hidden h-7 w-px bg-slate-300 sm:block"></span>
          <label class="grid gap-1">
            <span class="text-[11px] font-medium text-slate-500">Fecha de emisión</span>
            <input type="datetime-local" [ngModel]="issueDate()" (ngModelChange)="issueDate.set($event)"
              class="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
          </label>
        </div>
      </section>

        <section class="rounded-2xl border border-slate-200/70 bg-white p-3 shadow-sm sm:p-4 xl:col-start-1 xl:row-start-2 xl:min-h-0 xl:overflow-y-auto">
          <div class="flex flex-col gap-2 sm:flex-row">
            <label class="relative flex-1">
              <svg class="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
              <input [ngModel]="query()" (ngModelChange)="query.set($event)" type="text" placeholder="Buscar producto o código..."
                class="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
            </label>
            <select [ngModel]="category()" (ngModelChange)="category.set($event)" class="h-11 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 sm:w-[220px]">
              <option value="Todos">Todas las categorías</option>
              @for (c of categories; track c) { <option [value]="c">{{ c }}</option> }
            </select>
          </div>

          <div class="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            @for (p of filtered(); track p.id) {
              <button type="button" (click)="add(p)" class="group flex flex-col rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
                <div class="flex items-start justify-between gap-2">
                  <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-700">
                    {{ p.name.slice(0,2).toUpperCase() }}
                  </div>
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">{{ p.stock }} und</span>
                </div>
                <p class="m-0 mt-3 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5 text-slate-900">{{ p.name }}</p>
                <p class="m-0 mt-0.5 text-[11px] text-slate-500">{{ p.category }}</p>
                <div class="mt-3 flex items-center justify-between">
                  <span class="text-[15px] font-extrabold text-slate-900">{{ p.price | currency:'PEN':'symbol':'1.2-2' }}</span>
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

        <aside class="flex flex-col rounded-2xl border border-slate-200/70 bg-white shadow-sm xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:h-full xl:min-h-0 xl:overflow-hidden">
          <div class="border-b border-slate-100 px-4 py-3">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h2 class="m-0 text-[15px] font-bold text-slate-900">Ticket actual</h2>
                <p class="m-0 mt-0.5 text-xs text-slate-500">{{ count() }} artículo(s)</p>
              </div>
              @if (cart().length) {
                <button type="button" (click)="clear()" class="text-xs font-semibold text-red-500 hover:text-red-600">Vaciar</button>
              }
            </div>
          </div>

          <div class="px-4 py-3 xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
            @if (!cart().length) {
              <div class="flex h-full min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-5 text-center">
                <div class="grid h-12 w-12 place-items-center rounded-xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
                  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"/></svg>
                </div>
                <p class="m-0 mt-3 text-sm font-semibold text-slate-700">Carrito vacío</p>
                <p class="m-0 mt-1 text-xs text-slate-500">Selecciona productos para iniciar una venta.</p>
              </div>
            } @else {
              <div class="space-y-2">
                @for (item of cart(); track item.product.id) {
                  <div class="rounded-xl border border-slate-100 bg-slate-50/50 p-2.5">
                    <div class="flex items-start justify-between gap-2">
                      <div class="min-w-0">
                        <p class="m-0 truncate text-[13px] font-semibold text-slate-800">{{ item.product.name }}</p>
                        <p class="m-0 mt-0.5 text-[11px] text-slate-500">{{ item.product.price | currency:'PEN':'symbol':'1.2-2' }} c/u</p>
                      </div>
                      <button type="button" (click)="remove(item.product.id)" class="mt-0.5 text-slate-400 hover:text-red-500" aria-label="Quitar">
                        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
                      </button>
                    </div>
                    <div class="mt-2.5 flex items-center justify-between gap-2">
                      <div class="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                        <button type="button" (click)="dec(item.product.id)" class="grid h-7 w-7 place-items-center text-slate-500 hover:text-slate-900">−</button>
                        <span class="w-7 text-center text-xs font-semibold text-slate-800">{{ item.qty }}</span>
                        <button type="button" (click)="inc(item.product.id)" class="grid h-7 w-7 place-items-center text-slate-500 hover:text-slate-900">+</button>
                      </div>
                      <span class="text-sm font-bold text-slate-900">{{ item.product.price * item.qty | currency:'PEN':'symbol':'1.2-2' }}</span>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <div class="border-t border-slate-100 px-4 py-3">
            <div class="space-y-1.5 text-sm">
              <div class="flex justify-between text-slate-500"><span>Subtotal</span><span>{{ subtotal() | currency:'PEN':'symbol':'1.2-2' }}</span></div>
              <div class="flex justify-between text-slate-500"><span>IGV (18%)</span><span>{{ igv() | currency:'PEN':'symbol':'1.2-2' }}</span></div>
              <div class="flex justify-between border-t border-slate-100 pt-2.5 text-[15px] font-extrabold text-slate-900"><span>Total</span><span>{{ total() | currency:'PEN':'symbol':'1.2-2' }}</span></div>
            </div>
            <button type="button" [disabled]="!cart().length" class="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,.8)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
              Cobrar venta
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"/></svg>
            </button>
          </div>
        </aside>
    </div>
  `,
})
export class PuntoVentaPage {
  readonly query = signal('');
  readonly category = signal('Todos');
  readonly cart = signal<CartItem[]>([]);
  readonly docType = signal<'boleta' | 'factura'>('boleta');
  readonly docNumber = signal('');
  readonly customerName = signal('');
  readonly paymentType = signal<'contado' | 'credito'>('contado');
  readonly series = computed(() => (this.docType() === 'factura' ? 'F001-000245' : 'B001-001024'));
  readonly issueDate = signal((() => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  })());

  onDocTypeChange(): void {
    this.docNumber.set('');
    this.customerName.set('');
  }

  onDocNumberChange(value: string): void {
    const max = this.docType() === 'factura' ? 11 : 8;
    const digits = value.replace(/\D/g, '').slice(0, max);
    this.docNumber.set(digits);
    if (digits.length !== max) {
      this.customerName.set('');
      return;
    }
    const names: Record<string, string> = {
      '12345678': 'Juan Pérez García',
      '87654321': 'María López Ramos',
      '20123456789': 'Comercial Andina S.A.C.',
      '20601234567': 'Servicios del Norte E.I.R.L.',
    };
    this.customerName.set(names[digits] ?? (this.docType() === 'factura' ? `Razón social asociada a ${digits}` : `Cliente asociado a ${digits}`));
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
  readonly subtotal = computed(() => this.cart().reduce((s, i) => s + i.product.price * i.qty, 0));
  readonly igv = computed(() => +(this.subtotal() * 0.18).toFixed(2));
  readonly total = computed(() => +(this.subtotal() + this.igv()).toFixed(2));
  readonly count = computed(() => this.cart().reduce((s, i) => s + i.qty, 0));

  add(product: Product): void {
    const items = this.cart();
    const found = items.find((i) => i.product.id === product.id);
    this.cart.set(found ? items.map((i) => i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i) : [...items, { product, qty: 1 }]);
  }
  inc(id: number): void { this.cart.update((items) => items.map((i) => i.product.id === id ? { ...i, qty: i.qty + 1 } : i)); }
  dec(id: number): void { this.cart.update((items) => items.map((i) => i.product.id === id ? { ...i, qty: i.qty - 1 } : i).filter((i) => i.qty > 0)); }
  remove(id: number): void { this.cart.update((items) => items.filter((i) => i.product.id !== id)); }
  clear(): void { this.cart.set([]); }
}
