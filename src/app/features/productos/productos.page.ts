import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { ProductoApi, type Producto, type ProductoFilter } from '../../core/productos/producto.api';
import { CategoriaApi, type Categoria } from '../../core/categorias/categoria.api';

@Component({
  selector: 'app-productos-page',
  imports: [FormsModule, DecimalPipe],
  template: `
    <div class="space-y-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-600">Catálogo</p>
          <h1 class="m-0 mt-1 text-2xl font-extrabold tracking-[-0.02em] text-slate-900">Productos</h1>
          <p class="m-0 mt-1 text-sm text-slate-500">Gestiona los productos de tu empresa.</p>
        </div>
        <button type="button" (click)="openCreate()" class="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,.8)] transition hover:bg-blue-700">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
          Crear producto
        </button>
      </div>

      <section class="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
        <div class="grid gap-3 pt-1 md:grid-cols-[minmax(0,1fr)_220px_180px_auto] md:items-end">
          <label class="relative block">
            <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Buscar</span>
            <svg class="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
            <input [ngModel]="search()" (ngModelChange)="onSearchChange($event)" type="text" placeholder="Nombre, código o SUNAT..."
              class="h-11 w-full rounded-xl border border-slate-200/80 bg-white pl-10 pr-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
          </label>
          <label class="relative block">
            <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Categoría</span>
            <select [ngModel]="categoriaId()" (ngModelChange)="onCategoriaChange($event)" class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
              <option value="">Todas</option>
              @for (c of categorias(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
            </select>
          </label>
          <label class="relative block">
            <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Estado</span>
            <select [ngModel]="activoFilter()" (ngModelChange)="onActivoChange($event)" class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
              <option value="todos">Todos</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>
          </label>
          <button type="button" (click)="clearFilters()" class="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900">Limpiar</button>
        </div>

        <div class="mt-4 overflow-x-auto">
          <table class="w-full min-w-[720px] border-separate border-spacing-0 text-left text-sm">
            <thead>
              <tr class="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                <th class="border-b border-slate-200 px-3 py-3">Producto</th>
                <th class="border-b border-slate-200 px-3 py-3">Categoría</th>
                <th class="border-b border-slate-200 px-3 py-3">Tipo</th>
                <th class="border-b border-slate-200 px-3 py-3">Unidad</th>
                <th class="border-b border-slate-200 px-3 py-3 text-right">Precio</th>
                <th class="border-b border-slate-200 px-3 py-3 text-center">Estado</th>
              </tr>
            </thead>
            <tbody>
              @for (p of productos(); track p.id) {
                <tr class="transition hover:bg-slate-50/70">
                  <td class="border-b border-slate-100 px-3 py-3">
                    <div class="flex items-center gap-3">
                      <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-xs font-bold text-blue-700">{{ initials(p.descripcion) }}</div>
                      <div class="min-w-0">
                        <p class="m-0 truncate font-semibold text-slate-800">{{ p.descripcion }}</p>
                        <p class="m-0 truncate text-xs text-slate-500">{{ p.codigo || 'Sin código' }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="border-b border-slate-100 px-3 py-3 text-slate-600">{{ p.categoria?.nombre || '—' }}</td>
                  <td class="border-b border-slate-100 px-3 py-3">
                    <span class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold" [class]="p.tipo === 'SERVICIO' ? 'bg-violet-50 text-violet-700' : 'bg-sky-50 text-sky-700'">{{ p.tipo }}</span>
                  </td>
                  <td class="border-b border-slate-100 px-3 py-3 text-slate-600">{{ p.unidad_codigo }}</td>
                  <td class="border-b border-slate-100 px-3 py-3 text-right font-semibold text-slate-800">S/ {{ (+p.precio_venta!) || 0 | number:'1.2-2' }}</td>
                  <td class="border-b border-slate-100 px-3 py-3 text-center">
                    <span class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold" [class]="p.activo ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">{{ p.activo ? 'Activo' : 'Inactivo' }}</span>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-3 py-10 text-center text-sm text-slate-500">
                    {{ loading() ? 'Cargando productos...' : 'No se encontraron productos.' }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p class="m-0 text-sm text-slate-500">
            Mostrando <span class="font-semibold text-slate-700">{{ productos().length }}</span> de <span class="font-semibold text-slate-700">{{ total() }}</span>
          </p>
          <div class="flex items-center gap-2">
            <button type="button" (click)="prevPage()" [disabled]="page() <= 1" class="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">Anterior</button>
            <span class="px-2 text-sm text-slate-600">Página <span class="font-semibold text-slate-800">{{ page() }}</span> de <span class="font-semibold text-slate-800">{{ lastPage() }}</span></span>
            <button type="button" (click)="nextPage()" [disabled]="page() >= lastPage()" class="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">Siguiente</button>
          </div>
        </div>
      </section>
    </div>

    @if (showCreate()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4" (click)="closeCreate()">
        <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl" (click)="$event.stopPropagation()">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="m-0 text-base font-bold text-slate-900">Crear producto</h3>
              <p class="m-0 mt-1 text-sm text-slate-500">Registra un nuevo producto en el catálogo.</p>
            </div>
            <button type="button" (click)="closeCreate()" class="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" aria-label="Cerrar">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
            </button>
          </div>

          <div class="mt-4 space-y-4">
            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Descripción</span>
              <input type="text" [ngModel]="formDescripcion()" (ngModelChange)="formDescripcion.set($event)" placeholder="Nombre del producto"
                class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>
            <div class="grid gap-4 sm:grid-cols-2">
              <label class="relative block">
                <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Precio (S/)</span>
                <input type="text" inputmode="decimal" [value]="formPrecio()" (input)="formPrecio.set($any($event.target).value)" (blur)="formPrecio.set(formatMoney(formPrecio()))" placeholder="0.00"
                  class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
              </label>
              <label class="relative block">
                <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Tipo</span>
                <select [ngModel]="formTipo()" (ngModelChange)="formTipo.set($event)" class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                  <option value="BIEN">Bien</option>
                  <option value="SERVICIO">Servicio</option>
                </select>
              </label>
            </div>
            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Categoría</span>
              <select [ngModel]="formCategoriaId()" (ngModelChange)="formCategoriaId.set($event)" class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                <option value="">Sin categoría</option>
                @for (c of categorias(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
              </select>
            </label>
            @if (createError()) {
              <p class="m-0 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{{ createError() }}</p>
            }
          </div>

          <div class="mt-5 flex justify-end gap-2">
            <button type="button" (click)="closeCreate()" class="inline-flex h-10 items-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Cancelar</button>
            <button type="button" (click)="saveCreate()" [disabled]="saving() || !formDescripcion().trim()" class="inline-flex h-10 items-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,.8)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
              {{ saving() ? 'Guardando...' : 'Crear' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ProductosPage {
  private readonly productoApi = inject(ProductoApi);
  private readonly categoriaApi = inject(CategoriaApi);

  readonly productos = signal<Producto[]>([]);
  readonly categorias = signal<Categoria[]>([]);
  readonly loading = signal(false);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly lastPage = signal(1);
  readonly limit = 15;

  readonly search = signal('');
  readonly categoriaId = signal('');
  readonly activoFilter = signal<'todos' | 'true' | 'false'>('todos');

  readonly showCreate = signal(false);
  readonly saving = signal(false);
  readonly createError = signal('');
  readonly formDescripcion = signal('');
  readonly formPrecio = signal('');
  readonly formTipo = signal<'BIEN' | 'SERVICIO'>('BIEN');
  readonly formCategoriaId = signal('');

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.loadCategorias();
    this.load();
  }

  loadCategorias(): void {
    this.categoriaApi.list().subscribe({
      next: (rows) => this.categorias.set(rows.filter((r) => r.activo)),
      error: () => this.categorias.set([]),
    });
  }

  load(): void {
    this.loading.set(true);
    const filter: ProductoFilter = { page: this.page(), limit: this.limit };
    const q = this.search().trim();
    if (q) filter.search = q;
    if (this.categoriaId()) filter.categoria_id = this.categoriaId();
    if (this.activoFilter() !== 'todos') filter.activo = this.activoFilter() === 'true';
    this.productoApi.list(filter).subscribe({
      next: (res) => {
        this.productos.set(res.data);
        this.total.set(res.meta.total);
        this.lastPage.set(res.meta.lastPage || 1);
        this.loading.set(false);
      },
      error: () => { this.productos.set([]); this.total.set(0); this.lastPage.set(1); this.loading.set(false); },
    });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => { this.page.set(1); this.load(); }, 300);
  }
  onCategoriaChange(value: string): void { this.categoriaId.set(value); this.page.set(1); this.load(); }
  onActivoChange(value: 'todos' | 'true' | 'false'): void { this.activoFilter.set(value); this.page.set(1); this.load(); }
  clearFilters(): void { this.search.set(''); this.categoriaId.set(''); this.activoFilter.set('todos'); this.page.set(1); this.load(); }
  prevPage(): void { if (this.page() > 1) { this.page.update((p) => p - 1); this.load(); } }
  nextPage(): void { if (this.page() < this.lastPage()) { this.page.update((p) => p + 1); this.load(); } }

  initials(name: string): string {
    return (name || 'P').trim().slice(0, 2).toUpperCase();
  }

  formatMoney(value: string): string {
    const n = parseFloat(String(value).replace(',', '.'));
    const v = Math.max(0, Number.isFinite(n) ? n : 0);
    return v ? v.toFixed(2) : '';
  }

  openCreate(): void {
    this.formDescripcion.set('');
    this.formPrecio.set('');
    this.formTipo.set('BIEN');
    this.formCategoriaId.set('');
    this.createError.set('');
    this.showCreate.set(true);
  }
  closeCreate(): void { if (!this.saving()) this.showCreate.set(false); }

  saveCreate(): void {
    const descripcion = this.formDescripcion().trim();
    if (!descripcion) return;
    const price = parseFloat(this.formPrecio().replace(',', '.'));
    this.saving.set(true);
    this.createError.set('');
    this.productoApi.create({
      descripcion,
      precio_venta: Number.isFinite(price) ? Math.max(0, price) : 0,
      tipo: this.formTipo(),
      categoria_id: this.formCategoriaId() ? Number(this.formCategoriaId()) : undefined,
      unidad_codigo: 'NIU',
      activo: true,
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.showCreate.set(false);
        this.page.set(1);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.createError.set(err?.error?.message || err?.error?.error || 'No se pudo crear el producto.');
      },
    });
  }
}
