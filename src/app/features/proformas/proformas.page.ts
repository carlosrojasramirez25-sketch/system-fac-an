import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { VentaApi, type VentaListItem } from '../../core/ventas/venta.api';
import { TipoDocumentoApi, type TipoDocumento } from '../../core/catalogos/tipo-documento.api';

type ProformaEstado = 'BORRADOR' | 'ENVIADA' | 'ACEPTADA' | 'VENCIDA' | 'ANULADA';

interface ProformaItem {
  descripcion: string;
  cantidad: number;
  precio: number;
}

interface Proforma {
  id: number | string;
  numero: string;
  cliente: string;
  documento: string;
  fecha: string;
  vence: string;
  moneda: 'PEN' | 'USD';
  estado: ProformaEstado;
  vendedor: string;
  notas: string;
  items: ProformaItem[];
  total: number;
}

@Component({
  selector: 'app-proformas-page',
  imports: [FormsModule, DatePipe, DecimalPipe],
  template: `
    <div class="space-y-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#714B67]/80">Cotizaciones</p>
          <h1 class="m-0 mt-1 text-2xl font-semibold tracking-tight text-slate-900">Proformas</h1>
          <p class="m-0 mt-1 text-[13px] text-slate-500">Crea cotizaciones, da seguimiento y conviértelas en venta cuando el cliente apruebe.</p>
        </div>
        <button type="button" (click)="openNew()" class="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#714B67] px-4 text-[13px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(113,75,103,.75)] transition hover:bg-[#5f3f57]">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
          Nueva proforma
        </button>
      </div>

      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Proformas</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ filtered().length }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">En el listado actual</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Monto cotizado</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">S/ {{ totalMonto() | number:'1.2-2' }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Suma del filtro</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Aceptadas</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-emerald-700">{{ countEstado('ACEPTADA') }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Listas para convertir</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Por vencer</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-amber-700">{{ porVencer() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Vencen en 3 días</p>
        </div>
      </div>

      <section class="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
        <div class="flex flex-wrap items-center border-b border-slate-300 bg-white px-4">
          @for (tab of estadoTabs; track tab.value) {
            <button type="button" (click)="estadoFilter.set(tab.value)" class="-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-[13px] font-semibold transition" [class]="estadoFilter() === tab.value ? 'border-[#714B67] text-[#714B67]' : 'border-transparent text-slate-500 hover:text-slate-800'">
              {{ tab.label }}
              <span class="rounded-full px-1.5 py-0.5 text-[10px]" [class]="estadoFilter() === tab.value ? 'bg-[#714B67]/10 text-[#714B67]' : 'bg-slate-100 text-slate-500'">{{ tabCount(tab.value) }}</span>
            </button>
          }
        </div>

        <div class="flex flex-col gap-3 border-b border-slate-300 bg-[#f8f9fa] px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div class="flex flex-1 flex-col gap-3 md:flex-row md:items-center md:flex-wrap">
            <div class="relative w-full md:max-w-xs">
              <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
              <input [ngModel]="search()" (ngModelChange)="search.set($event)" type="text" placeholder="Buscar cliente / N° proforma..."
                class="h-9 w-full rounded border border-slate-300 bg-white pl-9 pr-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
            </div>
            <select [ngModel]="monedaFilter()" (ngModelChange)="monedaFilter.set($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-700 outline-none transition hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 md:w-36">
              <option value="">Moneda: Todas</option>
              <option value="PEN">Soles (PEN)</option>
              <option value="USD">Dólares (USD)</option>
            </select>
            <button type="button" (click)="clearFilters()" class="inline-flex h-9 items-center justify-center rounded px-3 text-[13px] font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900">Limpiar</button>
          </div>
          <p class="m-0 text-[12px] text-slate-500">Diseño de referencia · datos locales</p>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr class="border-b border-slate-300 bg-[#f8f9fa]">
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">N° Proforma</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Cliente</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Emisión</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Vigencia</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700 text-right">Total</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Estado</th>
                <th class="px-4 py-2.5 text-[13px] font-semibold text-slate-700 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              @for (p of filtered(); track p.id) {
                <tr class="border-b border-slate-200 bg-white transition-colors duration-100 hover:bg-[#eef5ff]">
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-semibold text-slate-900">{{ p.numero }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ p.vendedor }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-medium text-slate-900">{{ p.cliente }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ p.documento }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-700">{{ p.fecha | date:'dd/MM/yyyy' }}</td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <span class="text-[13px]" [class.text-red-600]="isVencida(p)" [class.text-slate-700]="!isVencida(p)">{{ p.vence | date:'dd/MM/yyyy' }}</span>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-right text-[13px] font-semibold text-slate-900">{{ p.moneda === 'USD' ? '$' : 'S/' }} {{ totalOf(p) | number:'1.2-2' }}</td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <span class="inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium" [class]="estadoBadge(p.estado)">{{ estadoLabel(p.estado) }}</span>
                  </td>
                  <td class="px-4 py-3 text-right">
                    <div class="flex items-center justify-end gap-3">
                      <button type="button" (click)="openDetail(p)" class="text-[13px] font-medium text-[#714B67] hover:underline">Ver</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="px-5 py-14">
                    <div class="mx-auto flex max-w-sm flex-col items-center text-center">
                      <div class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"/></svg>
                      </div>
                      <p class="m-0 mt-4 text-[13px] font-medium text-slate-800">{{ loading() ? 'Cargando proformas...' : 'No hay proformas' }}</p>
                      <p class="m-0 mt-1 text-[13px] text-slate-500">{{ loading() ? 'Espere un momento.' : (loadError() || 'Crea una proforma para cotizar a tu cliente.') }}</p>
                      @if (!loading()) {
                        <button type="button" (click)="openNew()" class="mt-4 inline-flex h-9 items-center rounded-lg bg-[#714B67] px-4 text-[13px] font-semibold text-white hover:bg-[#5f3f57]">Nueva proforma</button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="flex items-center justify-between border-t border-slate-300 bg-[#f8f9fa] px-4 py-2.5">
          <p class="m-0 text-[13px] text-slate-600">{{ filtered().length }} registro(s)</p>
          <p class="m-0 text-[12px] text-slate-500">Las proformas no afectan stock ni SUNAT hasta convertirse en venta.</p>
        </div>
      </section>
    </div>

    @if (selected(); as s) {
      <div class="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]" (click)="closeDetail()">
        <div class="h-full w-full max-w-2xl overflow-y-auto bg-white shadow-2xl" (click)="$event.stopPropagation()">
          <div class="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Proforma</p>
              <h2 class="m-0 mt-1 text-xl font-semibold text-slate-900">{{ s.numero }}</h2>
              <p class="m-0 mt-1 text-[13px] text-slate-500">{{ s.cliente }} · {{ s.documento }}</p>
            </div>
            <div class="flex items-center gap-2">
              <span class="inline-flex items-center rounded px-2.5 py-1 text-[12px] font-semibold" [class]="estadoBadge(s.estado)">{{ estadoLabel(s.estado) }}</span>
              <button type="button" (click)="closeDetail()" class="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Cerrar">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
              </button>
            </div>
          </div>

          <div class="space-y-5 px-6 py-5">
            <div class="grid gap-3 sm:grid-cols-3">
              <div class="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Emisión</p>
                <p class="m-0 mt-1 text-[14px] font-medium text-slate-900">{{ s.fecha | date:'dd/MM/yyyy' }}</p>
              </div>
              <div class="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Vigencia</p>
                <p class="m-0 mt-1 text-[14px] font-medium" [class.text-red-600]="isVencida(s)" [class.text-slate-900]="!isVencida(s)">{{ s.vence | date:'dd/MM/yyyy' }}</p>
              </div>
              <div class="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Moneda</p>
                <p class="m-0 mt-1 text-[14px] font-medium text-slate-900">{{ s.moneda === 'USD' ? 'Dólares (USD)' : 'Soles (PEN)' }}</p>
              </div>
            </div>

            <div class="overflow-hidden rounded-xl border border-slate-200">
              <table class="w-full border-collapse text-left">
                <thead>
                  <tr class="border-b border-slate-200 bg-slate-50">
                    <th class="px-4 py-2.5 text-[12px] font-semibold text-slate-600">Descripción</th>
                    <th class="px-4 py-2.5 text-[12px] font-semibold text-slate-600 text-right">Cant.</th>
                    <th class="px-4 py-2.5 text-[12px] font-semibold text-slate-600 text-right">P. Unit.</th>
                    <th class="px-4 py-2.5 text-[12px] font-semibold text-slate-600 text-right">Importe</th>
                  </tr>
                </thead>
                <tbody>
                  @for (it of s.items; track $index) {
                    <tr class="border-b border-slate-100 last:border-b-0">
                      <td class="px-4 py-3 text-[13px] text-slate-800">{{ it.descripcion }}</td>
                      <td class="px-4 py-3 text-[13px] text-slate-700 text-right">{{ it.cantidad }}</td>
                      <td class="px-4 py-3 text-[13px] text-slate-700 text-right">{{ s.moneda === 'USD' ? '$' : 'S/' }} {{ it.precio | number:'1.2-2' }}</td>
                      <td class="px-4 py-3 text-[13px] font-medium text-slate-900 text-right">{{ s.moneda === 'USD' ? '$' : 'S/' }} {{ (it.cantidad * it.precio) | number:'1.2-2' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div class="max-w-sm">
                <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Notas</p>
                <p class="m-0 mt-1 text-[13px] leading-relaxed text-slate-600">{{ s.notas || 'Sin notas.' }}</p>
              </div>
              <div class="w-full max-w-[260px] space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                <div class="flex items-center justify-between text-[13px]"><span class="text-slate-500">Subtotal</span><span class="text-slate-800">{{ s.moneda === 'USD' ? '$' : 'S/' }} {{ totalOf(s) | number:'1.2-2' }}</span></div>
                <div class="flex items-center justify-between text-[13px]"><span class="text-slate-500">IGV (incl.)</span><span class="text-slate-800">{{ s.moneda === 'USD' ? '$' : 'S/' }} {{ (totalOf(s) - totalOf(s)/1.18) | number:'1.2-2' }}</span></div>
                <div class="border-t border-slate-200 pt-2 flex items-center justify-between"><span class="text-[13px] font-semibold text-slate-900">Total</span><span class="text-base font-semibold text-slate-900">{{ s.moneda === 'USD' ? '$' : 'S/' }} {{ totalOf(s) | number:'1.2-2' }}</span></div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
              <button type="button" (click)="markEstado(s.id, 'ENVIADA')" class="inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Marcar enviada</button>
              <button type="button" (click)="markEstado(s.id, 'ACEPTADA')" class="inline-flex h-9 items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-[13px] font-medium text-emerald-700 hover:bg-emerald-100">Aceptar</button>
              <button type="button" (click)="markEstado(s.id, 'ANULADA')" class="inline-flex h-9 items-center rounded-lg border border-red-200 bg-white px-3 text-[13px] font-medium text-red-600 hover:bg-red-50">Anular</button>
              <div class="flex-1"></div>
              <select [ngModel]="convertTipo()" (ngModelChange)="convertTipo.set($event); onConvertTipoChange()" class="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-[13px] text-slate-700 outline-none">
                <option value="01">Factura</option>
                <option value="03">Boleta</option>
              </select>
              <input [ngModel]="convertSerie()" (ngModelChange)="convertSerie.set($event)" type="text" placeholder="Serie" class="h-9 w-24 rounded-lg border border-slate-300 px-2.5 text-[13px] outline-none" />
              <input [ngModel]="convertCorrelativo()" (ngModelChange)="convertCorrelativo.set(toNum($event) || 0)" type="number" min="1" placeholder="Correlativo" class="h-9 w-28 rounded-lg border border-slate-300 px-2.5 text-[13px] outline-none" />
              <button type="button" (click)="convertToSale(s)" [disabled]="converting()" class="inline-flex h-9 items-center gap-2 rounded-lg bg-[#714B67] px-4 text-[13px] font-semibold text-white hover:bg-[#5f3f57] disabled:opacity-60">
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"/></svg>
                {{ converting() ? 'Convirtiendo...' : 'Convertir a venta' }}
              </button>
            </div>
            @if (actionMsg()) {
              <p class="m-0 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-[13px] text-blue-800">{{ actionMsg() }}</p>
            }
          </div>
        </div>
      </div>
    }

    @if (showForm()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[1px]" (click)="closeForm()">
        <div class="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl" (click)="$event.stopPropagation()">
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 class="m-0 text-lg font-semibold text-slate-900">{{ editingId() ? 'Editar proforma' : 'Nueva proforma' }}</h2>
              <p class="m-0 mt-0.5 text-[13px] text-slate-500">Cotización para el cliente. No genera comprobante SUNAT.</p>
            </div>
            <button type="button" (click)="closeForm()" class="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Cerrar">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
            </button>
          </div>

          <div class="space-y-5 px-6 py-5">
            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label class="block lg:col-span-2">
                <span class="mb-1.5 block text-[12px] font-semibold text-slate-600">Cliente</span>
                <input [ngModel]="formCliente()" (ngModelChange)="formCliente.set($event)" type="text" placeholder="Nombre o razón social"
                  class="h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] text-slate-800 outline-none focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
              </label>
              <label class="block">
                <span class="mb-1.5 block text-[12px] font-semibold text-slate-600">N° documento</span>
                <input [ngModel]="formDocumento()" (ngModelChange)="formDocumento.set($event)" type="text" placeholder="RUC / DNI"
                  class="h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] text-slate-800 outline-none focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
              </label>
              <label class="block">
                <span class="mb-1.5 block text-[12px] font-semibold text-slate-600">Moneda</span>
                <select [ngModel]="formMoneda()" (ngModelChange)="formMoneda.set($event)" class="h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] text-slate-800 outline-none focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10">
                  <option value="PEN">Soles (PEN)</option>
                  <option value="USD">Dólares (USD)</option>
                </select>
              </label>
              <label class="block">
                <span class="mb-1.5 block text-[12px] font-semibold text-slate-600">Fecha emisión</span>
                <input [ngModel]="formFecha()" (ngModelChange)="formFecha.set($event)" type="date" class="h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] text-slate-800 outline-none focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
              </label>
              <label class="block">
                <span class="mb-1.5 block text-[12px] font-semibold text-slate-600">Vigencia hasta</span>
                <input [ngModel]="formVence()" (ngModelChange)="formVence.set($event)" type="date" class="h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] text-slate-800 outline-none focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
              </label>
              <label class="block lg:col-span-2">
                <span class="mb-1.5 block text-[12px] font-semibold text-slate-600">Vendedor / responsable</span>
                <input [ngModel]="formVendedor()" (ngModelChange)="formVendedor.set($event)" type="text" placeholder="Nombre del vendedor"
                  class="h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] text-slate-800 outline-none focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
              </label>
            </div>

            <div class="overflow-hidden rounded-xl border border-slate-200">
              <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                <p class="m-0 text-[13px] font-semibold text-slate-800">Detalle</p>
                <button type="button" (click)="addItem()" class="text-[13px] font-medium text-[#714B67] hover:underline">+ Agregar ítem</button>
              </div>
              <div class="overflow-x-auto">
                <table class="w-full min-w-[640px] border-collapse">
                  <thead>
                    <tr class="border-b border-slate-200 bg-white">
                      <th class="px-3 py-2 text-left text-[12px] font-semibold text-slate-600">Descripción</th>
                      <th class="px-3 py-2 text-right text-[12px] font-semibold text-slate-600 w-28">Cantidad</th>
                      <th class="px-3 py-2 text-right text-[12px] font-semibold text-slate-600 w-36">P. Unitario</th>
                      <th class="px-3 py-2 text-right text-[12px] font-semibold text-slate-600 w-32">Importe</th>
                      <th class="w-10 px-2 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (it of formItems(); track $index; let i = $index) {
                      <tr class="border-b border-slate-100">
                        <td class="px-2 py-2"><input [ngModel]="it.descripcion" (ngModelChange)="updateItem(i, 'descripcion', $event)" type="text" placeholder="Producto o servicio" class="h-9 w-full rounded border border-slate-200 px-2.5 text-[13px] outline-none focus:border-[#714B67]" /></td>
                        <td class="px-2 py-2"><input [ngModel]="it.cantidad" (ngModelChange)="updateItem(i, 'cantidad', $event)" type="number" min="1" class="h-9 w-full rounded border border-slate-200 px-2.5 text-right text-[13px] outline-none focus:border-[#714B67]" /></td>
                        <td class="px-2 py-2"><input [ngModel]="it.precio" (ngModelChange)="updateItem(i, 'precio', $event)" type="number" min="0" step="0.01" class="h-9 w-full rounded border border-slate-200 px-2.5 text-right text-[13px] outline-none focus:border-[#714B67]" /></td>
                        <td class="px-3 py-2 text-right text-[13px] font-medium text-slate-800">{{ formMoneda() === 'USD' ? '$' : 'S/' }} {{ (it.cantidad * it.precio) | number:'1.2-2' }}</td>
                        <td class="px-2 py-2 text-center">
                          <button type="button" (click)="removeItem(i)" class="grid h-8 w-8 place-items-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Quitar">
                            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>

            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <label class="block w-full max-w-lg">
                <span class="mb-1.5 block text-[12px] font-semibold text-slate-600">Notas / condiciones</span>
                <textarea [ngModel]="formNotas()" (ngModelChange)="formNotas.set($event)" rows="3" placeholder="Validez, forma de pago, tiempo de entrega..."
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13px] text-slate-800 outline-none focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10"></textarea>
              </label>
              <div class="w-full max-w-[260px] space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                <div class="flex items-center justify-between text-[13px]"><span class="text-slate-500">Subtotal</span><span class="text-slate-800">{{ formMoneda() === 'USD' ? '$' : 'S/' }} {{ formTotal() | number:'1.2-2' }}</span></div>
                <div class="flex items-center justify-between text-[13px]"><span class="text-slate-500">IGV (incl.)</span><span class="text-slate-800">{{ formMoneda() === 'USD' ? '$' : 'S/' }} {{ (formTotal() - formTotal()/1.18) | number:'1.2-2' }}</span></div>
                <div class="border-t border-slate-200 pt-2 flex items-center justify-between"><span class="text-[13px] font-semibold text-slate-900">Total</span><span class="text-base font-semibold text-slate-900">{{ formMoneda() === 'USD' ? '$' : 'S/' }} {{ formTotal() | number:'1.2-2' }}</span></div>
              </div>
            </div>
            @if (formError()) {
              <p class="m-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ formError() }}</p>
            }
          </div>

          <div class="flex items-center justify-end gap-2 border-t border-slate-200 px-6 py-4">
            <button type="button" (click)="closeForm()" class="inline-flex h-10 items-center rounded-lg px-4 text-[13px] font-medium text-slate-600 hover:bg-slate-100">Cancelar</button>
            <button type="button" (click)="saveForm('BORRADOR')" class="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">Guardar borrador</button>
            <button type="button" (click)="saveForm('ENVIADA')" class="inline-flex h-10 items-center rounded-lg bg-[#714B67] px-4 text-[13px] font-semibold text-white hover:bg-[#5f3f57]">Guardar y marcar enviada</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ProformasPage {
  private readonly ventaApi = inject(VentaApi);
  private readonly tipoDocumentoApi = inject(TipoDocumentoApi);
  private readonly proformaTipoCodes = signal<Set<string>>(new Set());

  readonly estadoTabs: { label: string; value: 'TODOS' | ProformaEstado }[] = [
    { label: 'Todas', value: 'TODOS' },
    { label: 'Borrador', value: 'BORRADOR' },
    { label: 'Enviadas', value: 'ENVIADA' },
    { label: 'Aceptadas', value: 'ACEPTADA' },
    { label: 'Vencidas', value: 'VENCIDA' },
    { label: 'Anuladas', value: 'ANULADA' },
  ];

  readonly proformas = signal<Proforma[]>([]);

  readonly search = signal('');
  readonly estadoFilter = signal<'TODOS' | ProformaEstado>('TODOS');
  readonly monedaFilter = signal<'' | 'PEN' | 'USD'>('');
  readonly selected = signal<Proforma | null>(null);
  readonly actionMsg = signal('');
  readonly loading = signal(false);
  readonly loadError = signal('');

  constructor() { this.loadTipos(); }

  readonly showForm = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formCliente = signal('');
  readonly formDocumento = signal('');
  readonly formFecha = signal(this.todayIso());
  readonly formVence = signal(this.isoInDays(7));
  readonly formMoneda = signal<'PEN' | 'USD'>('PEN');
  readonly formVendedor = signal('');
  readonly formNotas = signal('');
  readonly formItems = signal<ProformaItem[]>([{ descripcion: '', cantidad: 1, precio: 0 }]);
  readonly formError = signal('');

  readonly converting = signal(false);
  readonly convertTipo = signal('01');
  readonly convertSerie = signal('F001');
  readonly convertCorrelativo = signal<number>(1);

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const est = this.estadoFilter();
    const mon = this.monedaFilter();
    return this.proformas().filter((p) => {
      if (est !== 'TODOS' && p.estado !== est) return false;
      if (mon && p.moneda !== mon) return false;
      if (!q) return true;
      return `${p.numero} ${p.cliente} ${p.documento}`.toLowerCase().includes(q);
    });
  });

  readonly totalMonto = computed(() => this.filtered().reduce((acc, p) => acc + (p.moneda === 'PEN' ? this.totalOf(p) : this.totalOf(p) * 3.75), 0));
  readonly porVencer = computed(() => {
    const today = this.todayIso();
    const limit = this.isoInDays(3);
    return this.proformas().filter((p) => p.estado !== 'ANULADA' && p.estado !== 'ACEPTADA' && p.estado !== 'VENCIDA' && p.vence >= today && p.vence <= limit).length;
  });

  totalOf(p: Proforma): number { return p.total || p.items.reduce((a, it) => a + (Number(it.cantidad) || 0) * (Number(it.precio) || 0), 0); }
  toNum(v: unknown): number { const n = Number(v); return Number.isFinite(n) ? n : 0; }

  private loadTipos(): void {
    this.tipoDocumentoApi.list().subscribe({
      next: (rows) => {
        const codes = new Set<string>();
        for (const r of (rows ?? [])) {
          const code = this.norm(r.codigo);
          const desc = this.norm(r.descripcion);
          const sigla = this.norm(r.sigla);
          const isFactura = code === '01' || desc.includes('FACTURA');
          const isBoleta = code === '03' || desc.includes('BOLETA');
          const isNC = code === '07' || (desc.includes('NOTA') && desc.includes('CREDITO'));
          const isND = code === '08' || (desc.includes('NOTA') && desc.includes('DEBITO'));
          const isNV = (desc.includes('NOTA') && desc.includes('VENTA')) || sigla === 'NV' || code === 'NV' || code === 'NOTA_VENTA';
          const isProforma = desc.includes('PROFORMA') || desc.includes('COTIZ') || sigla === 'PF' || sigla === 'COT' || code === 'PF' || code.startsWith('PROF') || code.startsWith('COT');
          if (isProforma || (!isFactura && !isBoleta && !isNC && !isND && !isNV)) codes.add(code);
        }
        this.proformaTipoCodes.set(codes);
        this.load();
      },
      error: () => { this.proformaTipoCodes.set(new Set()); this.load(); },
    });
  }

  load(): void {
    this.loading.set(true); this.loadError.set('');
    const codes = Array.from(this.proformaTipoCodes());
    const reqs = codes.length ? [...codes, ''] : [''];
    let pending = reqs.length;
    const all: VentaListItem[] = [];
    let hadError = '';
    const done = () => {
      pending -= 1;
      if (pending > 0) return;
      const uniq = new Map<string, VentaListItem>();
      for (const v of all) {
        if (!this.isProforma(v)) continue;
        uniq.set(String(v.id), v);
      }
      const data = Array.from(uniq.values())
        .sort((a, b) => String(b.fecha_emision || '').localeCompare(String(a.fecha_emision || '')))
        .map((v) => this.mapProforma(v));
      this.proformas.set(data);
      this.loading.set(false);
      if (!data.length && hadError) this.loadError.set(hadError);
    };
    for (const code of reqs) {
      const filter: any = { page: 1, limit: 200 };
      if (code) filter.tipo_documento_codigo = code;
      this.ventaApi.list(filter).subscribe({
        next: (res) => { all.push(...(res.data ?? [])); done(); },
        error: (err) => { hadError = err?.error?.message || err?.error?.error || 'No se pudo cargar proformas.'; done(); },
      });
    }
  }

  private norm(v: unknown): string {
    return String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  }

  private isProforma(v: VentaListItem): boolean {
    const code = this.norm(v.tipo_documento_codigo);
    const sigla = this.norm(v.tipo_documento?.sigla);
    const desc = this.norm(v.tipo_documento?.descripcion);
    const serie = this.norm(v.serie);
    if (this.proformaTipoCodes().has(code)) return true;

    const looksProforma = code === 'PROFORMA' || code === 'PF' || code === 'PROF' || code.startsWith('PROF') || code.startsWith('COT')
      || sigla === 'PF' || sigla === 'PROF' || sigla === 'COT'
      || desc.includes('PROFORMA') || desc.includes('COTIZ') || desc.includes('PRESUP')
      || serie.startsWith('PF') || serie.startsWith('COT') || serie.startsWith('PROF');
    if (looksProforma) return true;

    const isFactura = code === '01' || code === 'F' || sigla === 'F' || desc === 'FACTURA' || (desc.includes('FACTURA') && !desc.includes('NOTA'));
    const isBoleta = code === '03' || code === 'B' || sigla === 'B' || desc === 'BOLETA' || (desc.includes('BOLETA') && !desc.includes('NOTA'));
    const isNC = code === '07' || (desc.includes('NOTA') && desc.includes('CREDITO'));
    const isND = code === '08' || (desc.includes('NOTA') && desc.includes('DEBITO'));
    const isNV = code === 'NV' || code === 'NOTA_VENTA' || code === 'NOTA VENTA' || sigla === 'NV' || (desc.includes('NOTA') && desc.includes('VENTA')) || serie.startsWith('NV');
    if (isFactura || isBoleta || isNC || isND || isNV) return false;

    return false;
  }

  private mapProforma(v: VentaListItem): Proforma {
    const numero = `${v.serie || 'PF'}-${String(v.correlativo ?? 0).padStart(4, '0')}`;
    const fecha = (v.fecha_emision || '').slice(0, 10) || this.todayIso();
    const estado: ProformaEstado = v.estado === 'ANULADO' ? 'ANULADA' : v.estado === 'EMITIDO' ? 'ENVIADA' : 'BORRADOR';
    return {
      id: v.id,
      numero,
      cliente: v.cliente_nombre || v.cliente?.razon_social || '—',
      documento: v.cliente_nro_doc || v.cliente?.nro_doc || '—',
      fecha,
      vence: this.isoInDays(7, fecha),
      moneda: (v.moneda === 'USD' ? 'USD' : 'PEN'),
      estado,
      vendedor: '—',
      notas: '',
      items: [],
      total: Number(v.total ?? 0) || 0,
    };
  }
  countEstado(e: ProformaEstado): number { return this.proformas().filter((p) => p.estado === e).length; }
  tabCount(v: 'TODOS' | ProformaEstado): number { return v === 'TODOS' ? this.proformas().length : this.countEstado(v); }
  isVencida(p: Proforma): boolean { return p.estado !== 'ACEPTADA' && p.estado !== 'ANULADA' && p.vence < this.todayIso(); }
  estadoLabel(v: ProformaEstado): string { return ({ BORRADOR: 'Borrador', ENVIADA: 'Enviada', ACEPTADA: 'Aceptada', VENCIDA: 'Vencida', ANULADA: 'Anulada' } as Record<string, string>)[v] ?? v; }
  estadoBadge(v: ProformaEstado): string {
    return ({
      BORRADOR: 'bg-slate-200 text-slate-700',
      ENVIADA: 'bg-blue-100 text-blue-800',
      ACEPTADA: 'bg-emerald-100 text-emerald-800',
      VENCIDA: 'bg-amber-100 text-amber-800',
      ANULADA: 'bg-red-100 text-red-700',
    } as Record<string, string>)[v] ?? 'bg-slate-100 text-slate-700';
  }

  clearFilters(): void { this.search.set(''); this.estadoFilter.set('TODOS'); this.monedaFilter.set(''); }

  openDetail(p: Proforma): void { this.actionMsg.set(''); this.selected.set(p); }
  closeDetail(): void { this.selected.set(null); this.actionMsg.set(''); }

  markEstado(id: number | string, estado: ProformaEstado): void {
    this.proformas.update((list) => list.map((p) => (p.id === id ? { ...p, estado } : p)));
    const cur = this.selected();
    if (cur && cur.id === id) this.selected.set({ ...cur, estado });
    this.actionMsg.set(`Estado actualizado a ${this.estadoLabel(estado).toLowerCase()}.`);
  }

  onConvertTipoChange(): void {
    const tipo = this.convertTipo();
    this.ventaApi.getSeries(tipo).subscribe({
      next: (rows) => {
        const first = (rows ?? [])[0];
        this.convertSerie.set(first?.serie ?? (tipo === '01' ? 'F001' : 'B001'));
        const next = Number(first?.correlativo ?? 0) + 1;
        this.convertCorrelativo.set(Number.isFinite(next) && next > 0 ? next : 1);
      },
      error: () => {
        this.convertSerie.set(tipo === '01' ? 'F001' : 'B001');
        this.convertCorrelativo.set(1);
      },
    });
  }

  convertToSale(p: Proforma): void {
    const serie = this.convertSerie().trim();
    const correlativo = Math.max(1, Number(this.convertCorrelativo()) || 0);
    if (!serie) { this.actionMsg.set('Ingresa la serie para convertir.'); return; }
    if (!correlativo) { this.actionMsg.set('Ingresa un correlativo válido.'); return; }

    this.converting.set(true);
    this.actionMsg.set('');
    this.ventaApi.updateProformaAventa(p.id, {
      tip_doc_cod: this.convertTipo(),
      serie,
      correlativo,
    }).subscribe({
      next: () => {
        this.converting.set(false);
        this.actionMsg.set(`Proforma ${p.numero} enviada a conversión (${this.convertTipo()} ${serie}-${String(correlativo).padStart(8, '0')}).`);
        this.load();
      },
      error: (err) => {
        this.converting.set(false);
        this.actionMsg.set(err?.error?.message || err?.error?.error || 'No se pudo convertir la proforma (endpoint updateProformaAventa).');
      },
    });
  }

  openNew(): void {
    this.editingId.set(null);
    this.formCliente.set(''); this.formDocumento.set(''); this.formFecha.set(this.todayIso()); this.formVence.set(this.isoInDays(7));
    this.formMoneda.set('PEN'); this.formVendedor.set(''); this.formNotas.set('');
    this.formItems.set([{ descripcion: '', cantidad: 1, precio: 0 }]);
    this.formError.set(''); this.showForm.set(true);
  }
  closeForm(): void { this.showForm.set(false); }

  addItem(): void { this.formItems.update((items) => [...items, { descripcion: '', cantidad: 1, precio: 0 }]); }
  removeItem(i: number): void { this.formItems.update((items) => items.length > 1 ? items.filter((_, idx) => idx !== i) : items); }
  updateItem(i: number, field: keyof ProformaItem, value: string | number): void {
    this.formItems.update((items) => items.map((it, idx) => {
      if (idx !== i) return it;
      if (field === 'descripcion') return { ...it, descripcion: String(value) };
      if (field === 'cantidad') return { ...it, cantidad: Math.max(1, Number(value) || 1) };
      return { ...it, precio: Math.max(0, Number(value) || 0) };
    }));
  }
  formTotal(): number { return this.formItems().reduce((a, it) => a + (Number(it.cantidad) || 0) * (Number(it.precio) || 0), 0); }

  saveForm(estado: ProformaEstado): void {
    const cliente = this.formCliente().trim();
    if (!cliente) { this.formError.set('Ingresa el cliente.'); return; }
    const items = this.formItems().map((i) => ({ ...i, descripcion: i.descripcion.trim(), cantidad: Number(i.cantidad) || 0, precio: Number(i.precio) || 0 })).filter((i) => i.descripcion && i.cantidad > 0);
    if (items.length === 0) { this.formError.set('Agrega al menos un ítem con descripción.'); return; }

    if (this.editingId()) {
      const id = this.editingId()!;
      this.proformas.update((list) => list.map((p) => p.id === id ? { ...p, cliente, documento: this.formDocumento().trim(), fecha: this.formFecha(), vence: this.formVence(), moneda: this.formMoneda(), vendedor: this.formVendedor().trim(), notas: this.formNotas().trim(), estado, items, total: items.reduce((a, it) => a + it.cantidad * it.precio, 0) } : p));
    } else {
      const nextId = Math.max(0, ...this.proformas().map((x) => Number(x.id) || 0)) + 1;
      const p: Proforma = { id: nextId, numero: this.nextNumero(), cliente, documento: this.formDocumento().trim(), fecha: this.formFecha(), vence: this.formVence(), moneda: this.formMoneda(), estado, vendedor: this.formVendedor().trim() || '—', notas: this.formNotas().trim(), items, total: items.reduce((a, it) => a + it.cantidad * it.precio, 0) };
      this.proformas.update((list) => [p, ...list]);
    }
    this.showForm.set(false);
  }

  private nextNumero(): string {
    const n = this.proformas().length + 1 + Math.floor(Math.random() * 20);
    return `PF-${String(n).padStart(4, '0')}`;
  }
  private todayIso(): string {
    const d = new Date(); const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  private isoDaysAgo(days: number): string { const d = new Date(); d.setDate(d.getDate() - days); return this.toIso(d); }
  private isoInDays(days: number, base?: string): string {
    const d = base ? new Date(base + 'T00:00:00') : new Date();
    d.setDate(d.getDate() + days);
    return this.toIso(d);
  }
  private toIso(d: Date): string { const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }
}
