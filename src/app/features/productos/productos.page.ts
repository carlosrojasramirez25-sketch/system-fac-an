import { Component, HostListener, inject, signal } from '@angular/core';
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
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Total productos</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ total() }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Registrados en el catálogo</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Activos</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-emerald-700">{{ activosCount() }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Disponibles para operar</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Inactivos</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-700">{{ inactivosCount() }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Fuera de uso actual</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Valorización total</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">S/ {{ valorizacionTotal() | number:'1.2-2' }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Estimado sobre la vista actual</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941"/></svg>
            </div>
          </div>
        </div>
      </div>

      <section class="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
        <div class="flex items-center border-b border-slate-300 bg-white px-4">
          <button type="button" (click)="setTipoFilter('PRODUCTO')" class="-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-[13px] font-semibold transition" [class]="tipoFilter() === 'PRODUCTO' ? 'border-[#714B67] text-[#714B67]' : 'border-transparent text-slate-500 hover:text-slate-800'">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"/></svg>
            Productos
            <span class="rounded-full px-2 py-0.5 text-[11px]" [class]="tipoFilter() === 'PRODUCTO' ? 'bg-[#714B67]/10 text-[#714B67]' : 'bg-slate-100 text-slate-500'">{{ tipoFilter() === 'PRODUCTO' ? total() : '' }}</span>
          </button>
          <button type="button" (click)="setTipoFilter('SERVICIO')" class="-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-[13px] font-semibold transition" [class]="tipoFilter() === 'SERVICIO' ? 'border-[#714B67] text-[#714B67]' : 'border-transparent text-slate-500 hover:text-slate-800'">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437 1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008Z"/></svg>
            Servicios
            <span class="rounded-full px-2 py-0.5 text-[11px]" [class]="tipoFilter() === 'SERVICIO' ? 'bg-[#714B67]/10 text-[#714B67]' : 'bg-slate-100 text-slate-500'">{{ tipoFilter() === 'SERVICIO' ? total() : '' }}</span>
          </button>
          <div class="ml-auto flex items-center gap-2 py-1.5">
            @if (importResult()) {
              <span class="hidden text-[12px] text-slate-500 sm:inline">{{ importResult() }}</span>
            }
            <label class="inline-flex h-8 cursor-pointer items-center gap-2 rounded border border-emerald-300 bg-emerald-50 px-3 text-[13px] font-semibold text-emerald-700 transition hover:bg-emerald-100 hover:border-emerald-400" [class.opacity-60]="importing()" [class.pointer-events-none]="importing()">
              <input type="file" accept=".csv,.txt,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" class="hidden" (change)="onImportFile($event)" [disabled]="importing()" />
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"/></svg>
              {{ importing() ? 'Importando...' : 'Importar' }}
            </label>
          </div>
        </div>

        <div class="flex flex-col gap-3 border-b border-slate-300 bg-[#f8f9fa] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-1 flex-col gap-3 md:flex-row md:items-center">
            <div class="relative w-full md:max-w-sm">
              <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
              <input [ngModel]="search()" (ngModelChange)="onSearchChange($event)" type="text" [placeholder]="tipoFilter() === 'SERVICIO' ? 'Buscar servicio...' : 'Buscar producto...'"
                class="h-9 w-full rounded border border-slate-300 bg-white pl-9 pr-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
            </div>
            <select [ngModel]="categoriaId()" (ngModelChange)="onCategoriaChange($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-700 outline-none transition hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 md:w-52">
              <option value="">Todas las categorías</option>
              @for (c of categorias(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
            </select>
            <select [ngModel]="activoFilter()" (ngModelChange)="onActivoChange($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-700 outline-none transition hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 md:w-40">
              <option value="todos">Todos</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>
            <button type="button" (click)="clearFilters()" class="inline-flex h-9 items-center justify-center rounded px-3 text-[13px] font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900">Limpiar</button>
          </div>
          <button type="button" (click)="openCreate()" class="inline-flex h-9 shrink-0 items-center gap-2 self-start rounded bg-blue-600 px-3.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
            {{ tipoFilter() === 'SERVICIO' ? 'Nuevo servicio' : 'Nuevo producto' }}
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr class="border-b border-slate-300 bg-[#f8f9fa]">
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">{{ tipoFilter() === 'SERVICIO' ? 'Servicio' : 'Producto' }}</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Categoría</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Unidad</th>
                @if (tipoFilter() === 'PRODUCTO') {
                  <th class="border-r border-slate-200 px-4 py-2.5 text-right text-[13px] font-semibold text-slate-700">Stock</th>
                }
                <th class="border-r border-slate-200 px-4 py-2.5 text-right text-[13px] font-semibold text-slate-700">Precio de venta</th>
                <th class="px-4 py-2.5 text-left text-[13px] font-semibold text-slate-700">Estado</th>
              </tr>
            </thead>
            <tbody>
              @for (p of productos(); track p.id) {
                <tr class="group border-b border-slate-200 bg-white transition-colors duration-100 hover:bg-[#eef5ff] cursor-context-menu" [class.!bg-[#e8f1ff]]="contextMenu()?.producto.id === p.id" (contextmenu)="openContextMenu($event, p)">
                  <td class="border-r border-slate-100 px-4 py-2.5">
                    <div class="flex items-center gap-3">
                      <div class="grid h-8 w-8 shrink-0 place-items-center rounded bg-slate-100 text-[10px] font-bold tracking-wide text-slate-600 ring-1 ring-inset ring-slate-200">{{ initials(p.descripcion) }}</div>
                      <div class="min-w-0 leading-tight">
                        <p class="m-0 truncate text-[13px] font-medium text-slate-900">{{ p.descripcion }}</p>
                        <p class="m-0 mt-0.5 truncate text-[12px] text-slate-500">{{ p.codigo || 'Sin código' }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-2.5 text-[13px] text-slate-700">
                    <span class="block max-w-[180px] truncate">{{ p.categoria?.nombre || '—' }}</span>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-2.5 text-[13px] text-slate-700">{{ p.unidad_codigo }}</td>
                  @if (tipoFilter() === 'PRODUCTO') {
                    <td class="border-r border-slate-100 px-4 py-2.5 text-right text-[13px] tabular-nums text-slate-700">{{ $any(p).stock_actual ?? $any(p).stock ?? '—' }}</td>
                  }
                  <td class="border-r border-slate-100 px-4 py-2.5 text-right text-[13px] tabular-nums text-slate-800">S/ {{ (+p.precio_venta!) || 0 | number:'1.2-2' }}</td>
                  <td class="px-4 py-2.5">
                    <span class="inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium" [class]="p.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'">
                      {{ p.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td [attr.colspan]="tipoFilter() === 'PRODUCTO' ? 6 : 5" class="px-5 py-14">
                    <div class="mx-auto flex max-w-sm flex-col items-center text-center">
                      <p class="m-0 text-[13px] font-medium text-slate-800">{{ loading() ? 'Cargando productos...' : 'No se encontraron productos' }}</p>
                      <p class="m-0 mt-1 text-[13px] text-slate-500">{{ loading() ? 'Espere un momento.' : 'Pruebe ajustando los filtros o cree un nuevo producto.' }}</p>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="flex flex-col gap-2 border-t border-slate-300 bg-[#f8f9fa] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p class="m-0 text-[13px] text-slate-600">
            {{ productos().length }} / {{ total() }}
          </p>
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

    @if (contextMenu(); as menu) {
      <div class="fixed inset-0 z-40" (click)="closeContextMenu()" (contextmenu)="$event.preventDefault(); closeContextMenu()"></div>
      <div class="fixed z-50 min-w-[190px] rounded-md border border-slate-300 bg-white py-1 shadow-xl" [style.left.px]="menu.x" [style.top.px]="menu.y" (click)="$event.stopPropagation()">
        <button type="button" (click)="editProducto(menu.producto)" class="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-100">
          <svg class="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125"/></svg>
          Editar
        </button>
        <button type="button" (click)="toggleActivo(menu.producto)" class="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] hover:bg-slate-100" [class]="menu.producto.activo ? 'text-amber-700' : 'text-emerald-700'">
          @if (menu.producto.activo) {
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M18.364 18.364A9 9 0 0 0 5.636 5.636m12.728 12.728A9 9 0 0 1 5.636 5.636m12.728 12.728L5.636 5.636"/></svg>
            Desactivar
          } @else {
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
            Activar
          }
        </button>
      </div>
    }

    @if (showCreate()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 sm:p-6" (click)="closeCreate()">
        <div class="flex w-full max-w-5xl flex-col overflow-hidden rounded-md border border-slate-300 bg-white shadow-2xl max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-3rem)]" (click)="$event.stopPropagation()">
          <div class="flex shrink-0 items-center justify-between border-b border-slate-300 bg-[#f8f9fa] px-5 py-3">
            <div class="flex items-center gap-3">
              <h3 class="m-0 text-[17px] font-semibold text-slate-800">{{ editingProducto() ? 'Editar producto' : 'Nuevo producto' }}</h3>
              <span class="inline-flex items-center rounded bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600">{{ editingProducto() ? 'Edición' : 'Borrador' }}</span>
            </div>
            <button type="button" (click)="closeCreate()" class="grid h-8 w-8 place-items-center rounded text-slate-500 transition hover:bg-slate-200 hover:text-slate-800" aria-label="Cerrar">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
            </button>
          </div>

          <div class="shrink-0 border-b border-slate-200 bg-white px-5 py-3">
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" (click)="saveCreate()" [disabled]="saving() || !formDescripcion().trim()" class="inline-flex h-8 items-center rounded border border-blue-700 bg-blue-600 px-3 text-[13px] font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                {{ saving() ? 'Guardando...' : 'Guardar' }}
              </button>
              <button type="button" (click)="closeCreate()" class="inline-flex h-8 items-center rounded border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50">Descartar</button>
            </div>
          </div>

          <div class="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
              <div class="min-w-0 flex-1">
                <label class="block">
                  <span class="mb-1 block text-[13px] font-medium text-slate-700">Nombre del producto <span class="text-red-500">*</span></span>
                  <input type="text" [ngModel]="formDescripcion()" (ngModelChange)="formDescripcion.set($event)" placeholder="Ej. Laptop HP 15&quot;"
                    class="h-11 w-full border-0 border-b-2 border-slate-300 bg-transparent px-0 text-[28px] font-medium text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-[#714B67]" />
                </label>

                <div class="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                  <label class="inline-flex items-center gap-2 text-[13px] text-slate-700">
                    <input type="radio" name="tipoProducto" [checked]="formTipo() === 'PRODUCTO'" (change)="formTipo.set('PRODUCTO')" class="h-4 w-4 border-slate-300 text-[#714B67] focus:ring-[#714B67]/30" />
                    Producto
                  </label>
                  <label class="inline-flex items-center gap-2 text-[13px] text-slate-700">
                    <input type="radio" name="tipoProducto" [checked]="formTipo() === 'SERVICIO'" (change)="formTipo.set('SERVICIO')" class="h-4 w-4 border-slate-300 text-[#714B67] focus:ring-[#714B67]/30" />
                    Servicio
                  </label>
                  <label class="ml-0 inline-flex items-center gap-2 text-[13px] text-slate-700 sm:ml-4">
                    <input type="checkbox" [ngModel]="formActivo()" (ngModelChange)="formActivo.set($event)" class="h-4 w-4 rounded border-slate-300 text-[#714B67] focus:ring-[#714B67]/30" />
                    Activo
                  </label>
                </div>
              </div>

              <div class="w-full shrink-0 lg:w-[140px]">
                <div class="group relative aspect-square overflow-hidden border border-slate-300 bg-slate-50">
                  @if (formImagenPreview()) {
                    <img [src]="formImagenPreview()" alt="Imagen del producto" class="h-full w-full object-cover" />
                  } @else {
                    <div class="flex h-full w-full flex-col items-center justify-center gap-1 text-slate-400">
                      <svg class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.2"><path stroke-linecap="round" stroke-linejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Zm14.25-12.75h.008v.008h-.008V8.25Z"/></svg>
                      <span class="text-[11px]">Imagen</span>
                    </div>
                  }
                  <label class="absolute inset-0 flex cursor-pointer items-center justify-center bg-slate-900/0 text-transparent transition group-hover:bg-slate-900/35 group-hover:text-white" [class.pointer-events-none]="uploadingImage()">
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="hidden" (change)="onImageSelected($event)" />
                    <span class="rounded bg-white/90 px-2 py-1 text-[11px] font-medium text-slate-800 shadow-sm">{{ uploadingImage() ? 'Subiendo...' : 'Cambiar' }}</span>
                  </label>
                </div>
                @if (formImagenUrl() && !uploadingImage()) {
                  <button type="button" (click)="removeImage()" class="mt-1 w-full text-center text-[12px] text-[#714B67] hover:underline">Quitar imagen</button>
                }
              </div>
            </div>

            <div class="mt-6 border-b border-slate-200">
              <span class="inline-block border-b-2 border-[#714B67] px-1 pb-2 text-[13px] font-medium text-slate-800">Información general</span>
            </div>

            <div class="mt-5 grid gap-x-10 gap-y-4 md:grid-cols-2">
              <div class="space-y-4">
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Código interno</span>
                  <input type="text" [ngModel]="formCodigo()" (ngModelChange)="formCodigo.set($event)" placeholder="SKU / código"
                    class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#714B67]" />
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Código SUNAT</span>
                  <input type="text" [ngModel]="formCodigoSunat()" (ngModelChange)="formCodigoSunat.set($event)" placeholder="Opcional"
                    class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#714B67]" />
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Categoría</span>
                  <select [ngModel]="formCategoriaId()" (ngModelChange)="formCategoriaId.set($event)" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67]">
                    <option value="">Sin categoría</option>
                    @for (c of categorias(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
                  </select>
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Marca</span>
                  <select [ngModel]="formMarcaId()" (ngModelChange)="formMarcaId.set($event)" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67]">
                    <option value="">Sin marca</option>
                    @for (m of marcas(); track m.id) { <option [value]="m.id">{{ m.nombre }}</option> }
                  </select>
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Concepto</span>
                  <select [ngModel]="formConceptoId()" (ngModelChange)="formConceptoId.set($event)" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67]">
                    <option value="">Sin concepto</option>
                    @for (c of conceptos(); track c.id) { <option [value]="c.id">{{ c.codigo }} - {{ c.nombre }}</option> }
                  </select>
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Unidad</span>
                  <select [ngModel]="formUnidadCodigo()" (ngModelChange)="formUnidadCodigo.set($event)" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67]">
                    @for (u of unidades(); track u.codigo) { <option [value]="u.codigo">{{ u.codigo }} - {{ u.nombre }}</option> }
                    @if (!unidades().length) { <option value="NIU">NIU - UNIDAD</option> }
                  </select>
                </label>
              </div>

              <div class="space-y-4">
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Precio de venta</span>
                  <div class="flex items-center gap-2 border-b border-slate-300 focus-within:border-[#714B67]">
                    <span class="text-[13px] text-slate-500">{{ formMoneda() }}</span>
                    <input type="text" inputmode="decimal" [value]="formPrecio()" (input)="formPrecio.set($any($event.target).value)" (blur)="formPrecio.set(formatMoney(formPrecio()))" placeholder="0.00"
                      class="h-8 w-full border-0 bg-transparent px-0 text-[13px] text-slate-800 outline-none placeholder:text-slate-400" />
                  </div>
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Costo</span>
                  <div class="flex items-center gap-2 border-b border-slate-300 focus-within:border-[#714B67]">
                    <span class="text-[13px] text-slate-500">{{ formMoneda() }}</span>
                    <input type="text" inputmode="decimal" [value]="formCosto()" (input)="formCosto.set($any($event.target).value)" (blur)="formCosto.set(formatMoney(formCosto()))" placeholder="0.00"
                      class="h-8 w-full border-0 bg-transparent px-0 text-[13px] text-slate-800 outline-none placeholder:text-slate-400" />
                  </div>
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Moneda</span>
                  <select [ngModel]="formMoneda()" (ngModelChange)="formMoneda.set($event)" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67]">
                    <option value="PEN">PEN - Soles</option>
                    <option value="USD">USD - Dólares</option>
                  </select>
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Afectación IGV</span>
                  <select [ngModel]="formAfectacionIgv()" (ngModelChange)="formAfectacionIgv.set($event)" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67]">
                    <option value="GRAVADO">Gravado</option>
                    <option value="EXONERADO">Exonerado</option>
                    <option value="INAFECTO">Inafecto</option>
                    <option value="EXPORTACION">Exportación</option>
                    <option value="GRATUITO">Gratuito</option>
                  </select>
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Peso (kg)</span>
                  <input type="text" inputmode="decimal" [value]="formPeso()" (input)="formPeso.set($any($event.target).value)" placeholder="Opcional"
                    class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#714B67]" />
                </label>
                <div class="grid grid-cols-[160px_minmax(0,1fr)] items-start gap-3 pt-1">
                  <span class="pt-0.5 text-[13px] text-slate-700">Opciones</span>
                  <div class="space-y-2.5">
                    <label class="flex items-center gap-2 text-[13px] text-slate-700">
                      <input type="checkbox" [ngModel]="formPrecioIncluyeIgv()" (ngModelChange)="formPrecioIncluyeIgv.set($event)" class="h-4 w-4 rounded border-slate-300 text-[#714B67] focus:ring-[#714B67]/30" />
                      Precio incluye IGV
                    </label>
                    <label class="flex items-center gap-2 text-[13px] text-slate-700">
                      <input type="checkbox" [ngModel]="formControlaStock()" (ngModelChange)="formControlaStock.set($event)" class="h-4 w-4 rounded border-slate-300 text-[#714B67] focus:ring-[#714B67]/30" />
                      Controla stock
                    </label>
                  </div>
                </div>
              </div>
            </div>

            @if (createError()) {
              <p class="m-0 mt-5 rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ createError() }}</p>
            }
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
  readonly tipoFilter = signal<'PRODUCTO' | 'SERVICIO'>('PRODUCTO');

  readonly contextMenu = signal<{ x: number; y: number; producto: Producto } | null>(null);
  readonly editingProducto = signal<Producto | null>(null);

  readonly showCreate = signal(false);
  readonly saving = signal(false);
  readonly createError = signal('');
  readonly importing = signal(false);
  readonly importResult = signal('');
  readonly activosCount = signal(0);
  readonly inactivosCount = signal(0);
  readonly valorizacionTotal = signal(0);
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
  readonly formTipo = signal<'PRODUCTO' | 'SERVICIO'>('PRODUCTO');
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
    const filter: ProductoFilter = { page: this.page(), limit: this.limit, tipo: this.tipoFilter() };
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
        this.loadStats();
      },
      error: () => { this.productos.set([]); this.total.set(0); this.lastPage.set(1); this.loading.set(false); },
    });
  }

  private loadStats(): void {
    const base: ProductoFilter = { tipo: this.tipoFilter() };
    const q = this.search().trim();
    if (q) base.search = q;
    if (this.categoriaId()) base.categoria_id = this.categoriaId();
    this.productoApi.list({ ...base, page: 1, limit: 1, activo: true }).subscribe({
      next: (res) => this.activosCount.set(res.meta.total),
      error: () => this.activosCount.set(0),
    });
    this.productoApi.list({ ...base, page: 1, limit: 1, activo: false }).subscribe({
      next: (res) => this.inactivosCount.set(res.meta.total),
      error: () => this.inactivosCount.set(0),
    });
    // Sin endpoint de totales en backend: valorización estimada con la vista actual.
    this.valorizacionTotal.set(this.productos().reduce((acc, p) => acc + ((+p.precio_venta!) || 0), 0));
  }

  onSearchChange(value: string): void { this.search.set(value); if (this.searchTimer) clearTimeout(this.searchTimer); this.searchTimer = setTimeout(() => { this.page.set(1); this.load(); }, 300); }
  onCategoriaChange(value: string): void { this.categoriaId.set(value); this.page.set(1); this.load(); }
  onActivoChange(value: 'todos' | 'true' | 'false'): void { this.activoFilter.set(value); this.page.set(1); this.load(); }
  setTipoFilter(tipo: 'PRODUCTO' | 'SERVICIO'): void { if (this.tipoFilter() === tipo) return; this.tipoFilter.set(tipo); this.page.set(1); this.load(); }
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
    this.editingProducto.set(null);
    this.formDescripcion.set(''); this.formCodigo.set(''); this.formCodigoSunat.set('');
    this.formImagenUrl.set(''); this.formImagenPreview.set(''); this.uploadingImage.set(false);
    this.formCategoriaId.set(''); this.formMarcaId.set(''); this.formConceptoId.set('');
    this.formUnidadCodigo.set(this.unidades()[0]?.codigo ?? 'NIU');
    this.formTipo.set(this.tipoFilter()); this.formMoneda.set('PEN');
    this.formPrecio.set(''); this.formCosto.set(''); this.formPeso.set('');
    this.formAfectacionIgv.set('GRAVADO'); this.formPrecioIncluyeIgv.set(true);
    this.formControlaStock.set(false); this.formActivo.set(true);
    this.createError.set(''); this.showCreate.set(true);
    if (!this.categorias().length) this.loadCategorias();
    if (!this.marcas().length) this.loadMarcas();
    if (!this.unidades().length) this.loadUnidades();
    if (!this.conceptos().length) this.loadConceptos();
  }
  closeCreate(): void { if (!this.saving()) { this.showCreate.set(false); this.editingProducto.set(null); } }

  openContextMenu(event: MouseEvent, producto: Producto): void {
    event.preventDefault();
    const menuW = 200;
    const menuH = 96;
    const x = Math.min(event.clientX, window.innerWidth - menuW - 8);
    const y = Math.min(event.clientY, window.innerHeight - menuH - 8);
    this.contextMenu.set({ x, y, producto });
  }
  closeContextMenu(): void { this.contextMenu.set(null); }

  @HostListener('document:click')
  onDocumentClick(): void { this.closeContextMenu(); }
  @HostListener('window:scroll')
  onWindowScroll(): void { this.closeContextMenu(); }
  @HostListener('window:resize')
  onWindowResize(): void { this.closeContextMenu(); }
  @HostListener('document:keydown.escape')
  onEscape(): void { this.closeContextMenu(); }

  async onImportFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.importing.set(true);
    this.importResult.set('');
    this.createError.set('');
    try {
      const rows = await this.readImportRows(file);
      if (rows.length < 2) throw new Error('El archivo no tiene datos.');
      const headers = rows[0].map((h) => this.norm(h));
      const items = rows.slice(1).filter((r) => r.some((c) => String(c ?? '').trim() !== ''));
      if (!items.length) throw new Error('El archivo no tiene filas para importar.');

      let ok = 0;
      let fail = 0;
      for (const row of items) {
        const raw = (name: string) => {
          const i = headers.indexOf(this.norm(name));
          return i >= 0 ? String(row[i] ?? '').trim() : '';
        };
        const rawAny = (...names: string[]) => {
          for (const n of names) { const v = raw(n); if (v) return v; }
          return '';
        };
        const descripcion = rawAny('descripcion', 'nombre', 'producto', 'servicio', 'name');
        if (!descripcion) { fail++; continue; }
        const tipoRaw = rawAny('tipo', 'type').toUpperCase();
        const tipo = tipoRaw === 'SERVICIO' ? 'SERVICIO' : tipoRaw === 'PRODUCTO' ? 'PRODUCTO' : this.tipoFilter();
        const monedaRaw = rawAny('moneda', 'currency').toUpperCase();
        const payload = {
          descripcion,
          codigo: rawAny('codigo', 'sku', 'cod') || undefined,
          codigo_sunat: rawAny('codigo_sunat', 'cod_sunat', 'sunat') || undefined,
          unidad_codigo: rawAny('unidad', 'unidad_codigo', 'und') || 'NIU',
          tipo: tipo as 'PRODUCTO' | 'SERVICIO',
          moneda: (monedaRaw === 'USD' ? 'USD' : 'PEN') as 'PEN' | 'USD',
          precio_venta: this.num(rawAny('precio_venta', 'precio', 'price', 'pvp')),
          costo: this.num(rawAny('costo', 'cost')),
          afecta_igv: undefined,
          afectacion_igv: rawAny('afectacion_igv', 'igv') || 'GRAVADO',
          precio_incluye_igv: this.parseBool(rawAny('precio_incluye_igv', 'incluye_igv'), true),
          controla_stock: this.parseBool(rawAny('controla_stock', 'stock_control'), false),
          activo: this.parseBool(rawAny('activo', 'estado'), true),
        };
        try {
          await new Promise<void>((resolve, reject) => {
            this.productoApi.create(payload).subscribe({ next: () => resolve(), error: (e) => reject(e) });
          });
          ok++;
        } catch {
          fail++;
        }
      }
      this.importResult.set(`Importados: ${ok}${fail ? ` · Errores: ${fail}` : ''}`);
      this.page.set(1);
      this.load();
    } catch (e: any) {
      this.importResult.set(e?.message || 'No se pudo importar el archivo.');
    } finally {
      this.importing.set(false);
    }
  }

  private async readImportRows(file: File): Promise<string[][]> {
    const name = file.name.toLowerCase();
    const isExcel = name.endsWith('.xlsx') || name.endsWith('.xls');
    if (isExcel) {
      const XLSX = await import('xlsx');
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const sheetName = wb.SheetNames[0];
      if (!sheetName) return [];
      const sheet = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false }) as unknown[][];
      return rows.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '')) : []));
    }
    const text = await file.text();
    return this.parseCsv(text);
  }

  private parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cur = '';
    let inQuotes = false;
    const src = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const firstLine = src.split('\n').find((l) => l.trim().length) || '';
    const comma = (firstLine.match(/,/g) || []).length;
    const semi = (firstLine.match(/;/g) || []).length;
    const delim = semi > comma ? ';' : ',';
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      const next = src[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') { cur += '"'; i++; }
        else if (ch === '"') { inQuotes = false; }
        else { cur += ch; }
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === delim) { row.push(cur); cur = ''; }
        else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
        else { cur += ch; }
      }
    }
    if (cur.length || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  private norm(v: string): string {
    return (v || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_');
  }

  private parseBool(v: string, def: boolean): boolean {
    const s = this.norm(v);
    if (!s) return def;
    if (['1', 'si', 's', 'true', 'activo', 'yes', 'y'].includes(s)) return true;
    if (['0', 'no', 'n', 'false', 'inactivo'].includes(s)) return false;
    return def;
  }

  editProducto(producto: Producto): void {
    this.editingProducto.set(producto);
    this.formDescripcion.set(producto.descripcion ?? '');
    this.formCodigo.set(producto.codigo ?? '');
    this.formCodigoSunat.set(producto.codigo_sunat ?? '');
    this.formImagenUrl.set(producto.imagen_url ?? '');
    this.formImagenPreview.set(this.resolveImageUrl(producto.imagen_url));
    this.uploadingImage.set(false);
    this.formCategoriaId.set(producto.categoria_id ? String(producto.categoria_id) : '');
    this.formMarcaId.set(producto.marca_id ? String(producto.marca_id) : '');
    this.formConceptoId.set(producto.producto_concepto_id ? String(producto.producto_concepto_id) : '');
    this.formUnidadCodigo.set(producto.unidad_codigo || 'NIU');
    this.formTipo.set(producto.tipo || 'PRODUCTO');
    this.formMoneda.set((producto.moneda as 'PEN' | 'USD') || 'PEN');
    this.formPrecio.set(producto.precio_venta != null && producto.precio_venta !== '' ? Number(producto.precio_venta).toFixed(2) : '');
    this.formCosto.set(producto.costo != null && producto.costo !== '' ? Number(producto.costo).toFixed(2) : '');
    this.formPeso.set(producto.peso != null && producto.peso !== '' ? String(producto.peso) : '');
    this.formAfectacionIgv.set(producto.afectacion_igv || 'GRAVADO');
    this.formPrecioIncluyeIgv.set(!!producto.precio_incluye_igv);
    this.formControlaStock.set(!!producto.controla_stock);
    this.formActivo.set(!!producto.activo);
    this.createError.set('');
    this.closeContextMenu();
    this.showCreate.set(true);
  }

  toggleActivo(producto: Producto): void {
    const next = !producto.activo;
    this.closeContextMenu();
    this.productoApi.update(producto.id, { activo: next }).subscribe({
      next: () => this.load(),
      error: () => { this.createError.set('No se pudo actualizar el estado.'); this.showCreate.set(false); },
    });
  }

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
    const payload = {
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
    };
    const editing = this.editingProducto();
    const req = editing ? this.productoApi.update(editing.id, payload) : this.productoApi.create(payload);
    req.subscribe({
      next: () => { this.saving.set(false); this.showCreate.set(false); this.editingProducto.set(null); this.page.set(1); this.load(); },
      error: (err) => { this.saving.set(false); this.createError.set(err?.error?.message || err?.error?.error || (editing ? 'No se pudo actualizar el producto.' : 'No se pudo crear el producto.')); },
    });
  }
}