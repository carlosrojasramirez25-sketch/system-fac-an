import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe, DatePipe } from '@angular/common';
import { CompraApi, type Compra, type CompraEstado, type PagoEstado, type CreateCompraPayload } from '../../core/compras/compra.api';
import { ProductoApi, type Producto } from '../../core/productos/producto.api';
import { ConsultaApi } from '../../core/consulta/consulta.api';
import { ProveedorApi, type Proveedor } from '../../core/proveedores/proveedor.api';

interface CompraItemForm {
  producto_id?: number;
  producto: string;
  cantidad: number;
  costo: number;
}

@Component({
  selector: 'app-compras-page',
  imports: [FormsModule, DecimalPipe, DatePipe],
  template: `
    <div class="space-y-4">

      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Compras del periodo</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ total() }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Registros encontrados</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Monto listado</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">S/ {{ montoListado() | number:'1.2-2' }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Suma de la p&aacute;gina actual (PEN)</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Por pagar</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-amber-700">S/ {{ porPagar() | number:'1.2-2' }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Pendiente en la p&aacute;gina (PEN)</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Proveedores</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ proveedoresCount() }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">En la p&aacute;gina actual</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-inset ring-violet-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"/></svg>
            </div>
          </div>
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
              <input [ngModel]="search()" (ngModelChange)="onSearchChange($event)" type="text" placeholder="Buscar por proveedor o comprobante..."
                class="h-9 w-full rounded border border-slate-300 bg-white pl-9 pr-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
            </div>
            <select [ngModel]="pagoFilter()" (ngModelChange)="onPagoChange($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-700 outline-none transition hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 md:w-44">
              <option value="TODOS">Todos los pagos</option>
              <option value="PENDIENTE">Pendiente</option>
              <option value="PARCIAL">Parcial</option>
              <option value="PAGADO">Pagado</option>
            </select>
            <input type="month" [ngModel]="mesFilter()" (ngModelChange)="onMesChange($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-700 outline-none transition hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 md:w-44" />
            <button type="button" (click)="clearFilters()" class="inline-flex h-9 items-center justify-center rounded px-3 text-[13px] font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900">Limpiar</button>
          </div>
          <div class="flex items-center gap-3">
            <button type="button" (click)="openCreate()" class="inline-flex h-9 items-center gap-2 rounded bg-blue-600 px-3.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-blue-700">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
              Nueva compra
            </button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr class="border-b border-slate-300 bg-[#f8f9fa]">
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Comprobante</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Proveedor</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Fecha</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Almac&eacute;n</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-right text-[13px] font-semibold text-slate-700">Total</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Pago</th>
                <th class="px-4 py-2.5 text-[13px] font-semibold text-slate-700">Estado</th>
              </tr>
            </thead>
            <tbody>
              @for (c of compras(); track c.id) {
                <tr class="border-b border-slate-200 bg-white transition-colors duration-100 hover:bg-[#eef5ff]">
                  <td class="border-r border-slate-100 px-4 py-3">
                    <div class="leading-tight">
                      <p class="m-0 text-[13px] font-semibold text-slate-900">{{ c.serie }}-{{ c.numero }}</p>
                      <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ c.tipo_comprobante || 'Compra' }}</p>
                    </div>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <div class="flex items-center gap-3">
                      <div class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600 ring-1 ring-inset ring-slate-200">{{ initials(c.proveedor_nombre) }}</div>
                      <div class="min-w-0 leading-tight">
                        <p class="m-0 truncate text-[13px] font-medium text-slate-900">{{ c.proveedor_nombre }}</p>
                        <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ c.proveedor_ruc ? 'RUC ' + c.proveedor_ruc : 'Sin documento' }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-700">
                    <div class="leading-tight">
                      <p class="m-0">{{ c.fecha_emision | date:'dd/MM/yyyy' }}</p>
                      <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ c.fecha_vencimiento ? ('Vence ' + (c.fecha_vencimiento | date:'dd/MM/yyyy')) : 'Sin vencimiento' }}</p>
                    </div>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-700">{{ c.almacen || '-' }}</td>
                  <td class="border-r border-slate-100 px-4 py-3 text-right text-[13px] font-semibold tabular-nums text-slate-900">{{ c.moneda === 'USD' ? '$' : 'S/' }} {{ (+c.total) | number:'1.2-2' }}</td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold" [class]="pagoBadge(c.pago_estado)">
                      <span class="h-1.5 w-1.5 rounded-full bg-current"></span>
                      {{ pagoLabel(c.pago_estado) }}
                    </span>
                  </td>
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <span class="inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium" [class]="estadoBadge(c.estado)">{{ estadoLabel(c.estado) }}</span>
                      <button type="button" (click)="openPdf(c)" class="text-[12px] font-medium text-[#714B67] hover:underline">PDF</button>
                      @if (c.estado !== 'INACTIVO') { <button type="button" (click)="anularCompra(c)" class="text-[12px] font-medium text-red-600 hover:underline">Anular</button> }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="px-5 py-14">
                    <div class="mx-auto flex max-w-sm flex-col items-center text-center">
                      <div class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"/></svg>
                      </div>
                      <p class="m-0 mt-4 text-[13px] font-medium text-slate-800">{{ loading() ? 'Cargando compras...' : 'No se encontraron compras' }}</p>
                      <p class="m-0 mt-1 text-[13px] text-slate-500">{{ loading() ? 'Espere un momento.' : (loadError() || 'Ajusta los filtros o registra una nueva compra.') }}</p>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="flex flex-col gap-2 border-t border-slate-300 bg-[#f8f9fa] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p class="m-0 text-[13px] text-slate-600">{{ compras().length }} / {{ total() }}</p>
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

    @if (showCreate()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 sm:p-6" (click)="closeCreate()">
        <div class="flex w-full max-w-6xl flex-col overflow-hidden rounded-md border border-slate-300 bg-white shadow-2xl max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-3rem)]" (click)="$event.stopPropagation()">
          <div class="flex shrink-0 items-center justify-between border-b border-slate-300 bg-[#f8f9fa] px-5 py-3">
            <div class="flex items-center gap-3">
              <h3 class="m-0 text-[17px] font-semibold text-slate-800">Nueva compra</h3>
              <span class="inline-flex items-center rounded bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600">Registro</span>
            </div>
            <button type="button" (click)="closeCreate()" class="grid h-8 w-8 place-items-center rounded text-slate-500 transition hover:bg-slate-200 hover:text-slate-800" aria-label="Cerrar">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
            </button>
          </div>

          <div class="shrink-0 border-b border-slate-200 bg-white px-5 py-3">
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" (click)="saveCreate()" [disabled]="saving() || !canSave()" class="inline-flex h-8 items-center rounded border border-blue-700 bg-blue-600 px-3 text-[13px] font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                {{ saving() ? 'Guardando...' : 'Guardar compra' }}
              </button>
              <button type="button" (click)="closeCreate()" [disabled]="saving()" class="inline-flex h-8 items-center rounded border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">Descartar</button>
              <span class="ml-auto text-[12px] text-slate-500">Los campos marcados son obligatorios</span>
            </div>
          </div>

          <div class="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <div class="mb-5 flex flex-wrap items-center justify-end gap-x-5 gap-y-1 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-[13px]">
              <span class="text-slate-500">Subtotal <span class="ml-1 font-semibold tabular-nums text-slate-800">{{ formMoneda() === 'USD' ? '$' : 'S/' }} {{ formSubtotal() | number:'1.2-2' }}</span></span>
              <span class="text-slate-500">IGV <span class="ml-1 font-semibold tabular-nums text-slate-800">{{ formMoneda() === 'USD' ? '$' : 'S/' }} {{ formIgv() | number:'1.2-2' }}</span></span>
              <span class="text-slate-800">Total <span class="ml-1 text-base font-bold tabular-nums text-slate-900">{{ formMoneda() === 'USD' ? '$' : 'S/' }} {{ formTotal() | number:'1.2-2' }}</span></span>
            </div>

            <div class="grid gap-x-10 gap-y-4 lg:grid-cols-2">
              <div class="space-y-4">
                <div class="grid grid-cols-[160px_minmax(0,1fr)] items-start gap-3">
                  <span class="pt-2 text-[13px] text-slate-700">RUC proveedor <span class="text-red-500">*</span></span>
                  <div>
                    <div class="relative">
                      <input type="text" [ngModel]="formRuc()" (ngModelChange)="onRucChange($event)" (focus)="onRucFocus()" (blur)="hideProveedorMatches()" (keydown)="onRucKeydown($event)" placeholder="RUC o nombre del proveedor" maxlength="11" inputmode="numeric" autocomplete="off"
                        class="h-9 w-full border-0 border-b bg-transparent px-0 pr-8 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#714B67]"
                        [class]="rucLookupError() ? 'border-red-400' : (rucLookupEstado() === 'BAJA' ? 'border-amber-400' : 'border-slate-300')" />
                      @if (rucLookupLoading()) {
                        <span class="absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-slate-200 border-t-[#714B67]"></span>
                      } @else if (formProveedor().trim() && !rucLookupError()) {
                        <svg class="absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5"/></svg>
                      }
                      @if (showProveedorMatches() && proveedorMatches().length > 0) {
                        <div class="absolute z-20 mt-1 w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-lg">
                          @for (p of proveedorMatches(); track p.id; let i = $index) {
                            <button type="button" (mousedown)="selectProveedor(p)" (mouseenter)="proveedorIndex.set(i)" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] hover:bg-slate-50" [class.bg-slate-100]="proveedorIndex() === i">
                              <span class="font-medium text-slate-900">{{ p.nro_doc }}</span>
                              <span class="truncate text-[12px] text-slate-500">{{ p.razon_social }}</span>
                            </button>
                          }
                        </div>
                      }
                    </div>
                    @if (rucLookupError()) {
                      <p class="m-0 mt-1 text-[12px] text-red-600">{{ rucLookupError() }}</p>
                      @if (formRuc().length === 11 && !formProveedor().trim()) {
                        <button type="button" (click)="consultarYCrearProveedor()" class="mt-1 text-[12px] font-medium text-[#714B67] hover:underline">Consultar SUNAT y agregar proveedor</button>
                      }
                    } @else if (formProveedor().trim()) {
                      <p class="m-0 mt-1 text-[12px]" [class]="rucLookupEstado() === 'BAJA' ? 'text-amber-700' : 'text-emerald-700'">
                        {{ formProveedor() }}@if (rucLookupEstado() === 'BAJA') { <span class="font-semibold"> (BAJA)</span> }
                      </p>
                    } @else {
                      <p class="m-0 mt-1 text-[12px] text-slate-400">Busca un proveedor registrado (RUC/nombre).</p>
                    }
                  </div>
                </div>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Tipo comprobante</span>
                  <select [ngModel]="formTipoComprobante()" (ngModelChange)="formTipoComprobante.set($event)" class="h-9 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67]">
                    <option value="FACTURA">Factura</option>
                    <option value="BOLETA">Boleta</option>
                    <option value="GUIA">Gu&iacute;a / Nota</option>
                  </select>
                </label>
                <div class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Serie / N&uacute;mero <span class="text-red-500">*</span></span>
                  <div class="grid grid-cols-[100px_minmax(0,1fr)] gap-3">
                    <input type="text" [ngModel]="formSerie()" (ngModelChange)="formSerie.set($event)" placeholder="F001"
                      class="h-9 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#714B67]" />
                    <input type="text" [ngModel]="formNumero()" (ngModelChange)="formNumero.set($event)" placeholder="000245"
                      class="h-9 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#714B67]" />
                  </div>
                </div>
              </div>

              <div class="space-y-4">
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Fecha de emisi&oacute;n</span>
                  <input type="date" [ngModel]="formFecha()" (ngModelChange)="formFecha.set($event)" class="h-9 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67]" />
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Fecha de vencimiento</span>
                  <input type="date" [ngModel]="formVence()" (ngModelChange)="formVence.set($event)" class="h-9 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67]" />
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Almac&eacute;n destino</span>
                  <select [ngModel]="formAlmacen()" (ngModelChange)="formAlmacen.set($event)" class="h-9 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67]">
                    <option value="Almac&eacute;n principal">Almac&eacute;n principal</option>
                    <option value="Tienda">Tienda</option>
                    <option value="Almac&eacute;n secundario">Almac&eacute;n secundario</option>
                  </select>
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Moneda</span>
                  <select [ngModel]="formMoneda()" (ngModelChange)="formMoneda.set($event)" class="h-9 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67]">
                    <option value="PEN">PEN - Soles</option>
                    <option value="USD">USD - D&oacute;lares</option>
                  </select>
                </label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                  <span class="text-[13px] text-slate-700">Observaci&oacute;n</span>
                  <input type="text" [ngModel]="formObservacion()" (ngModelChange)="formObservacion.set($event)" placeholder="Nota interna..."
                    class="h-9 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#714B67]" />
                </label>
              </div>
            </div>

            <div class="mt-8">
              <div>
                <div class="border-b border-slate-200 pb-3">
                  <div>
                    <h4 class="m-0 text-[14px] font-semibold text-slate-800">Detalle de compra</h4>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">Busca un producto y agr&eacute;galo a la compra.</p>
                  </div>
                  <div class="relative mt-3 w-full">
                    <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
                    <input type="text" [ngModel]="productSearch()" (ngModelChange)="onProductSearchChange($event)" (focus)="showProductResults.set(true)" (keydown)="onProductSearchKeydown($event)" placeholder="Buscar producto..."
                      class="h-9 w-full rounded border border-slate-300 bg-white pl-9 pr-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                    @if (showProductResults() && (productSearching() || productSearch().trim())) {
                      <div class="absolute z-20 mt-1 w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-lg">
                        @if (productSearching()) {
                          <div class="px-3 py-2 text-[12px] text-slate-500">Buscando...</div>
                        } @else {
                          @for (p of productResults(); track p.id; let i = $index) {
                            <button type="button" (mousedown)="selectProduct(p)" (mouseenter)="activeProductIndex.set(i)" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px]" [class]="activeProductIndex() === i ? 'bg-[#eef5ff] text-slate-900' : 'hover:bg-slate-50 text-slate-800'">
                              <span class="truncate">{{ p.descripcion }}</span>
                              <span class="shrink-0 text-[12px] text-slate-500">S/ {{ (+p.precio_venta!) || 0 | number:'1.2-2' }}</span>
                            </button>
                          } @empty {
                            <div class="px-3 py-2 text-[12px] text-slate-500">No se encontraron productos.</div>
                          }
                          <button type="button" (mousedown)="openQuickProduct()" (mouseenter)="activeProductIndex.set(productResults().length)" class="flex w-full items-center gap-2 border-t border-slate-100 px-3 py-2 text-left text-[13px] font-medium text-blue-700" [class]="activeProductIndex() === productResults().length ? 'bg-blue-50' : 'hover:bg-blue-50'">
                            <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
                            Crear producto{{ productSearch().trim() ? ' "' + productSearch().trim() + '"' : '' }}
                          </button>
                        }
                      </div>
                    }
                  </div>
                </div>

                <div class="mt-3 overflow-x-auto rounded border border-slate-200">
                  <table class="w-full min-w-[720px] border-collapse">
                    <thead>
                      <tr class="bg-[#f8f9fa] text-left">
                        <th class="border-b border-slate-200 px-3 py-2.5 text-[12px] font-semibold text-slate-600">Producto / descripci&oacute;n</th>
                        <th class="border-b border-slate-200 px-3 py-2.5 text-[12px] font-semibold text-slate-600 w-[130px]">Cantidad</th>
                        <th class="border-b border-slate-200 px-3 py-2.5 text-[12px] font-semibold text-slate-600 w-[160px]">Costo unit.</th>
                        <th class="border-b border-slate-200 px-3 py-2.5 text-right text-[12px] font-semibold text-slate-600 w-[140px]">Importe</th>
                        <th class="border-b border-slate-200 px-2 py-2.5 w-[44px]"></th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (item of formItems(); track $index; let i = $index) {
                        <tr class="border-b border-slate-100 last:border-b-0">
                          <td class="px-2 py-2">
                            <input type="text" [ngModel]="item.producto" readonly tabindex="-1" placeholder="Nombre del producto"
                              class="h-9 w-full rounded border border-slate-200 bg-slate-50 px-3 text-[13px] text-slate-700 outline-none cursor-default" />
                          </td>
                          <td class="px-2 py-2">
                            <input type="number" min="1" [ngModel]="item.cantidad" (ngModelChange)="updateItem(i, 'cantidad', +$event)"
                              class="h-9 w-full rounded border border-slate-200 bg-white px-3 text-[13px] text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/10" />
                          </td>
                          <td class="px-2 py-2">
                            <div class="relative">
                              <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-slate-400">{{ formMoneda() === 'USD' ? '$' : 'S/' }}</span>
                              <input type="number" min="0" step="0.01" [ngModel]="item.costo" (ngModelChange)="updateItem(i, 'costo', +$event)"
                                class="h-9 w-full rounded border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/10" />
                            </div>
                          </td>
                          <td class="px-3 py-2 text-right text-[13px] font-medium tabular-nums text-slate-800">{{ formMoneda() === 'USD' ? '$' : 'S/' }} {{ (item.cantidad * item.costo) | number:'1.2-2' }}</td>
                          <td class="px-2 py-2 text-center">
                            <button type="button" (click)="removeItem(i)" class="grid h-8 w-8 place-items-center rounded text-slate-400 transition hover:bg-red-50 hover:text-red-500" aria-label="Quitar l&iacute;nea">
                              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
                            </button>
                          </td>
                        </tr>
                      } @empty {
                        <tr>
                          <td colspan="5" class="px-3 py-8 text-center text-[13px] text-slate-500">Busca un producto arriba para agregarlo a la compra.</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            @if (formError()) {
              <p class="m-0 mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ formError() }}</p>
            }
          </div>
        </div>
      </div>
    }

    @if (showQuickProduct()) {
      <div class="fixed inset-0 z-[60] flex items-center justify-center bg-black/35 p-4" (click)="showQuickProduct.set(false)">
        <div class="w-full max-w-md rounded-md border border-slate-300 bg-white shadow-2xl" (click)="$event.stopPropagation()">
          <div class="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h4 class="m-0 text-[15px] font-semibold text-slate-800">Crear producto r&aacute;pido</h4>
            <button type="button" (click)="showQuickProduct.set(false)" class="grid h-8 w-8 place-items-center rounded text-slate-500 hover:bg-slate-100">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
            </button>
          </div>
          <div class="space-y-4 px-4 py-4">
            <label class="block">
              <span class="mb-1 block text-[12px] font-medium text-slate-700">Nombre / descripci&oacute;n</span>
              <input type="text" [ngModel]="quickProductName()" (ngModelChange)="quickProductName.set($event)" class="h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
            </label>
            <div class="grid grid-cols-2 gap-3">
              <label class="block">
                <span class="mb-1 block text-[12px] font-medium text-slate-700">Costo</span>
                <input type="number" min="0" step="0.01" [ngModel]="quickProductCost()" (ngModelChange)="quickProductCost.set($event === '' ? null : +$event)" class="h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
              </label>
              <label class="block">
                <span class="mb-1 block text-[12px] font-medium text-slate-700">Precio venta</span>
                <input type="number" min="0" step="0.01" [ngModel]="quickProductPrice()" (ngModelChange)="quickProductPrice.set($event === '' ? null : +$event)" class="h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
              </label>
            </div>
            @if (quickProductError()) {
              <p class="m-0 rounded border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">{{ quickProductError() }}</p>
            }
          </div>
          <div class="flex items-center justify-end gap-2 border-t border-slate-200 px-4 py-3">
            <button type="button" (click)="showQuickProduct.set(false)" class="inline-flex h-8 items-center rounded border border-slate-300 px-3 text-[13px] text-slate-700 hover:bg-slate-50">Cancelar</button>
            <button type="button" (click)="saveQuickProduct()" [disabled]="savingProduct() || !quickProductName().trim()" class="inline-flex h-8 items-center rounded bg-blue-600 px-3 text-[13px] font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              {{ savingProduct() ? 'Guardando...' : 'Crear y agregar' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ComprasPage {
  private readonly compraApi = inject(CompraApi);
  private readonly productoApi = inject(ProductoApi);
  private readonly consultaApi = inject(ConsultaApi);
  private readonly proveedorApi = inject(ProveedorApi);

  readonly estadoTabs: { label: string; value: 'TODOS' | CompraEstado }[] = [
    { label: 'Todos', value: 'TODOS' },
    { label: 'Activos', value: 'ACTIVO' },
    { label: 'Inactivos', value: 'INACTIVO' },
  ];

  readonly compras = signal<Compra[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly total = signal(0);
  readonly page = signal(1);
  readonly lastPage = signal(1);
  readonly limit = 15;

  readonly search = signal('');
  readonly estadoFilter = signal<'TODOS' | CompraEstado>('TODOS');
  readonly pagoFilter = signal<'TODOS' | PagoEstado>('TODOS');
  readonly mesFilter = signal('');

  readonly showCreate = signal(false);
  readonly saving = signal(false);
  readonly formProveedor = signal('');
  readonly formRuc = signal('');
  readonly rucLookupLoading = signal(false);
  readonly rucLookupError = signal('');
  readonly rucLookupEstado = signal<'ACTIVO' | 'BAJA' | ''>('');
  readonly proveedores = signal<Proveedor[]>([]);
  readonly proveedorMatches = signal<Proveedor[]>([]);
  readonly showProveedorMatches = signal(false);
  readonly proveedorIndex = signal(-1);
  readonly formTipoComprobante = signal('FACTURA');
  readonly formSerie = signal('');
  readonly formNumero = signal('');
  readonly formFecha = signal(this.today());
  readonly formVence = signal(this.today());
  readonly formAlmacen = signal('Almacén principal');
  readonly formMoneda = signal<'PEN' | 'USD'>('PEN');
  readonly formObservacion = signal('');
  readonly formError = signal('');
  readonly formItems = signal<CompraItemForm[]>([{ producto: '', cantidad: 1, costo: 0 }]);

  readonly productSearch = signal('');
  readonly productResults = signal<Producto[]>([]);
  readonly productSearching = signal(false);
  readonly showProductResults = signal(false);
  readonly activeProductIndex = signal(-1);
  readonly showQuickProduct = signal(false);
  readonly savingProduct = signal(false);
  readonly quickProductName = signal('');
  readonly quickProductPrice = signal<number | null>(null);
  readonly quickProductCost = signal<number | null>(null);
  readonly quickProductError = signal('');

  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private productSearchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();
    this.loadProveedores();
  }

  loadProveedores(): void {
    this.proveedorApi.list().subscribe({
      next: (rows) => this.proveedores.set((rows ?? []).filter((p) => p.activo !== false)),
      error: () => this.proveedores.set([]),
    });
  }

  openPdf(c: Compra): void { window.open(this.compraApi.pdfUrl(c.id), '_blank'); }
  anularCompra(c: Compra): void {
    if (!confirm(`¿Anular compra ${c.serie}-${c.numero}?`)) return;
    this.compraApi.anular(c.id).subscribe({ next: () => this.load(), error: (err) => this.loadError.set(err?.error?.message || 'No se pudo anular compra') });
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    const filter: { page: number; limit: number; search?: string; estado?: CompraEstado; pago_estado?: PagoEstado; mes?: string } = {
      page: this.page(),
      limit: this.limit,
    };
    const q = this.search().trim();
    if (q) filter.search = q;
    if (this.estadoFilter() !== 'TODOS') filter.estado = this.estadoFilter() as CompraEstado;
    if (this.pagoFilter() !== 'TODOS') filter.pago_estado = this.pagoFilter() as PagoEstado;
    if (this.mesFilter()) filter.mes = this.mesFilter();

    this.compraApi.list(filter).subscribe({
      next: (res) => {
        this.compras.set(res.data ?? []);
        this.total.set(res.meta?.total ?? res.data?.length ?? 0);
        this.lastPage.set(res.meta?.lastPage ?? 1);
        this.loading.set(false);
      },
      error: (err) => {
        this.compras.set([]);
        this.total.set(0);
        this.lastPage.set(1);
        this.loading.set(false);
        this.loadError.set(err?.error?.message || err?.error?.error || 'No se pudo cargar compras (verifica el backend).');
      },
    });
  }

  readonly montoListado = computed(() => this.compras().filter((c) => c.estado === 'ACTIVO').reduce((acc, c) => acc + (Number(c.total) || 0), 0));
  readonly porPagar = computed(() => this.compras().filter((c) => c.estado === 'ACTIVO' && c.pago_estado !== 'PAGADO').reduce((acc, c) => acc + (Number(c.total) || 0), 0));
  readonly proveedoresCount = computed(() => new Set(this.compras().map((c) => c.proveedor_ruc || c.proveedor_nombre)).size);

  readonly formSubtotal = computed(() => this.formItems().reduce((acc, i) => acc + (Number(i.cantidad) || 0) * (Number(i.costo) || 0), 0));
  readonly formIgv = computed(() => +(this.formSubtotal() * 0.18).toFixed(2));
  readonly formTotal = computed(() => +(this.formSubtotal() + this.formIgv()).toFixed(2));

  setEstadoFilter(value: 'TODOS' | CompraEstado): void { this.estadoFilter.set(value); this.page.set(1); this.load(); }
  onSearchChange(value: string): void {
    this.search.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => { this.page.set(1); this.load(); }, 300);
  }
  onPagoChange(value: 'TODOS' | PagoEstado): void { this.pagoFilter.set(value); this.page.set(1); this.load(); }
  onMesChange(value: string): void { this.mesFilter.set(value); this.page.set(1); this.load(); }
  clearFilters(): void { this.search.set(''); this.estadoFilter.set('TODOS'); this.pagoFilter.set('TODOS'); this.mesFilter.set(''); this.page.set(1); this.load(); }
  prevPage(): void { if (this.page() > 1) { this.page.update((p) => p - 1); this.load(); } }
  nextPage(): void { if (this.page() < this.lastPage()) { this.page.update((p) => p + 1); this.load(); } }

  initials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || 'P')).toUpperCase();
  }

  estadoLabel(v: CompraEstado): string { return v === 'ACTIVO' ? 'Activo' : 'Inactivo'; }
  pagoLabel(v: PagoEstado): string { return v === 'PAGADO' ? 'Pagado' : v === 'PARCIAL' ? 'Parcial' : 'Pendiente'; }
  estadoBadge(v: CompraEstado): string {
    if (v === 'ACTIVO') return 'bg-emerald-100 text-emerald-800';
    return 'bg-red-100 text-red-700';
  }
  pagoBadge(v: PagoEstado): string {
    if (v === 'PAGADO') return 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200';
    if (v === 'PARCIAL') return 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200';
    return 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200';
  }

  openCreate(): void {
    this.formProveedor.set(''); this.formRuc.set(''); this.formTipoComprobante.set('FACTURA');
    this.formSerie.set(''); this.formNumero.set(''); this.formFecha.set(this.today()); this.formVence.set(this.today());
    this.formAlmacen.set('Almacén principal'); this.formMoneda.set('PEN'); this.formObservacion.set('');
    this.formItems.set([]); this.formError.set('');
    this.rucLookupLoading.set(false); this.rucLookupError.set(''); this.rucLookupEstado.set('');
    this.productSearch.set(''); this.productResults.set([]); this.showProductResults.set(false);
    this.showQuickProduct.set(false); this.quickProductName.set(''); this.quickProductPrice.set(null); this.quickProductCost.set(null); this.quickProductError.set('');
    this.showCreate.set(true);
  }
  closeCreate(): void { if (!this.saving() && !this.savingProduct()) this.showCreate.set(false); }

  addItem(product?: Producto): void {
    if (product) {
      const exists = this.formItems().find((i) => i.producto_id === Number(product.id));
      if (exists) {
        this.formItems.update((items) => items.map((i) => i.producto_id === Number(product.id) ? { ...i, cantidad: Number(i.cantidad) + 1 } : i));
        return;
      }
      this.formItems.update((items) => [...items, {
        producto_id: Number(product.id),
        producto: product.descripcion,
        cantidad: 1,
        costo: Number(product.costo ?? product.precio_venta ?? 0) || 0,
      }]);
      return;
    }
    this.formItems.update((items) => [...items, { producto: '', cantidad: 1, costo: 0 }]);
  }
  removeItem(index: number): void { this.formItems.update((items) => items.length > 1 ? items.filter((_, i) => i !== index) : items); }
  updateItem(index: number, field: keyof CompraItemForm, value: string | number): void {
    this.formItems.update((items) => items.map((it, i) => i === index ? { ...it, [field]: value } : it));
  }

  onProductSearchChange(value: string): void {
    this.productSearch.set(value);
    this.showProductResults.set(true);
    this.activeProductIndex.set(-1);
    if (this.productSearchTimer) clearTimeout(this.productSearchTimer);
    const q = value.trim();
    if (!q) { this.productResults.set([]); this.productSearching.set(false); return; }
    this.productSearching.set(true);
    this.productSearchTimer = setTimeout(() => {
      this.productoApi.list({ search: q, page: 1, limit: 8, activo: true }).subscribe({
        next: (res) => {
          const data = res.data ?? [];
          this.productResults.set(data);
          this.activeProductIndex.set(data.length > 0 ? 0 : (this.productSearch().trim() ? 0 : -1));
          this.productSearching.set(false);
        },
        error: () => { this.productResults.set([]); this.productSearching.set(false); this.activeProductIndex.set(-1); },
      });
    }, 250);
  }

  onProductSearchKeydown(event: KeyboardEvent): void {
    if (!this.showProductResults() || this.productSearching()) return;
    const results = this.productResults();
    const hasCreate = !!this.productSearch().trim();
    const last = hasCreate ? results.length : results.length - 1;
    if (event.key === 'ArrowDown') {
      if (last < 0) return;
      event.preventDefault();
      const next = this.activeProductIndex() < last ? this.activeProductIndex() + 1 : 0;
      this.activeProductIndex.set(next);
    } else if (event.key === 'ArrowUp') {
      if (last < 0) return;
      event.preventDefault();
      const prev = this.activeProductIndex() > 0 ? this.activeProductIndex() - 1 : last;
      this.activeProductIndex.set(prev);
    } else if (event.key === 'Enter') {
      const idx = this.activeProductIndex();
      if (idx < 0) return;
      event.preventDefault();
      if (idx < results.length) this.selectProduct(results[idx]);
      else if (hasCreate) this.openQuickProduct();
    } else if (event.key === 'Escape') {
      this.showProductResults.set(false);
      this.activeProductIndex.set(-1);
    }
  }

  selectProduct(product: Producto): void {
    this.addItem(product);
    this.productSearch.set('');
    this.productResults.set([]);
    this.showProductResults.set(false);
    this.activeProductIndex.set(-1);
  }

  openQuickProduct(): void {
    this.quickProductName.set(this.productSearch().trim());
    this.quickProductPrice.set(null);
    this.quickProductCost.set(null);
    this.quickProductError.set('');
    this.showQuickProduct.set(true);
    this.showProductResults.set(false);
    this.activeProductIndex.set(-1);
  }

  saveQuickProduct(): void {
    const descripcion = this.quickProductName().trim();
    if (!descripcion || this.savingProduct()) return;
    this.savingProduct.set(true);
    this.quickProductError.set('');
    this.productoApi.create({
      descripcion,
      tipo: 'PRODUCTO',
      moneda: 'PEN',
      precio_venta: this.quickProductPrice() ?? undefined,
      costo: this.quickProductCost() ?? undefined,
      unidad_codigo: 'NIU',
      afectacion_igv: 'GRAVADO',
      precio_incluye_igv: true,
      activo: true,
    }).subscribe({
      next: (p) => {
        this.savingProduct.set(false);
        this.showQuickProduct.set(false);
        this.selectProduct(p);
      },
      error: (err) => {
        this.savingProduct.set(false);
        this.quickProductError.set(err?.error?.message || err?.error?.error || 'No se pudo crear el producto.');
      },
    });
  }

  canSave(): boolean {
    return !!this.formProveedor().trim() && /^\d{11}$/.test(this.formRuc().trim()) && !!this.formSerie().trim() && !!this.formNumero().trim()
      && this.formItems().some((i) => !!i.producto_id && i.producto.trim() && Number(i.cantidad) > 0) && !this.rucLookupLoading();
  }

  onRucChange(value: string): void {
    const raw = (value || '').trim();
    const digits = raw.replace(/\D/g, '').slice(0, 11);
    this.formRuc.set(digits);
    this.formProveedor.set('');
    this.rucLookupError.set('');
    this.rucLookupEstado.set('');
    this.proveedorIndex.set(-1);

    const q = (digits || raw).toLowerCase();
    const matches = q
      ? this.proveedores().filter((p) => (p.nro_doc || '').includes(digits || raw) || (p.razon_social || '').toLowerCase().includes(q)).slice(0, 8)
      : [];
    this.proveedorMatches.set(matches);
    this.showProveedorMatches.set(matches.length > 0);

    const exact = this.proveedores().find((p) => (p.nro_doc || '') === digits);
    if (exact) { this.selectProveedor(exact); return; }

    if (digits.length !== 11) {
      this.rucLookupLoading.set(false);
      if (digits.length > 0 && matches.length === 0) this.rucLookupError.set('RUC no registrado en proveedores.');
      return;
    }
    // RUC completo pero no existe en proveedores: ofrecer consulta/registro
    this.rucLookupLoading.set(false);
    this.rucLookupError.set('RUC no registrado. Puedes consultarlo y agregarlo como proveedor.');
  }

  selectProveedor(p: Proveedor): void {
    this.formRuc.set(p.nro_doc || '');
    this.formProveedor.set(p.razon_social || '');
    this.rucLookupError.set('');
    this.rucLookupEstado.set('ACTIVO');
    this.showProveedorMatches.set(false);
    this.proveedorIndex.set(-1);
  }

  onRucFocus(): void { if (this.proveedorMatches().length) this.showProveedorMatches.set(true); }
  hideProveedorMatches(): void { setTimeout(() => this.showProveedorMatches.set(false), 120); }
  onRucKeydown(event: KeyboardEvent): void {
    const options = this.proveedorMatches();
    if (!options.length) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); this.showProveedorMatches.set(true); this.proveedorIndex.update((i) => (i + 1) % options.length); return; }
    if (event.key === 'ArrowUp') { event.preventDefault(); this.showProveedorMatches.set(true); this.proveedorIndex.update((i) => (i <= 0 ? options.length - 1 : i - 1)); return; }
    if (event.key === 'Enter') { const idx = this.proveedorIndex(); if (idx >= 0 && idx < options.length) { event.preventDefault(); this.selectProveedor(options[idx]); } return; }
    if (event.key === 'Escape') { this.showProveedorMatches.set(false); this.proveedorIndex.set(-1); }
  }

  consultarYCrearProveedor(): void {
    const digits = this.formRuc().trim();
    if (!/^\d{11}$/.test(digits)) { this.rucLookupError.set('Ingresa un RUC de 11 dígitos.'); return; }
    const existing = this.proveedores().find((p) => (p.nro_doc || '') === digits);
    if (existing) { this.selectProveedor(existing); return; }
    this.rucLookupLoading.set(true); this.rucLookupError.set('');
    this.consultaApi.consultarRuc(digits).subscribe({
      next: (res) => {
        const razon = (res.razon_social || '').trim();
        if (!razon) { this.rucLookupLoading.set(false); this.rucLookupError.set('El RUC no devolvió razón social.'); return; }
        this.proveedorApi.create({ tipo_doc_codigo: '6', nro_doc: res.ruc || digits, razon_social: razon, direccion: res.direccion || null, activo: true }).subscribe({
          next: (prov) => {
            this.rucLookupLoading.set(false);
            this.rucLookupEstado.set(res.es_baja ? 'BAJA' : 'ACTIVO');
            this.proveedores.update((list) => [prov, ...list.filter((x) => x.id !== prov.id)]);
            this.selectProveedor(prov);
            this.rucLookupEstado.set(res.es_baja ? 'BAJA' : 'ACTIVO');
          },
          error: (err) => {
            this.rucLookupLoading.set(false);
            // si ya existía en backend, recargar y seleccionar
            this.formProveedor.set(razon);
            this.rucLookupError.set(err?.error?.message || err?.error?.error || 'Consultado, pero no se pudo registrar el proveedor.');
            this.loadProveedores();
          },
        });
      },
      error: (err) => { this.rucLookupLoading.set(false); this.rucLookupError.set(err?.error?.message || err?.error?.error || 'No se pudo consultar el RUC.'); },
    });
  }

  saveCreate(): void {
    const detalles = this.formItems()
      .filter((i) => !!i.producto_id && i.producto.trim() && Number(i.cantidad) > 0)
      .map((i) => ({ producto_id: Number(i.producto_id), producto_nombre: i.producto.trim(), cantidad: Number(i.cantidad) || 0, costo_unitario: Number(i.costo) || 0 }));
    if (!this.canSave() || this.saving() || detalles.length === 0) { this.formError.set('Ingresa un RUC válido (SUNAT), comprobante y al menos un producto válido.'); return; }
    const payload: CreateCompraPayload = {
      proveedor_nombre: this.formProveedor().trim(),
      proveedor_ruc: this.formRuc().trim() || undefined,
      tipo_comprobante: this.formTipoComprobante(),
      serie: this.formSerie().trim().toUpperCase(),
      numero: this.formNumero().trim(),
      fecha_emision: this.formFecha(),
      fecha_vencimiento: this.formVence() || undefined,
      almacen: this.formAlmacen() || undefined,
      moneda: this.formMoneda(),
      observacion: this.formObservacion().trim() || undefined,
      detalles,
    };

    this.saving.set(true);
    this.formError.set('');
    this.compraApi.create(payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.showCreate.set(false);
        this.page.set(1);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(err?.error?.message || err?.error?.error || 'No se pudo registrar la compra.');
      },
    });
  }

  private today(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}


