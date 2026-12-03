import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe } from '@angular/common';

interface Product { id: number; name: string; price: number; category: string; stock: number; }
interface CartItem { product: Product; qty: number; }

@Component({
  selector: 'app-punto-venta-page',
  imports: [FormsModule, CurrencyPipe],
  template: `
    <div class="grid gap-4 xl:h-[calc(100dvh-4rem)] xl:grid-cols-[1.55fr_.95fr] xl:grid-rows-[auto_minmax(0,1fr)] xl:overflow-hidden">
      <section class="flex flex-col gap-4 rounded-[2rem] border border-slate-200/70 bg-white p-5 shadow-sm sm:px-6 xl:col-start-1 xl:row-start-1">
        <div class="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div class="min-w-0 flex-1">
            <p class="m-0 text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Ventas</p>
            <div class="mt-2 grid gap-3 sm:grid-cols-[180px_minmax(0,1fr)]">
              <label class="grid gap-1">
                <span class="text-xs font-medium text-slate-500">Comprobante</span>
                <select [ngModel]="docType()" (ngModelChange)="docType.set($event)" class="h-11 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10">
                  <option value="boleta">Boleta</option>
                  <option value="factura">Factura</option>
                </select>
              </label>
              <label class="grid gap-1">
                <span class="text-xs font-medium text-slate-500">{{ docType() === 'factura' ? 'RUC' : 'DNI' }}</span>
                <input [ngModel]="docNumber()" (ngModelChange)="docNumber.set($event)" [attr.maxlength]="docType() === 'factura' ? 11 : 8" [attr.placeholder]="docType() === 'factura' ? 'Ingrese RUC (11 dígitos)' : 'Ingrese DNI (8 dígitos)'" inputmode="numeric"
                  class="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
              </label>
            </div>
          </div>
          <div class="flex shrink-0 items-center gap-2 rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
            <span class="h-2.5 w-2.5 rounded-full bg-emerald-400"></span>
            <span class="text-sm font-medium text-slate-600">Caja abierta</span>
          </div>
        </div>
      </section>

        <section class="rounded-[2rem] border border-slate-200/70 bg-white p-4 shadow-sm sm:p-5 xl:col-start-1 xl:row-start-2 xl:min-h-0 xl:overflow-y-auto">
          <div class="flex flex-col gap-3 sm:flex-row">
            <label class="relative flex-1">
              <svg class="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
              <input [ngModel]="query()" (ngModelChange)="query.set($event)" type="text" placeholder="Buscar producto o código..."
                class="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/60 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
            </label>
            <select [ngModel]="category()" (ngModelChange)="category.set($event)" class="h-12 rounded-2xl border border-slate-200 bg-slate-50/60 px-4 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10">
              <option value="Todos">Todas las categorías</option>
              @for (c of categories; track c) { <option [value]="c">{{ c }}</option> }
            </select>
          </div>

          <div class="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            @for (p of filtered(); track p.id) {
              <button type="button" (click)="add(p)" class="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
                <div class="flex items-start justify-between gap-3">
                  <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 text-sm font-bold text-slate-600 group-hover:from-blue-50 group-hover:to-indigo-100 group-hover:text-blue-700">
                    {{ p.name.slice(0,2).toUpperCase() }}
                  </div>
                  <span class="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">{{ p.stock }} und</span>
                </div>
                <p class="m-0 mt-4 text-sm font-semibold text-slate-900">{{ p.name }}</p>
                <p class="m-0 mt-1 text-xs text-slate-500">{{ p.category }}</p>
                <div class="mt-4 flex items-center justify-between">
                  <span class="text-base font-extrabold text-slate-900">{{ p.price | currency:'PEN':'symbol':'1.2-2' }}</span>
                  <span class="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-white shadow-sm transition group-hover:bg-blue-700">
                    <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
                  </span>
                </div>
              </button>
            } @empty {
              <div class="col-span-full rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-14 text-center text-sm text-slate-500">No se encontraron productos.</div>
            }
          </div>
        </section>

        <aside class="flex flex-col rounded-[2rem] border border-slate-200/70 bg-white shadow-sm xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:h-full xl:min-h-0 xl:overflow-hidden">
          <div class="border-b border-slate-100 px-5 py-4">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="m-0 text-base font-bold text-slate-900">Ticket actual</h2>
                <p class="m-0 mt-0.5 text-xs text-slate-500">{{ count() }} artículo(s)</p>
              </div>
              @if (cart().length) {
                <button type="button" (click)="clear()" class="text-xs font-semibold text-red-500 hover:text-red-600">Vaciar</button>
              }
            </div>
          </div>

          <div class="px-5 py-4 xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
            @if (!cart().length) {
              <div class="flex h-full min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 text-center">
                <div class="grid h-14 w-14 place-items-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
                  <svg class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"/></svg>
                </div>
                <p class="m-0 mt-4 text-sm font-semibold text-slate-700">Carrito vacío</p>
                <p class="m-0 mt-1 text-xs text-slate-500">Selecciona productos para iniciar una venta.</p>
              </div>
            } @else {
              <div class="space-y-3">
                @for (item of cart(); track item.product.id) {
                  <div class="rounded-2xl border border-slate-100 bg-slate-50/50 p-3">
                    <div class="flex items-start justify-between gap-3">
                      <div class="min-w-0">
                        <p class="m-0 truncate text-sm font-semibold text-slate-800">{{ item.product.name }}</p>
                        <p class="m-0 mt-0.5 text-xs text-slate-500">{{ item.product.price | currency:'PEN':'symbol':'1.2-2' }} c/u</p>
                      </div>
                      <button type="button" (click)="remove(item.product.id)" class="text-slate-400 hover:text-red-500" aria-label="Quitar">
                        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
                      </button>
                    </div>
                    <div class="mt-3 flex items-center justify-between">
                      <div class="inline-flex items-center rounded-xl border border-slate-200 bg-white">
                        <button type="button" (click)="dec(item.product.id)" class="grid h-8 w-8 place-items-center text-slate-500 hover:text-slate-900">−</button>
                        <span class="w-8 text-center text-sm font-semibold text-slate-800">{{ item.qty }}</span>
                        <button type="button" (click)="inc(item.product.id)" class="grid h-8 w-8 place-items-center text-slate-500 hover:text-slate-900">+</button>
                      </div>
                      <span class="text-sm font-bold text-slate-900">{{ item.product.price * item.qty | currency:'PEN':'symbol':'1.2-2' }}</span>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <div class="border-t border-slate-100 px-5 py-4">
            <div class="space-y-2 text-sm">
              <div class="flex justify-between text-slate-500"><span>Subtotal</span><span>{{ subtotal() | currency:'PEN':'symbol':'1.2-2' }}</span></div>
              <div class="flex justify-between text-slate-500"><span>IGV (18%)</span><span>{{ igv() | currency:'PEN':'symbol':'1.2-2' }}</span></div>
              <div class="flex justify-between border-t border-slate-100 pt-3 text-base font-extrabold text-slate-900"><span>Total</span><span>{{ total() | currency:'PEN':'symbol':'1.2-2' }}</span></div>
            </div>
            <button type="button" [disabled]="!cart().length" class="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,.8)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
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
