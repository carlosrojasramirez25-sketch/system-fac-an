import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { ProductoApi, type Producto, type ProductoFilter } from '../../core/productos/producto.api';
import { CategoriaApi, type Categoria } from '../../core/categorias/categoria.api';
import { MarcaApi, type Marca } from '../../core/marcas/marca.api';
import { UnidadApi, type Unidad } from '../../core/unidades/unidad.api';
import { ProductoConceptoApi, type ProductoConcepto } from '../../core/producto-conceptos/producto-concepto.api';
import { environment } from '../../../environments/environment';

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
        <div class="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-xl" (click)="$event.stopPropagation()">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="m-0 text-base font-bold text-slate-900">Crear producto</h3>
              <p class="m-0 mt-1 text-sm text-slate-500">Registra un nuevo producto en el catálogo.</p>
            </div>
            <button type="button" (click)="closeCreate()" class="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" aria-label="Cerrar">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
            </button>
          </div>

          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <label class="relative block sm:col-span-2">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Descripción *</span>
              <input type="text" [ngModel]="formDescripcion()" (ngModelChange)="formDescripcion.set($event)" placeholder="Nombre del producto"
                class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>

            <div class="sm:col-span-2">
              <span class="mb-2 block text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">Imagen</span>
              <div class="flex items-center gap-4">
                <div class="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                  @if (formImagenPreview()) {
                    <img [src]="formImagenPreview()" alt="Imagen del producto" class="h-full w-full object-cover" />
                  } @else {
                    <svg class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Zm14.25-12.75h.008v.008h-.008V8.25Z"/></svg>
                  }
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <label class="inline-flex h-9 cursor-pointer items-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50" [class.opacity-60]="uploadingImage()" [class.pointer-events-none]="uploadingImage()">
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="hidden" (change)="onImageSelected($event)" />
                    {{ uploadingImage() ? 'Subiendo...' : (formImagenUrl() ? 'Cambiar imagen' : 'Subir imagen') }}
                  </label>
                  @if (formImagenUrl() && !uploadingImage()) {
                    <button type="button" (click)="removeImage()" class="inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-red-600 transition hover:bg-red-50">Quitar</button>
                  }
                  <span class="text-xs text-slate-400">PNG, JPG, WEBP o GIF (máx. 2MB)</span>
                </div>
              </div>
            </div>

            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Código interno</span>
              <input type="text" [ngModel]="formCodigo()" (ngModelChange)="formCodigo.set($event)" placeholder="SKU / código"
                class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>
            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Código SUNAT</span>
              <input type="text" [ngModel]="formCodigoSunat()" (ngModelChange)="formCodigoSunat.set($event)" placeholder="Opcional"
                class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>

            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Categoría</span>
              <select [ngModel]="formCategoriaId()" (ngModelChange)="formCategoriaId.set($event)" class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                <option value="">Sin categoría</option>
                @for (c of categorias(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
              </select>
            </label>
            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Marca</span>
              <select [ngModel]="formMarcaId()" (ngModelChange)="formMarcaId.set($event)" class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                <option value="">Sin marca</option>
                @for (m of marcas(); track m.id) { <option [value]="m.id">{{ m.nombre }}</option> }
              </select>
            </label>

            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Concepto</span>
              <select [ngModel]="formConceptoId()" (ngModelChange)="formConceptoId.set($event)" class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                <option value="">Sin concepto</option>
                @for (c of conceptos(); track c.id) { <option [value]="c.id">{{ c.codigo }} - {{ c.nombre }}</option> }
              </select>
            </label>
            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Unidad</span>
              <select [ngModel]="formUnidadCodigo()" (ngModelChange)="formUnidadCodigo.set($event)" class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                @for (u of unidades(); track u.codigo) { <option [value]="u.codigo">{{ u.codigo }} - {{ u.nombre }}</option> }
                @if (!unidades().length) { <option value="NIU">NIU - UNIDAD</option> }
              </select>
            </label>

            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Tipo</span>
              <select [ngModel]="formTipo()" (ngModelChange)="formTipo.set($event)" class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                <option value="BIEN">Bien</option>
                <option value="SERVICIO">Servicio</option>
              </select>
            </label>
            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Moneda</span>
              <select [ngModel]="formMoneda()" (ngModelChange)="formMoneda.set($event)" class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                <option value="PEN">PEN - Soles</option>
                <option value="USD">USD - Dólares</option>
              </select>
            </label>

            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Precio venta</span>
              <input type="text" inputmode="decimal" [value]="formPrecio()" (input)="formPrecio.set($any($event.target).value)" (blur)="formPrecio.set(formatMoney(formPrecio()))" placeholder="0.00"
                class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>
            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Costo</span>
              <input type="text" inputmode="decimal" [value]="formCosto()" (input)="formCosto.set($any($event.target).value)" (blur)="formCosto.set(formatMoney(formCosto()))" placeholder="0.00"
                class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>

            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Afectación IGV</span>
              <select [ngModel]="formAfectacionIgv()" (ngModelChange)="formAfectacionIgv.set($event)" class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                <option value="GRAVADO">Gravado</option>
                <option value="EXONERADO">Exonerado</option>
                <option value="INAFECTO">Inafecto</option>
                <option value="EXPORTACION">Exportación</option>
                <option value="GRATUITO">Gratuito</option>
              </select>
            </label>
            <label class="relative block">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Peso (kg)</span>
              <input type="text" inputmode="decimal" [value]="formPeso()" (input)="formPeso.set($any($event.target).value)" placeholder="Opcional"
                class="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>

            <div class="sm:col-span-2 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
              <label class="inline-flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" [ngModel]="formPrecioIncluyeIgv()" (ngModelChange)="formPrecioIncluyeIgv.set($event)" class="h-4 w-4 rounded border-slate-300 text-blue-600" />
                Precio incluye IGV
              </label>
              <label class="inline-flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" [ngModel]="formControlaStock()" (ngModelChange)="formControlaStock.set($event)" class="h-4 w-4 rounded border-slate-300 text-blue-600" />
                Controla stock
              </label>
              <label class="inline-flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" [ngModel]="formActivo()" (ngModelChange)="formActivo.set($event)" class="h-4 w-4 rounded border-slate-300 text-blue-600" />
                Activo
              </label>
            </div>

            @if (createError()) {
              <p class="m-0 sm:col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{{ createError() }}</p>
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
  private readonly marcaApi = inject(MarcaApi);
  private readonly unidadApi = inject(UnidadApi);
  private readonly conceptoApi = inject(ProductoConceptoApi);

  readonly productos = signal<Producto[]>([]);
  readonly categorias = signal<Categoria[]>([]);
  readonly marcas = signal<Marca[]>([]);
  readonly unidades = signal<Unidad[]>([]);
  readonly conceptos = signal<ProductoConcepto[]>([]);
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
  readonly formCodigo = signal('');
  readonly formCodigoSunat = signal('');
  readonly formImagenUrl = signal('');
  readonly formImagenPreview = signal('');
  readonly uploadingImage = signal(false);
  readonly formCategoriaId = signal('');
  readonly formMarcaId = signal('');
  readonly formConceptoId = signal('');
  readonly formUnidadCodigo = signal('NIU');
  readonly formTipo = signal<'BIEN' | 'SERVICIO'>('BIEN');
  readonly formMoneda = signal<'PEN' | 'USD'>('PEN');
  readonly formPrecio = signal('');
  readonly formCosto = signal('');
  readonly formPeso = signal('');
  readonly formAfectacionIgv = signal('GRAVADO');
  readonly formPrecioIncluyeIgv = signal(true);
  readonly formControlaStock = signal(false);
  readonly formActivo = signal(true);

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.loadCategorias();
    this.loadMarcas();
    this.loadUnidades();
    this.loadConceptos();
    this.load();
  }

  loadCategorias(): void { this.categoriaApi.list().subscribe({ next: (r) => this.categorias.set(r.filter((x) => x.activo)), error: () => this.categorias.set([]) }); }
  loadMarcas(): void { this.marcaApi.list().subscribe({ next: (r) => this.marcas.set(r.filter((x) => x.activo)), error: () => this.marcas.set([]) }); }
  loadUnidades(): void { this.unidadApi.list().subscribe({ next: (r) => this.unidades.set(r.filter((x) => x.activo)), error: () => this.unidades.set([]) }); }
  loadConceptos(): void { this.conceptoApi.list().subscribe({ next: (r) => this.conceptos.set(r.filter((x) => x.activo)), error: () => this.conceptos.set([]) }); }

  load(): void {
    this.loading.set(true);
    const filter: ProductoFilter = { page: this.page(), limit: this.limit };
    const q = this.search().trim();
    if (q) filter.search = q;
    if (this.categoriaId()) filter.categoria_id = this.categoriaId();
    if (this.activoFilter() !== 'todos') filter.activo = this.activoFilter() === 'true';
    this.productoApi.list(filter).subscribe({
      next: (res) => { this.productos.set(res.data); this.total.set(res.meta.total); this.lastPage.set(res.meta.lastPage || 1); this.loading.set(false); },
      error: () => { this.productos.set([]); this.total.set(0); this.lastPage.set(1); this.loading.set(false); },
    });
  }

  onSearchChange(value: string): void { this.search.set(value); if (this.searchTimer) clearTimeout(this.searchTimer); this.searchTimer = setTimeout(() => { this.page.set(1); this.load(); }, 300); }
  onCategoriaChange(value: string): void { this.categoriaId.set(value); this.page.set(1); this.load(); }
  onActivoChange(value: 'todos' | 'true' | 'false'): void { this.activoFilter.set(value); this.page.set(1); this.load(); }
  clearFilters(): void { this.search.set(''); this.categoriaId.set(''); this.activoFilter.set('todos'); this.page.set(1); this.load(); }
  prevPage(): void { if (this.page() > 1) { this.page.update((p) => p - 1); this.load(); } }
  nextPage(): void { if (this.page() < this.lastPage()) { this.page.update((p) => p + 1); this.load(); } }

  initials(name: string): string { return (name || 'P').trim().slice(0, 2).toUpperCase(); }

  formatMoney(value: string): string {
    const n = parseFloat(String(value).replace(',', '.'));
    const v = Math.max(0, Number.isFinite(n) ? n : 0);
    return v ? v.toFixed(2) : '';
  }
  private num(value: string): number | undefined {
    const n = parseFloat(String(value).replace(',', '.'));
    return Number.isFinite(n) ? Math.max(0, n) : undefined;
  }

  openCreate(): void {
    this.formDescripcion.set(''); this.formCodigo.set(''); this.formCodigoSunat.set('');
    this.formImagenUrl.set(''); this.formImagenPreview.set(''); this.uploadingImage.set(false);
    this.formCategoriaId.set(''); this.formMarcaId.set(''); this.formConceptoId.set('');
    this.formUnidadCodigo.set(this.unidades()[0]?.codigo ?? 'NIU');
    this.formTipo.set('BIEN'); this.formMoneda.set('PEN');
    this.formPrecio.set(''); this.formCosto.set(''); this.formPeso.set('');
    this.formAfectacionIgv.set('GRAVADO'); this.formPrecioIncluyeIgv.set(true);
    this.formControlaStock.set(false); this.formActivo.set(true);
    this.createError.set(''); this.showCreate.set(true);
  }
  closeCreate(): void { if (!this.saving()) this.showCreate.set(false); }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { this.createError.set('Selecciona una imagen válida.'); return; }
    if (file.size > 2 * 1024 * 1024) { this.createError.set('La imagen no debe superar 2MB.'); return; }
    this.createError.set('');
    this.uploadingImage.set(true);
    this.formImagenPreview.set(URL.createObjectURL(file));
    this.productoApi.uploadImage(file).subscribe({
      next: (res) => {
        this.formImagenUrl.set(res.url);
        this.formImagenPreview.set(this.resolveImageUrl(res.url));
        this.uploadingImage.set(false);
      },
      error: (err) => {
        this.uploadingImage.set(false);
        this.formImagenUrl.set('');
        this.formImagenPreview.set('');
        this.createError.set(err?.error?.message || 'No se pudo subir la imagen.');
      },
    });
  }

  removeImage(): void { this.formImagenUrl.set(''); this.formImagenPreview.set(''); }

  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    const base = environment.apiUrl.replace(/\/api\/?$/, '');
    return `${base}${url}`;
  }

  saveCreate(): void {
    const descripcion = this.formDescripcion().trim();
    if (!descripcion) return;
    this.saving.set(true);
    this.createError.set('');
    this.productoApi.create({
      descripcion,
      codigo: this.formCodigo().trim() || undefined,
      codigo_sunat: this.formCodigoSunat().trim() || undefined,
      imagen_url: this.formImagenUrl() || undefined,
      categoria_id: this.formCategoriaId() ? Number(this.formCategoriaId()) : undefined,
      marca_id: this.formMarcaId() ? Number(this.formMarcaId()) : undefined,
      producto_concepto_id: this.formConceptoId() ? Number(this.formConceptoId()) : undefined,
      unidad_codigo: this.formUnidadCodigo() || 'NIU',
      tipo: this.formTipo(),
      moneda: this.formMoneda(),
      precio_venta: this.num(this.formPrecio()),
      costo: this.num(this.formCosto()),
      peso: this.num(this.formPeso()),
      afectacion_igv: this.formAfectacionIgv(),
      precio_incluye_igv: this.formPrecioIncluyeIgv(),
      controla_stock: this.formControlaStock(),
      activo: this.formActivo(),
    }).subscribe({
      next: () => { this.saving.set(false); this.showCreate.set(false); this.page.set(1); this.load(); },
      error: (err) => { this.saving.set(false); this.createError.set(err?.error?.message || err?.error?.error || 'No se pudo crear el producto.'); },
    });
  }
}
