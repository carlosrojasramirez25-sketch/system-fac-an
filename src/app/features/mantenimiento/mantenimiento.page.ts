import { Component, computed, inject, signal } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CategoriaApi } from '../../core/categorias/categoria.api';
import { MarcaApi } from '../../core/marcas/marca.api';
import { UnidadApi } from '../../core/unidades/unidad.api';
import { MetodoPagoApi } from '../../core/metodos-pago/metodo-pago.api';
import { BancoApi } from '../../core/bancos/banco.api';
import { BilleteraDigitalApi } from '../../core/billeteras-digitales/billetera-digital.api';
import { TipoCambioApi } from '../../core/tipos-cambio/tipo-cambio.api';
import { ProductoConceptoApi } from '../../core/producto-conceptos/producto-concepto.api';
import { TipoDocumentoApi } from '../../core/catalogos/tipo-documento.api';

type TabKey = 'categorias' | 'marcas' | 'unidades' | 'producto-conceptos' | 'metodos-pago' | 'bancos' | 'billeteras-digitales' | 'tipos-cambio' | 'tipos-documento';
type GroupKey = 'catalogo-productos' | 'pagos' | 'otros';
type AnyRow = Record<string, any>;

@Component({
  selector: 'app-mantenimiento-page',
  imports: [FormsModule, SlicePipe],
  template: `
    <div class="space-y-4">
      <section class="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-4 px-5 py-5">
          <div class="flex items-start gap-3">
            <div class="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#714B67]/10 text-[#714B67]">
              <svg viewBox="0 0 24 24" fill="none" class="h-[18px] w-[18px]" aria-hidden="true"><path [attr.d]="iconPath('pi pi-cog')" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </div>
            <div>
              <h1 class="m-0 text-xl font-semibold tracking-[-0.01em] text-slate-900">Mantenimiento</h1>
              <p class="mt-1 m-0 text-[13px] text-slate-500">Configura los catálogos base que usa el sistema en sus formularios.</p>
            </div>
          </div>
          <div class="flex items-center gap-2 text-[12px] text-slate-500">
            <span class="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 font-medium text-slate-600"><svg viewBox="0 0 24 24" fill="none" class="h-3.5 w-3.5" aria-hidden="true"><path [attr.d]="iconPath('pi pi-database')" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>{{ tabs.length }} módulos</span>
          </div>
        </div>
      </section>

      @if (msg()) { <div class="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-700">{{ msg() }}</div> }
      @if (error()) { <div class="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] text-red-700">{{ error() }}</div> }

      <div class="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside class="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden self-start">
          <div class="border-b border-slate-100 px-4 py-3">
            <p class="m-0 text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-500">Catálogos</p>
          </div>
          <div class="max-h-[70vh] overflow-auto p-2 space-y-3">
            @for (group of groups; track group.key) {
              <div>
                <div class="flex items-center gap-2 px-2 pb-1.5 pt-1">
                  <span class="grid h-5 w-5 place-items-center rounded text-slate-400">
                    <svg viewBox="0 0 24 24" fill="none" class="h-3.5 w-3.5" aria-hidden="true"><path [attr.d]="iconPath(group.icon)" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  </span>
                  <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-400">{{ group.label }}</p>
                </div>
                <div class="space-y-1">
                  @for (t of group.items; track t.key) {
                    <button type="button" (click)="openModule(t.key)"
                      class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition"
                      [class]="activeTab() === t.key ? 'bg-[#714B67]/[0.08] text-[#714B67] ring-1 ring-[#714B67]/15' : 'text-slate-700 hover:bg-slate-50'">
                      <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg" [class]="activeTab() === t.key ? 'bg-[#714B67] text-white shadow-sm' : 'bg-[#714B67]/[0.08] text-[#714B67]'">
                        <svg viewBox="0 0 24 24" fill="none" class="h-[18px] w-[18px]" aria-hidden="true"><path [attr.d]="iconPath(t.icon)" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                      </span>
                      <span class="min-w-0 flex-1">
                        <span class="block truncate text-[13px] font-medium" [class]="activeTab() === t.key ? 'text-[#5f3f56]' : 'text-slate-800'">{{ t.label }}</span>
                        <span class="block truncate text-[11px]" [class]="activeTab() === t.key ? 'text-[#714B67]/70' : 'text-slate-400'">
                          @if (t.key === 'tipos-cambio') { {{ countFor(t.key) }} registros } @else { {{ activeCountFor(t.key) }} activos }
                        </span>
                      </span>
                      <span class="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold" [class]="activeTab() === t.key ? 'bg-white/80 text-[#714B67]' : 'bg-slate-100 text-slate-500'">{{ countFor(t.key) }}</span>
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        </aside>

        <section class="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
            <div class="flex items-start gap-3 min-w-0">
              <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#714B67]/10 text-[#714B67]">
                <svg viewBox="0 0 24 24" fill="none" class="h-4 w-4" aria-hidden="true"><path [attr.d]="iconPath(currentIcon())" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="m-0 text-base font-semibold text-slate-900">{{ currentLabel() }}</h2>
                  <span class="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{{ filtered().length }} registros</span>
                </div>
                <p class="m-0 mt-1 text-[13px] text-slate-500">{{ currentDesc() }}</p>
              </div>
            </div>
            <button type="button" (click)="openCreate()" class="inline-flex h-9 items-center gap-2 rounded-lg bg-[#714B67] px-3.5 text-[13px] font-medium text-white hover:bg-[#5f3f56] shrink-0">
              <svg viewBox="0 0 24 24" fill="none" class="h-3.5 w-3.5" aria-hidden="true"><path [attr.d]="iconPath('pi pi-plus')" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg> Nuevo
            </button>
          </div>

          <div class="border-b border-slate-100 bg-slate-50/60 px-5 py-3">
            <div class="flex flex-wrap items-center gap-3">
              <div class="relative min-w-[220px] flex-1 max-w-md">
                <svg viewBox="0 0 24 24" fill="none" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true"><path [attr.d]="iconPath('pi pi-search')" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <input [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Buscar en {{ currentLabel().toLowerCase() }}..."
                  class="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
              </div>
              @if (activeTab() !== 'tipos-cambio') {
                <div class="inline-flex rounded-lg border border-slate-200 bg-white p-1">
                  @for (f of statusFilters; track f.value) {
                    <button type="button" (click)="statusFilter.set(f.value)"
                      class="rounded-md px-3 py-1.5 text-[12px] font-medium transition"
                      [class]="statusFilter() === f.value ? 'bg-[#714B67]/10 text-[#714B67]' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'">
                      {{ f.label }}
                    </button>
                  }
                </div>
              }
              <div class="ml-auto hidden sm:flex items-center gap-2 text-[12px] text-slate-500">
                @if (activeTab() !== 'tipos-cambio') {
                  <span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-emerald-500"></span>{{ activeCountFor(activeTab()) }} activos</span>
                } @else {
                  <span>Historial por fecha</span>
                }
              </div>
            </div>
          </div>

          <div class="p-4 sm:p-5">
            @if (loading()) {
              <div class="space-y-2">
                @for (i of [1,2,3,4,5,6]; track i) { <div class="h-12 animate-pulse rounded-lg bg-slate-100"></div> }
              </div>
            } @else {
              <div class="overflow-auto rounded-xl border border-slate-200">
                <table class="min-w-full text-left text-[13px]">
                  <thead class="bg-slate-50 text-slate-600">
                    <tr>
                      @if (activeTab() === 'unidades' || activeTab() === 'producto-conceptos' || activeTab() === 'tipos-documento') { <th class="px-4 py-3 font-semibold whitespace-nowrap">Código</th> }
                      @if (activeTab() === 'tipos-cambio') {
                        <th class="px-4 py-3 font-semibold">Fecha</th>
                        <th class="px-4 py-3 font-semibold">Compra</th>
                        <th class="px-4 py-3 font-semibold">Venta</th>
                      } @else if (activeTab() === 'tipos-documento') {
                        <th class="px-4 py-3 font-semibold">Descripción</th>
                        <th class="px-4 py-3 font-semibold">Sigla</th>
                        <th class="px-4 py-3 font-semibold">SUNAT</th>
                        <th class="px-4 py-3 font-semibold">Estado</th>
                        <th class="px-4 py-3 font-semibold">Disponible</th>
                      } @else {
                        <th class="px-4 py-3 font-semibold">Nombre</th>
                        <th class="px-4 py-3 font-semibold">Estado</th>
                        <th class="px-4 py-3 font-semibold">Disponible</th>
                      }
                      <th class="px-4 py-3 font-semibold text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 bg-white">
                    @for (row of filtered(); track rowKey(row)) {
                      <tr class="hover:bg-slate-50/70 transition-colors">
                        @if (activeTab() === 'unidades' || activeTab() === 'producto-conceptos' || activeTab() === 'tipos-documento') { <td class="px-4 py-3 font-medium text-slate-800 whitespace-nowrap"><span class="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[12px] text-slate-700">{{ row['codigo'] }}</span></td> }
                        @if (activeTab() === 'tipos-cambio') {
                          <td class="px-4 py-3 font-medium text-slate-800">{{ row['fecha'] | slice:0:10 }}</td>
                          <td class="px-4 py-3 text-slate-700">S/ {{ row['compra'] }}</td>
                          <td class="px-4 py-3 text-slate-700">S/ {{ row['venta'] }}</td>
                        } @else if (activeTab() === 'tipos-documento') {
                          <td class="px-4 py-3 font-medium text-slate-800">{{ row['descripcion'] }}</td>
                          <td class="px-4 py-3 text-slate-700">{{ row['sigla'] || '-' }}</td>
                          <td class="px-4 py-3 text-slate-700">{{ row['codigo_sunat'] || '-' }}</td>
                          <td class="px-4 py-3">
                            <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold" [class]="row['activo'] ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'">
                              <span class="h-1.5 w-1.5 rounded-full" [class]="row['activo'] ? 'bg-emerald-500' : 'bg-slate-400'"></span>
                              {{ row['activo'] ? 'Activo' : 'Inactivo' }}
                            </span>
                          </td>
                          <td class="px-4 py-3">
                            <button type="button" (click)="toggleActive(row)" [disabled]="savingRowId() === rowKey(row)" class="relative inline-flex h-6 w-11 items-center rounded-full transition disabled:opacity-60" [class]="row['activo'] ? 'bg-emerald-500' : 'bg-slate-300'" [attr.aria-label]="row['activo'] ? 'Desactivar' : 'Activar'">
                              <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition" [class]="row['activo'] ? 'translate-x-6' : 'translate-x-1'"></span>
                            </button>
                          </td>
                        } @else {
                          <td class="px-4 py-3">
                            <p class="m-0 font-medium text-slate-800">{{ row['nombre'] }}</p>
                            @if (activeTab() !== 'unidades' && activeTab() !== 'producto-conceptos') { <p class="m-0 mt-0.5 text-[11px] text-slate-400">ID {{ row['id'] }}</p> }
                            @if (activeTab() === 'producto-conceptos') { <p class="m-0 mt-0.5 text-[11px] text-slate-400">Código {{ row['codigo'] }}</p> }
                          </td>
                          <td class="px-4 py-3">
                            <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold" [class]="row['activo'] ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'">
                              <span class="h-1.5 w-1.5 rounded-full" [class]="row['activo'] ? 'bg-emerald-500' : 'bg-slate-400'"></span>
                              {{ row['activo'] ? 'Activo' : 'Inactivo' }}
                            </span>
                          </td>
                          <td class="px-4 py-3">
                            <button type="button" (click)="toggleActive(row)" [disabled]="savingRowId() === rowKey(row)" class="relative inline-flex h-6 w-11 items-center rounded-full transition disabled:opacity-60" [class]="row['activo'] ? 'bg-emerald-500' : 'bg-slate-300'" [attr.aria-label]="row['activo'] ? 'Desactivar' : 'Activar'">
                              <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition" [class]="row['activo'] ? 'translate-x-6' : 'translate-x-1'"></span>
                            </button>
                          </td>
                        }
                        <td class="px-4 py-3">
                          <div class="flex items-center justify-end gap-2">
                            <button type="button" (click)="openEdit(row)" class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300">
                              <svg viewBox="0 0 24 24" fill="none" class="h-3.5 w-3.5" aria-hidden="true"><path [attr.d]="iconPath('pi pi-pencil')" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Editar
                            </button>
                          </div>
                        </td>
                      </tr>
                    } @empty {
                      <tr>
                        <td class="px-4 py-14 text-center" [attr.colspan]="activeTab()==='tipos-cambio'?4:(activeTab()==='tipos-documento'?6:(activeTab()==='unidades'||activeTab()==='producto-conceptos'?5:4))">
                          <div class="mx-auto max-w-sm">
                            <div class="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-400"><svg viewBox="0 0 24 24" fill="none" class="h-5 w-5" aria-hidden="true"><path [attr.d]="iconPath('pi pi-inbox')" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
                            <p class="m-0 text-[13px] font-medium text-slate-700">No hay registros para mostrar</p>
                            <p class="m-0 mt-1 text-[12px] text-slate-500">Crea un nuevo registro o ajusta los filtros de búsqueda.</p>
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </section>
      </div>

      @if (formModalOpen()) {
        <div class="fixed inset-0 z-[60] grid place-items-center bg-slate-950/45 p-4" (click)="closeFormModal()">
          <div class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl" (click)="$event.stopPropagation()">
            <div class="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
              <div>
                <h2 class="m-0 text-base font-semibold text-slate-900">{{ editing() ? 'Editar registro' : 'Nuevo registro' }}</h2>
                <p class="m-0 mt-1 text-[13px] text-slate-500">{{ currentLabel() }}</p>
              </div>
              <button type="button" (click)="closeFormModal()" class="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <svg viewBox="0 0 24 24" fill="none" class="h-4 w-4" aria-hidden="true"><path [attr.d]="iconPath('pi pi-times')" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
              </button>
            </div>
            <div class="space-y-4 px-5 py-5">
              @if (activeTab() === 'unidades' || activeTab() === 'producto-conceptos' || activeTab() === 'tipos-documento') {
                <label class="block text-[13px] font-medium text-slate-700">Código
                  <input [(ngModel)]="form['codigo']" [disabled]="!!editing()" maxlength="20" placeholder="Código"
                    class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 disabled:bg-slate-100" />
                </label>
              }
              @if (activeTab() === 'tipos-cambio') {
                <label class="block text-[13px] font-medium text-slate-700">Fecha
                  <input type="date" [(ngModel)]="form['fecha']" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                </label>
                <div class="grid gap-4 sm:grid-cols-2">
                  <label class="block text-[13px] font-medium text-slate-700">Compra
                    <input type="number" step="0.001" [(ngModel)]="form['compra']" placeholder="0.000" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                  </label>
                  <label class="block text-[13px] font-medium text-slate-700">Venta
                    <input type="number" step="0.001" [(ngModel)]="form['venta']" placeholder="0.000" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                  </label>
                </div>
              } @else if (activeTab() === 'tipos-documento') {
                <label class="block text-[13px] font-medium text-slate-700">Descripción
                  <input [(ngModel)]="form['descripcion']" placeholder="Ej. FACTURA" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                </label>
                <div class="grid gap-4 sm:grid-cols-2">
                  <label class="block text-[13px] font-medium text-slate-700">Sigla
                    <input [(ngModel)]="form['sigla']" placeholder="F" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                  </label>
                  <label class="block text-[13px] font-medium text-slate-700">Código SUNAT
                    <input [(ngModel)]="form['codigo_sunat']" placeholder="01" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                  </label>
                </div>
                <label class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-[13px] text-slate-700">
                  <input type="checkbox" [(ngModel)]="form['activo']" class="h-4 w-4 rounded border-slate-300 text-[#714B67]" />
                  <span><span class="block font-medium text-slate-800">Registro activo</span><span class="block text-[12px] text-slate-500">Si lo desactivas, no aparecerá en formularios.</span></span>
                </label>
              } @else {
                <label class="block text-[13px] font-medium text-slate-700">Nombre
                  <input [(ngModel)]="form['nombre']" placeholder="Ingresa un nombre" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                </label>
                <label class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-[13px] text-slate-700">
                  <input type="checkbox" [(ngModel)]="form['activo']" class="h-4 w-4 rounded border-slate-300 text-[#714B67]" />
                  <span>
                    <span class="block font-medium text-slate-800">Registro activo</span>
                    <span class="block text-[12px] text-slate-500">Si lo desactivas, no aparecerá en formularios pero seguirá disponible aquí.</span>
                  </span>
                </label>
              }
              @if (formError()) { <div class="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700">{{ formError() }}</div> }
            </div>
            <div class="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button type="button" (click)="closeFormModal()" class="h-10 rounded-lg border border-slate-300 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Cancelar</button>
              <button type="button" (click)="save()" [disabled]="saving()" class="inline-flex h-10 items-center gap-2 rounded-lg bg-[#714B67] px-4 text-[13px] font-medium text-white hover:bg-[#5f3f56] disabled:opacity-60">
                @if (saving()) { <span class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> } @else { <svg viewBox="0 0 24 24" fill="none" class="h-4 w-4" aria-hidden="true"><path [attr.d]="iconPath('pi pi-check')" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> }
                {{ saving() ? 'Guardando...' : 'Guardar' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class MantenimientoPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly categoriaApi = inject(CategoriaApi);
  private readonly marcaApi = inject(MarcaApi);
  private readonly unidadApi = inject(UnidadApi);
  private readonly metodoPagoApi = inject(MetodoPagoApi);
  private readonly bancoApi = inject(BancoApi);
  private readonly billeteraApi = inject(BilleteraDigitalApi);
  private readonly tipoCambioApi = inject(TipoCambioApi);
  private readonly productoConceptoApi = inject(ProductoConceptoApi);
  private readonly tipoDocumentoApi = inject(TipoDocumentoApi);

  readonly tabs: { key: TabKey; label: string; icon: string; desc: string; group: GroupKey }[] = [
    { key: 'categorias', label: 'Categorías', icon: 'pi pi-tags', desc: 'Organiza los productos por categoría.', group: 'catalogo-productos' },
    { key: 'marcas', label: 'Marcas', icon: 'pi pi-bookmark', desc: 'Gestiona marcas comerciales.', group: 'catalogo-productos' },
    { key: 'unidades', label: 'Unidades', icon: 'pi pi-box', desc: 'Unidades de medida para productos.', group: 'catalogo-productos' },
    { key: 'producto-conceptos', label: 'Conceptos', icon: 'pi pi-list', desc: 'Conceptos/tipos para clasificar productos.', group: 'catalogo-productos' },
    { key: 'metodos-pago', label: 'Métodos de pago', icon: 'pi pi-credit-card', desc: 'Formas de pago disponibles.', group: 'pagos' },
    { key: 'bancos', label: 'Bancos', icon: 'pi pi-building-columns', desc: 'Entidades bancarias.', group: 'pagos' },
    { key: 'billeteras-digitales', label: 'Billeteras digitales', icon: 'pi pi-mobile', desc: 'Yape, Plin y otras billeteras.', group: 'pagos' },
    { key: 'tipos-cambio', label: 'Tipos de cambio', icon: 'pi pi-dollar', desc: 'Compra y venta por fecha.', group: 'otros' },
    { key: 'tipos-documento', label: 'Tipos de documento', icon: 'pi pi-file', desc: 'Documentos SUNAT/operativos configurados.', group: 'otros' },
  ];
  readonly groups: { key: GroupKey; label: string; desc: string; icon: string; items: { key: TabKey; label: string; icon: string; desc: string; group: GroupKey }[] }[] = [
    { key: 'catalogo-productos', label: 'Catálogo de productos', desc: 'Define la estructura base para registrar productos.', icon: 'pi pi-box', items: this.tabs.filter(t => t.group === 'catalogo-productos') },
    { key: 'pagos', label: 'Pagos y finanzas', desc: 'Configura medios de cobro y entidades financieras.', icon: 'pi pi-wallet', items: this.tabs.filter(t => t.group === 'pagos') },
    { key: 'otros', label: 'Otros catálogos', desc: 'Parámetros complementarios del sistema.', icon: 'pi pi-sliders-h', items: this.tabs.filter(t => t.group === 'otros') },
  ];
  readonly statusFilters: { value: 'todos' | 'activos' | 'inactivos'; label: string }[] = [
    { value: 'todos', label: 'Todos' }, { value: 'activos', label: 'Activos' }, { value: 'inactivos', label: 'Inactivos' },
  ];

  readonly activeTab = signal<TabKey>('categorias');
  readonly rows = signal<AnyRow[]>([]);
  readonly counts = signal<Record<string, { total: number; activos: number }>>({});
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly savingRowId = signal<string | null>(null);
  readonly formModalOpen = signal(false);
  readonly editing = signal<AnyRow | null>(null);
  readonly search = signal('');
  readonly statusFilter = signal<'todos' | 'activos' | 'inactivos'>('todos');
  readonly msg = signal('');
  readonly error = signal('');
  readonly formError = signal('');
  form: AnyRow = this.emptyForm();

  readonly currentLabel = computed(() => this.tabs.find(t => t.key === this.activeTab())?.label ?? '');
  readonly currentDesc = computed(() => this.tabs.find(t => t.key === this.activeTab())?.desc ?? '');
  readonly currentIcon = computed(() => this.tabs.find(t => t.key === this.activeTab())?.icon ?? 'pi pi-folder');

  readonly iconPaths: Record<string, string> = {
    'pi pi-cog': 'M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    'pi pi-tags': 'M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z M6 6h.008v.008H6V6Z',
    'pi pi-bookmark': 'M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z',
    'pi pi-box': 'm20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z',
    'pi pi-list': 'M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z',
    'pi pi-credit-card': 'M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z',
    'pi pi-building-columns': 'M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75Z',
    'pi pi-mobile': 'M10.5 1.5H8.25A2.25 2.25 0 0 0 6 3.75v16.5a2.25 2.25 0 0 0 2.25 2.25h7.5A2.25 2.25 0 0 0 18 20.25V3.75a2.25 2.25 0 0 0-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3',
    'pi pi-dollar': 'M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    'pi pi-file': 'M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z',
    'pi pi-wallet': 'M21 12a2.25 2.25 0 0 0-2.25-2.25H15a3 3 0 1 1-6 0H5.25A2.25 2.25 0 0 0 3 12m18 0v6a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 9m18 0V6a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 6v3',
    'pi pi-sliders-h': 'M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75',
    'pi pi-database': 'M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125',
    'pi pi-folder': 'M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z',
    'pi pi-search': 'm21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z',
    'pi pi-plus': 'M12 4.5v15m7.5-7.5h-15',
    'pi pi-pencil': 'm16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10',
    'pi pi-times': 'M6 18 18 6M6 6l12 12',
    'pi pi-check': 'm4.5 12.75 6 6 9-13.5',
    'pi pi-inbox': 'M2.25 13.5h3.86a2.25 2.25 0 0 1 2.012 1.244l.256.512a2.25 2.25 0 0 0 2.013 1.244h3.218a2.25 2.25 0 0 0 2.013-1.244l.256-.512a2.25 2.25 0 0 1 2.013-1.244h3.859m-19.5.338V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18v-4.162c0-.224-.034-.447-.1-.661L19.24 5.338a2.25 2.25 0 0 0-2.15-1.588H6.911a2.25 2.25 0 0 0-2.15 1.588L2.35 13.177a2.25 2.25 0 0 0-.1.661Z',
  };

  iconPath(key: string): string {
    return this.iconPaths[key] ?? this.iconPaths['pi pi-folder'];
  }
  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    let list = this.rows();
    if (this.activeTab() !== 'tipos-cambio') {
      if (this.statusFilter() === 'activos') list = list.filter(r => !!r['activo']);
      if (this.statusFilter() === 'inactivos') list = list.filter(r => !r['activo']);
    }
    if (!q) return list;
    return list.filter(r => Object.values(r).some(v => String(v ?? '').toLowerCase().includes(q)));
  });

  constructor() {
    this.refreshCounts();
    this.route.queryParamMap.subscribe(p => {
      const t = (p.get('tab') as TabKey) || '';
      if (t && this.tabs.some(x => x.key === t)) this.activeTab.set(t);
      else this.activeTab.set('categorias');
      this.load(this.activeTab());
    });
  }

  countFor(key: TabKey) { return this.counts()[key]?.total ?? 0; }
  activeCountFor(key: TabKey) { return this.counts()[key]?.activos ?? 0; }
  rowKey(row: AnyRow) { return String(row['id'] ?? row['codigo'] ?? row['fecha']); }
  emptyForm(): AnyRow { return { codigo: '', nombre: '', descripcion: '', sigla: '', codigo_sunat: '', activo: true, fecha: new Date().toISOString().slice(0, 10), compra: 0, venta: 0 }; }

  openModule(tab: TabKey) {
    if (this.activeTab() === tab) return;
    this.search.set(''); this.statusFilter.set('todos'); this.error.set(''); this.msg.set('');
    this.router.navigate([], { relativeTo: this.route, queryParams: { tab } });
  }
  openCreate() { this.editing.set(null); this.form = this.emptyForm(); this.formError.set(''); this.formModalOpen.set(true); }
  openEdit(row: AnyRow) { this.editing.set(row); this.form = { ...this.emptyForm(), ...row, fecha: String(row['fecha'] ?? '').slice(0, 10) }; this.formError.set(''); this.formModalOpen.set(true); }
  closeFormModal() { if (this.saving()) return; this.formModalOpen.set(false); }

  private apiFor(tab: TabKey): any {
    switch (tab) {
      case 'categorias': return this.categoriaApi;
      case 'marcas': return this.marcaApi;
      case 'unidades': return this.unidadApi;
      case 'producto-conceptos': return this.productoConceptoApi;
      case 'metodos-pago': return this.metodoPagoApi;
      case 'bancos': return this.bancoApi;
      case 'billeteras-digitales': return this.billeteraApi;
      case 'tipos-cambio': return this.tipoCambioApi;
      case 'tipos-documento': return this.tipoDocumentoApi;
    }
  }

  refreshCounts() {
    const keys = this.tabs.map(t => t.key);
    for (const key of keys) {
      this.apiFor(key).list().subscribe({
        next: (r: any[]) => {
          const list = r ?? [];
          this.counts.update(c => ({ ...c, [key]: { total: list.length, activos: list.filter(x => !!x['activo']).length } }));
        },
        error: () => this.counts.update(c => ({ ...c, [key]: { total: 0, activos: 0 } })),
      });
    }
  }

  load(tab: TabKey = this.activeTab()) {
    this.loading.set(true); this.error.set('');
    this.apiFor(tab).list().subscribe({
      next: (r: any[]) => { this.rows.set(r ?? []); this.loading.set(false); this.counts.update(c => ({ ...c, [tab]: { total: (r ?? []).length, activos: (r ?? []).filter(x => !!x['activo']).length } })); },
      error: (e: any) => { this.error.set(e?.error?.message || 'No se pudo cargar'); this.loading.set(false); },
    });
  }

  save() {
    this.formError.set(''); this.msg.set('');
    const tab = this.activeTab();
    let payload: any;
    if (tab === 'tipos-cambio') {
      payload = { fecha: this.form['fecha'], compra: Number(this.form['compra']), venta: Number(this.form['venta']) };
    } else if (tab === 'unidades') {
      payload = { codigo: String(this.form['codigo'] || '').trim().toUpperCase(), nombre: String(this.form['nombre'] || '').trim(), activo: !!this.form['activo'] };
    } else if (tab === 'tipos-documento') {
      payload = {
        codigo: String(this.form['codigo'] || '').trim(),
        descripcion: String(this.form['descripcion'] || '').trim(),
        sigla: String(this.form['sigla'] || '').trim().toUpperCase(),
        codigo_sunat: String(this.form['codigo_sunat'] || '').trim() || null,
        activo: !!this.form['activo'],
      };
    } else if (tab === 'producto-conceptos') {
      payload = { codigo: String(this.form['codigo'] || '').trim().toUpperCase(), nombre: String(this.form['nombre'] || '').trim(), activo: !!this.form['activo'] };
    } else {
      payload = { nombre: String(this.form['nombre'] || '').trim(), activo: !!this.form['activo'] };
    }

    if (tab === 'unidades' && !payload.codigo) { this.formError.set('Código es requerido'); return; }
    if (tab === 'producto-conceptos' && (!payload.codigo || !payload.nombre)) { this.formError.set('Código y nombre son requeridos'); return; }
    if (tab === 'tipos-documento' && (!payload.codigo || !payload.descripcion || !payload.sigla)) { this.formError.set('Código, descripción y sigla son requeridos'); return; }
    if (!['tipos-cambio','tipos-documento','producto-conceptos'].includes(tab) && !payload.nombre) { this.formError.set('Nombre es requerido'); return; }
    if (tab === 'tipos-cambio' && (!payload.fecha || !(payload.compra > 0) || !(payload.venta > 0))) { this.formError.set('Fecha, compra y venta son requeridos'); return; }

    this.saving.set(true);
    const editing = this.editing();
    const id = editing ? String(editing['id'] ?? editing['codigo']) : '';
    const req = editing
      ? this.apiFor(tab).update(id, tab === 'unidades' ? { nombre: payload.nombre, activo: payload.activo } : (tab === 'tipos-documento' ? { descripcion: payload.descripcion, sigla: payload.sigla, codigo_sunat: payload.codigo_sunat, activo: payload.activo } : payload))
      : this.apiFor(tab).create(payload);
    req.subscribe({
      next: () => { this.saving.set(false); this.formModalOpen.set(false); this.msg.set(editing ? 'Actualizado correctamente.' : 'Creado correctamente.'); this.load(tab); this.refreshCounts(); },
      error: (e: any) => { this.saving.set(false); this.formError.set(e?.error?.message || 'No se pudo guardar'); },
    });
  }

  toggleActive(row: AnyRow) {
    const tab = this.activeTab();
    if (tab === 'tipos-cambio') return;
    const id = this.rowKey(row);
    this.savingRowId.set(id); this.error.set(''); this.msg.set('');
    this.apiFor(tab).update(String(row['id'] ?? row['codigo']), { activo: !row['activo'] }).subscribe({
      next: () => { this.savingRowId.set(null); this.msg.set(!row['activo'] ? 'Registro activado.' : 'Registro desactivado.'); this.load(tab); this.refreshCounts(); },
      error: (e: any) => { this.savingRowId.set(null); this.error.set(e?.error?.message || 'No se pudo actualizar el estado'); },
    });
  }

  remove(row: AnyRow) {
    const label = row['nombre'] ?? row['codigo'] ?? row['fecha'];
    if (!confirm(`¿Eliminar "${label}"?`)) return;
    this.msg.set(''); this.error.set('');
    const tab = this.activeTab();
    this.apiFor(tab).remove(String(row['id'] ?? row['codigo'])).subscribe({
      next: () => { this.msg.set('Eliminado correctamente.'); this.load(tab); this.refreshCounts(); },
      error: (e: any) => { this.error.set(e?.error?.message || 'No se pudo eliminar'); },
    });
  }
}

