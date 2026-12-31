import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { VentaApi, type VentaListItem, type VentaDetail, type VentaEstado, type NotaMotivo } from '../../core/ventas/venta.api';
import { CobranzaApi, type Cobranza } from '../../core/cobranzas/cobranza.api';
import { MetodoPagoApi, type MetodoPago } from '../../core/metodos-pago/metodo-pago.api';
import { TipoDocumentoApi } from '../../core/catalogos/tipo-documento.api';

interface NoteDetailDraft {
  producto_id?: number;
  codigo_producto?: string | null;
  codigo_sunat?: string | null;
  descripcion: string;
  unidad_codigo: string;
  cantidad: number;
  valor_unitario: number;
  precio_unitario: number;
  descuento: number;
  afectacion_igv: string;
  codigo_afectacion: string;
  igv_porcentaje: number;
}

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

      @if (actionError()) {
        <div class="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700">
          <span>{{ actionError() }}</span>
          <button type="button" (click)="actionError.set('')" class="text-red-500 hover:text-red-700">✕</button>
        </div>
      }
      @if (actionMessage()) {
        <div class="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] text-emerald-700">
          <span>{{ actionMessage() }}</span>
          <button type="button" (click)="actionMessage.set('')" class="text-emerald-600 hover:text-emerald-800">✕</button>
        </div>
      }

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
                <th class="px-4 py-2.5 text-[13px] font-semibold text-slate-700 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              @for (v of ventas(); track v.id) {
                <tr class="border-b border-slate-200 bg-white transition-colors duration-100 hover:bg-[#eef5ff]">
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-semibold text-slate-900">{{ v.serie }}-{{ padCorr(v.correlativo) }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ tipoLabel(v.tipo_documento_codigo) }}@if (v.es_anticipo) { · Anticipo }</p>
                    @if (v.referencia_serie) {
                      <p class="m-0 mt-0.5 text-[11px] text-slate-400">Ref. {{ v.referencia_serie }}-{{ padCorr(v.referencia_correlativo) }}</p>
                    }
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-medium text-slate-900">{{ v.cliente_nombre || v.cliente?.razon_social || '—' }}</p>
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
                    <div class="flex flex-wrap items-center justify-end gap-2">
                      <button type="button" (click)="verDetalle(v)" class="text-[13px] font-medium text-[#714B67] hover:underline">Ver</button>
                      @if (canSendSunat(v)) {
                        <button type="button" (click)="enviarSunat(v)" [disabled]="sendingId() === v.id" class="rounded border border-[#714B67]/30 px-2.5 py-1 text-[12px] font-semibold text-[#714B67] transition hover:bg-[#714B67]/5 disabled:opacity-50">
                          {{ sendingId() === v.id ? 'Enviando...' : 'Enviar SUNAT' }}
                        </button>
                      }
                      @if (canVoidSunat(v)) {
                        <button type="button" (click)="anularSunat(v)" [disabled]="sendingId() === v.id" class="rounded border border-red-200 px-2.5 py-1 text-[12px] font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50">Baja SUNAT</button>
                      }
                      @if (canResumenDiario(v)) {
                        <button type="button" (click)="resumenDiario(v)" [disabled]="sendingId() === v.id" class="rounded border border-amber-200 px-2.5 py-1 text-[12px] font-medium text-amber-700 transition hover:bg-amber-50 disabled:opacity-50">Resumen diario</button>
                      }
                      @if (canNote(v)) {
                        <button type="button" (click)="openNota(v, '07')" class="rounded border border-slate-300 px-2.5 py-1 text-[12px] font-medium text-slate-600 transition hover:bg-slate-50">NC</button>
                        <button type="button" (click)="openNota(v, '08')" class="rounded border border-slate-300 px-2.5 py-1 text-[12px] font-medium text-slate-600 transition hover:bg-slate-50">ND</button>
                      }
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
                      <p class="m-0 mt-4 text-[13px] font-medium text-slate-800">{{ loading() ? 'Cargando ventas...' : 'No se encontraron ventas' }}</p>
                      <p class="m-0 mt-1 text-[13px] text-slate-500">{{ loading() ? 'Espere un momento.' : (loadError() || 'Aún no hay registros.') }}</p>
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
                <h2 class="m-0 text-base font-semibold text-slate-900">Venta {{ selected()?.serie }}-{{ selected()?.correlativo ?? '—' }}</h2>
                <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ tipoLabel(selected()?.tipo_documento_codigo || '') }} · {{ selected()?.fecha_emision | date:'dd/MM/yyyy' }}</p>
              </div>
              <button type="button" (click)="closeDetalle()" class="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800">✕</button>
            </div>
            <div class="space-y-4 px-5 py-4">
              <div class="grid gap-3 sm:grid-cols-3 text-[13px]">
                <div><p class="m-0 text-slate-500">Cliente</p><p class="m-0 font-medium text-slate-900">{{ selected()?.cliente_nombre || selected()?.cliente?.razon_social || '—' }}</p></div>
                <div><p class="m-0 text-slate-500">Documento</p><p class="m-0 font-medium text-slate-900">{{ selected()?.cliente_nro_doc || selected()?.cliente?.nro_doc || '—' }}</p></div>
                <div><p class="m-0 text-slate-500">Total</p><p class="m-0 font-semibold text-slate-900">{{ selected()?.moneda || 'PEN' }} {{ toNum(selected()?.total) | number:'1.2-2' }}</p></div>
              </div>
              <div class="grid gap-3 sm:grid-cols-3 text-[13px]">
                <div><p class="m-0 text-slate-500">Estado SUNAT</p><p class="m-0 font-medium text-slate-900">{{ sunatLabel(selected()?.sunat_estado || '') }}</p>@if (selected()?.sunat_mensaje) { <p class="m-0 mt-0.5 text-[11px] text-slate-500">{{ selected()?.sunat_mensaje }}</p> }</div>
                <div><p class="m-0 text-slate-500">Total bruto</p><p class="m-0 font-medium text-slate-900">{{ selected()?.moneda || 'PEN' }} {{ toNum(selected()?.total_bruto ?? selected()?.total) | number:'1.2-2' }}</p>@if (toNum(selected()?.anticipo_aplicado_total) > 0) { <p class="m-0 mt-0.5 text-[11px] text-slate-500">Anticipos: -{{ toNum(selected()?.anticipo_aplicado_total) | number:'1.2-2' }}</p> }</div>
                <div>
                  @if (selected()?.referencia_venta) {
                    <p class="m-0 text-slate-500">Comprobante afectado</p>
                    <p class="m-0 font-medium text-slate-900">{{ selected()?.referencia_venta?.serie }}-{{ padCorr(selected()?.referencia_venta?.correlativo) }}</p>
                    @if (selected()?.motivo_nc_nd) { <p class="m-0 mt-0.5 text-[11px] text-slate-500">{{ selected()?.motivo_nc_nd }}</p> }
                  }
                  @if (selected()?.es_anticipo) {
                    <p class="m-0 text-slate-500">Saldo disponible</p>
                    <p class="m-0 font-medium text-slate-900">{{ selected()?.moneda || 'PEN' }} {{ toNum(selected()?.anticipo_disponible) | number:'1.2-2' }}</p>
                  }
                </div>
              </div>
              @if (selected()?.anticipos_aplicados?.length) {
                <div class="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-[12px] text-slate-700">
                  <span class="font-semibold">Anticipos aplicados:</span>
                  @for (a of selected()?.anticipos_aplicados; track a.id ?? a.anticipo_venta_id) {
                    <span class="ml-2">{{ a.numero || a.serie }} ({{ toNum(a.monto) | number:'1.2-2' }})</span>
                  }
                </div>
              }

              <div class="rounded-lg border border-slate-200 p-3">
                <div class="flex items-center justify-between gap-2">
                  <p class="m-0 text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-500">Cobranzas</p>
                  @if (selected()?.estado !== 'ANULADO' && toNum(selected()?.saldo) > 0) {
                    <button type="button" (click)="toggleCobranzaForm()" class="rounded border border-slate-300 px-2.5 py-1 text-[12px] font-medium text-slate-700 hover:bg-slate-50">{{ showCobranzaForm() ? 'Cancelar' : 'Registrar cobranza' }}</button>
                  }
                </div>
                @if (cobranzaError()) { <p class="m-0 mt-2 rounded bg-red-50 px-2 py-1.5 text-[12px] text-red-700">{{ cobranzaError() }}</p> }
                @if (showCobranzaForm()) {
                  <div class="mt-3 grid gap-2 sm:grid-cols-2">
                    <label class="text-[12px] text-slate-600">Fecha<input type="date" [ngModel]="cobFecha()" (ngModelChange)="cobFecha.set($event)" class="mt-1 h-9 w-full rounded border border-slate-300 px-2 text-[13px]"></label>
                    <label class="text-[12px] text-slate-600">Monto<input type="number" min="0" step="0.01" [ngModel]="cobMonto()" (ngModelChange)="cobMonto.set(+$event)" class="mt-1 h-9 w-full rounded border border-slate-300 px-2 text-[13px]"></label>
                    <label class="text-[12px] text-slate-600">Método de pago
                      <select [ngModel]="cobMetodoPagoId()" (ngModelChange)="cobMetodoPagoId.set($event)" class="mt-1 h-9 w-full rounded border border-slate-300 px-2 text-[13px]">
                        <option value="">(Opcional)</option>
                        @for (m of metodosPago(); track m.id) { <option [value]="m.id">{{ m.nombre }}</option> }
                      </select>
                    </label>
                    <label class="text-[12px] text-slate-600">Referencia<input [ngModel]="cobReferencia()" (ngModelChange)="cobReferencia.set($event)" class="mt-1 h-9 w-full rounded border border-slate-300 px-2 text-[13px]" placeholder="Nro operación"></label>
                    <div class="sm:col-span-2 flex justify-end"><button type="button" (click)="guardarCobranza()" [disabled]="savingCobranza()" class="h-9 rounded bg-[#714B67] px-3 text-[13px] font-semibold text-white disabled:opacity-50">{{ savingCobranza() ? 'Guardando...' : 'Guardar cobranza' }}</button></div>
                  </div>
                }
                <div class="mt-3 space-y-2">
                  @for (c of cobranzas(); track c.id) {
                    <div class="flex items-center justify-between gap-3 rounded border border-slate-200 px-3 py-2 text-[13px]">
                      <div>
                        <div class="font-medium text-slate-800">{{ c.fecha | date:'dd/MM/yyyy' }} · {{ c.moneda }} {{ toNum(c.monto) | number:'1.2-2' }}</div>
                        <div class="text-[12px] text-slate-500">{{ c.metodo_pago?.nombre || 'Cobranza' }} {{ c.referencia ? '· ' + c.referencia : '' }}</div>
                      </div>
                      <div class="flex items-center gap-2">
                        <span class="rounded px-2 py-0.5 text-[11px] font-semibold" [class]="c.estado==='ANULADO' ? 'bg-rose-100 text-rose-700':'bg-emerald-100 text-emerald-700'">{{ c.estado }}</span>
                        @if (c.estado !== 'ANULADO') { <button type="button" (click)="anularCobranza(c)" class="text-[12px] font-medium text-red-600 hover:underline">Anular</button> }
                      </div>
                    </div>
                  } @empty {
                    <p class="m-0 text-[12px] text-slate-500">{{ cobranzasLoading() ? 'Cargando cobranzas...' : 'Sin cobranzas registradas.' }}</p>
                  }
                </div>
              </div>
              <div class="overflow-x-auto rounded border border-slate-200">
                <table class="w-full min-w-[520px] text-left">
                  <thead><tr class="bg-slate-50 text-[12px] text-slate-600">
                    <th class="px-3 py-2 font-semibold">#</th>
                    <th class="px-3 py-2 font-semibold">Descripción</th>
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
              @if (selected() && (canSendSunat(selected()!) || canNote(selected()!))) {
                <div class="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                  @if (canNote(selected()!)) {
                    <button type="button" (click)="openNota(selected()!, '07')" class="rounded-lg border border-slate-300 px-3 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-50">Nota de crédito</button>
                    <button type="button" (click)="openNota(selected()!, '08')" class="rounded-lg border border-slate-300 px-3 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-50">Nota de débito</button>
                  }
                  @if (canVoidSunat(selected()!)) {
                    <button type="button" (click)="anularSunat(selected()!)" [disabled]="sendingId() === selected()!.id" class="rounded-lg border border-red-200 px-3 py-1.5 text-[12px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">Baja SUNAT</button>
                  }
                  @if (canResumenDiario(selected()!)) {
                    <button type="button" (click)="resumenDiario(selected()!)" [disabled]="sendingId() === selected()!.id" class="rounded-lg border border-amber-200 px-3 py-1.5 text-[12px] font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50">Resumen diario</button>
                  }
                  @if (canSendSunat(selected()!)) {
                    <button type="button" (click)="enviarSunat(selected()!)" [disabled]="sendingId() === selected()!.id" class="rounded-lg bg-[#714B67] px-3 py-1.5 text-[12px] font-semibold text-white hover:opacity-90 disabled:opacity-50">{{ sendingId() === selected()!.id ? 'Enviando...' : 'Enviar a SUNAT' }}</button>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }

      @if (noteOpen()) {
        <div class="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-slate-900/45 p-4 sm:p-6" (click)="closeNota()">
          <div class="w-full max-w-4xl rounded-2xl bg-white shadow-xl ring-1 ring-slate-200" (click)="$event.stopPropagation()">
            <div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 class="m-0 text-base font-semibold text-slate-900">{{ noteTipo() === '07' ? 'Nota de crédito' : 'Nota de débito' }}</h2>
                @if (noteRef()) {
                  <p class="m-0 mt-0.5 text-[12px] text-slate-500">Sobre {{ noteRef()?.serie }}-{{ padCorr(noteRef()?.correlativo) }} · {{ noteRef()?.cliente_nombre || noteRef()?.cliente?.razon_social || '' }}</p>
                }
              </div>
              <button type="button" (click)="closeNota()" class="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800">✕</button>
            </div>
            <div class="space-y-4 px-5 py-4">
              <div class="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                <button type="button" (click)="changeNoteTipo('07')" class="rounded-md px-3 py-1.5 text-[12px] font-semibold transition" [class]="noteTipo() === '07' ? 'bg-white text-[#714B67] shadow-sm' : 'text-slate-500'">Crédito</button>
                <button type="button" (click)="changeNoteTipo('08')" class="rounded-md px-3 py-1.5 text-[12px] font-semibold transition" [class]="noteTipo() === '08' ? 'bg-white text-[#714B67] shadow-sm' : 'text-slate-500'">Débito</button>
              </div>
              @if (noteLoading()) {
                <p class="m-0 rounded bg-slate-50 px-3 py-6 text-center text-[13px] text-slate-500">Cargando comprobante de referencia...</p>
              } @else {
                <div class="grid gap-3 sm:grid-cols-3 text-[13px]">
                  <label class="block"><span class="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">Motivo</span>
                    <select [ngModel]="noteMotivo()" (ngModelChange)="noteMotivo.set($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-2.5 text-[13px] text-slate-800 outline-none focus:border-[#714B67]">
                      @for (m of noteMotivos(); track m.codigo) { <option [value]="m.codigo">{{ m.codigo }} - {{ m.descripcion }}</option> }
                    </select>
                  </label>
                  <label class="block"><span class="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">Serie</span>
                    <select [ngModel]="noteSerie()" (ngModelChange)="noteSerie.set($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-2.5 text-[13px] text-slate-800 outline-none focus:border-[#714B67]">
                      @for (s of noteSeries(); track s.serie) { <option [value]="s.serie">{{ s.serie }}</option> }
                    </select>
                  </label>
                  <label class="block"><span class="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">Fecha de emisión</span>
                    <input type="date" [ngModel]="noteFecha()" (ngModelChange)="noteFecha.set($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-2.5 text-[13px] text-slate-800 outline-none focus:border-[#714B67]" />
                  </label>
                </div>
                <div class="overflow-x-auto rounded border border-slate-200">
                  <table class="w-full min-w-[720px] text-left">
                    <thead><tr class="bg-slate-50 text-[12px] text-slate-600">
                      <th class="px-2 py-2 font-semibold">Descripción</th>
                      <th class="w-24 px-2 py-2 font-semibold text-right">Cant.</th>
                      <th class="w-28 px-2 py-2 font-semibold text-right">Valor unit.</th>
                      <th class="w-28 px-2 py-2 font-semibold text-right">Precio unit.</th>
                      <th class="w-16 px-2 py-2 text-center font-semibold">Und.</th>
                    </tr></thead>
                    <tbody>
                      @for (d of noteDetalles(); track $index) {
                        <tr class="border-t border-slate-100">
                          <td class="px-2 py-1.5"><input [ngModel]="d.descripcion" (ngModelChange)="updateNoteDetail($index, 'descripcion', $event)" class="h-8 w-full rounded border border-slate-200 px-2 text-[12px] text-slate-800 outline-none focus:border-[#714B67]" /></td>
                          <td class="px-2 py-1.5"><input type="number" step="0.0001" min="0.0001" [ngModel]="d.cantidad" (ngModelChange)="updateNoteDetail($index, 'cantidad', $event)" class="h-8 w-full rounded border border-slate-200 px-2 text-right text-[12px] text-slate-800 outline-none focus:border-[#714B67]" /></td>
                          <td class="px-2 py-1.5"><input type="number" step="0.01" min="0" [ngModel]="d.valor_unitario" (ngModelChange)="updateNoteDetail($index, 'valor_unitario', $event)" class="h-8 w-full rounded border border-slate-200 px-2 text-right text-[12px] text-slate-800 outline-none focus:border-[#714B67]" /></td>
                          <td class="px-2 py-1.5"><input type="number" step="0.01" min="0" [ngModel]="d.precio_unitario" (ngModelChange)="updateNoteDetail($index, 'precio_unitario', $event)" class="h-8 w-full rounded border border-slate-200 px-2 text-right text-[12px] text-slate-800 outline-none focus:border-[#714B67]" /></td>
                          <td class="px-2 py-1.5 text-center text-[12px] text-slate-600">{{ d.unidad_codigo }}</td>
                        </tr>
                      } @empty {
                        <tr><td colspan="5" class="px-3 py-5 text-center text-[12px] text-slate-500">Seleccione un comprobante con detalle.</td></tr>
                      }
                    </tbody>
                  </table>
                </div>
                <p class="m-0 text-[12px] text-slate-500">Los motivos 01, 02 y 06 requieren todos los ítems del comprobante original con su cantidad completa.</p>
              }
              @if (noteError()) { <p class="m-0 rounded bg-red-50 px-3 py-2 text-[12px] text-red-700">{{ noteError() }}</p> }
              <div class="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button type="button" (click)="closeNota()" class="rounded-lg border border-slate-300 px-3 py-1.5 text-[12px] font-semibold text-slate-600 hover:bg-slate-50">Cancelar</button>
                <button type="button" (click)="submitNota()" [disabled]="noteSaving() || noteLoading()" class="rounded-lg bg-[#714B67] px-3 py-1.5 text-[12px] font-semibold text-white hover:opacity-90 disabled:opacity-50">{{ noteSaving() ? 'Guardando...' : 'Emitir nota' }}</button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class VentasPage {
  private readonly api = inject(VentaApi);
  private readonly cobranzaApi = inject(CobranzaApi);
  private readonly metodoPagoApi = inject(MetodoPagoApi);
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
  readonly actionError = signal('');
  readonly actionMessage = signal('');
  readonly sendingId = signal<string | number | null>(null);

  readonly cobranzas = signal<Cobranza[]>([]);
  readonly cobranzasLoading = signal(false);
  readonly cobranzaError = signal('');
  readonly metodosPago = signal<MetodoPago[]>([]);
  readonly showCobranzaForm = signal(false);
  readonly savingCobranza = signal(false);
  readonly cobMonto = signal<number>(0);
  readonly cobFecha = signal(new Date().toISOString().slice(0,10));
  readonly cobMetodoPagoId = signal('');
  readonly cobReferencia = signal('');

  readonly noteOpen = signal(false);
  readonly noteLoading = signal(false);
  readonly noteSaving = signal(false);
  readonly noteError = signal('');
  readonly noteRef = signal<VentaDetail | null>(null);
  readonly noteTipo = signal<'07' | '08'>('07');
  readonly noteMotivos = signal<NotaMotivo[]>([]);
  readonly noteMotivo = signal('');
  readonly noteSeries = signal<any[]>([]);
  readonly noteSerie = signal('');
  readonly noteFecha = signal(this.today());
  readonly noteDetalles = signal<NoteDetailDraft[]>([]);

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

  openPdf(v: VentaListItem): void { window.open(this.api.pdfUrl(v.id), '_blank'); }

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
    this.selected.set(v as VentaDetail); this.detailError.set(''); this.detailLoading.set(true); this.showCobranzaForm.set(false); this.cobranzaError.set('');
    this.api.getOne(v.id).subscribe({
      next: (d) => { this.selected.set(d); this.detailLoading.set(false); this.loadCobranzas(String(v.id)); },
      error: (err) => { this.detailLoading.set(false); this.detailError.set(err?.error?.message || err?.error?.error || 'No se pudo cargar el detalle.'); },
    });
  }

  loadCobranzas(ventaId: string): void {
    this.cobranzasLoading.set(true);
    this.cobranzaApi.listByVenta(ventaId).subscribe({
      next: (rows) => { this.cobranzas.set(rows ?? []); this.cobranzasLoading.set(false); },
      error: () => { this.cobranzas.set([]); this.cobranzasLoading.set(false); },
    });
  }

  toggleCobranzaForm(): void {
    const next = !this.showCobranzaForm();
    this.showCobranzaForm.set(next); this.cobranzaError.set('');
    if (next && this.metodosPago().length === 0) this.metodoPagoApi.list().subscribe({ next: (rows) => this.metodosPago.set((rows ?? []).filter((m:any)=>m.activo !== false)), error: () => {} });
    const sel = this.selected();
    if (next && sel) this.cobMonto.set(Number(sel.saldo ?? 0) > 0 ? Number(sel.saldo) : 0);
  }

  guardarCobranza(): void {
    const sel = this.selected(); if (!sel) return;
    const monto = Number(this.cobMonto());
    if (!(monto > 0)) { this.cobranzaError.set('Monto inválido'); return; }
    this.savingCobranza.set(true); this.cobranzaError.set('');
    const payload: any = { venta_id: Number(sel.id), monto, fecha: this.cobFecha() };
    if (this.cobMetodoPagoId()) payload.metodo_pago_id = Number(this.cobMetodoPagoId());
    if (this.cobReferencia().trim()) payload.referencia = this.cobReferencia().trim();
    this.cobranzaApi.create(payload).subscribe({
      next: () => {
        this.savingCobranza.set(false); this.showCobranzaForm.set(false); this.cobReferencia.set('');
        this.loadCobranzas(String(sel.id)); this.api.getOne(sel.id).subscribe({ next: (d) => this.selected.set(d) }); this.load();
      },
      error: (err) => { this.cobranzaError.set(err?.error?.message || 'No se pudo registrar cobranza'); this.savingCobranza.set(false); },
    });
  }

  anularCobranza(c: Cobranza): void {
    const sel = this.selected(); if (!sel || !confirm('¿Anular cobranza?')) return;
    this.cobranzaApi.anular(c.id).subscribe({
      next: () => { this.loadCobranzas(String(sel.id)); this.api.getOne(sel.id).subscribe({ next: (d) => this.selected.set(d) }); this.load(); },
      error: (err) => { this.cobranzaError.set(err?.error?.message || 'No se pudo anular cobranza'); },
    });
  }
  closeDetalle(): void { this.selected.set(null); this.detailError.set(''); this.cobranzas.set([]); this.showCobranzaForm.set(false); this.cobranzaError.set(''); }

  canSendSunat(v: VentaListItem): boolean {
    const tipo = this.norm(v.tipo_documento_codigo);
    if (!['01', '03', '07', '08'].includes(tipo)) return false;
    if (this.norm(v.estado) === 'ANULADO') return false;
    return this.norm(v.sunat_estado) !== 'ACEPTADO';
  }

  canVoidSunat(v: VentaListItem): boolean {
    const tipo = this.norm(v.tipo_documento_codigo);
    if (!['01', '07', '08'].includes(tipo)) return false;
    if (this.norm(v.estado) === 'ANULADO') return false;
    return this.norm(v.sunat_estado) === 'ACEPTADO';
  }

  canResumenDiario(v: VentaListItem): boolean {
    const tipo = this.norm(v.tipo_documento_codigo);
    if (tipo !== '03') return false;
    if (this.norm(v.estado) === 'ANULADO') return false;
    return this.norm(v.sunat_estado) === 'ACEPTADO';
  }

  canNote(v: VentaListItem): boolean {
    if (!this.isFactura(v) && !this.isBoleta(v)) return false;
    if (this.norm(v.estado) === 'ANULADO') return false;
    const sunat = this.norm(v.sunat_estado);
    return sunat !== 'RECHAZADO' && sunat !== 'ERROR' && sunat !== 'ANULADO';
  }

  enviarSunat(v: VentaListItem): void {
    this.actionError.set('');
    this.actionMessage.set('');
    this.sendingId.set(v.id);
    this.api.sendToSunat(v.id).subscribe({
      next: (res) => {
        this.sendingId.set(null);
        const estado = this.sunatLabel(res?.sunat_estado || '');
        const mensaje = res?.sunat_mensaje ? ` · ${res.sunat_mensaje}` : '';
        this.actionMessage.set(`SUNAT ${v.serie}-${this.padCorr(v.correlativo)}: ${estado}${mensaje}`);
        this.load();
        if (this.selected() && String(this.selected()!.id) === String(v.id)) {
          this.api.getOne(v.id).subscribe({ next: (d) => this.selected.set(d) });
        }
      },
      error: (err) => {
        this.sendingId.set(null);
        const msg = err?.error?.message || err?.error?.error || 'No se pudo enviar a SUNAT.';
        this.actionError.set(typeof msg === 'string' ? msg : 'No se pudo enviar a SUNAT.');
        this.load();
      },
    });
  }

  anularSunat(v: VentaListItem): void {
    if (typeof window !== 'undefined' && !window.confirm(`¿Dar de baja en SUNAT ${v.serie}-${this.padCorr(v.correlativo)}?`)) return;
    const motivo = typeof window !== 'undefined' ? (window.prompt('Motivo de baja', 'ERROR EN EMISION') || 'ERROR EN EMISION') : 'ERROR EN EMISION';
    this.actionError.set(''); this.actionMessage.set(''); this.sendingId.set(v.id);
    this.api.anularSunat(v.id, motivo).subscribe({
      next: (res) => {
        this.sendingId.set(null);
        const msg = res?.mensaje || res?.message || (res?.processing ? 'Baja en proceso' : res?.accepted ? 'Baja aceptada' : 'Procesado');
        this.actionMessage.set(`Baja SUNAT ${v.serie}-${this.padCorr(v.correlativo)}: ${msg}`);
        this.load();
        if (this.selected() && String(this.selected()!.id) === String(v.id)) this.api.getOne(v.id).subscribe({ next: d => this.selected.set(d) });
      },
      error: (err) => {
        this.sendingId.set(null);
        this.actionError.set(err?.error?.message || err?.error?.error || 'No se pudo enviar la baja a SUNAT.');
        this.load();
      },
    });
  }

  resumenDiario(v: VentaListItem): void {
    if (typeof window !== 'undefined' && !window.confirm(`¿Enviar resumen diario para anular ${v.serie}-${this.padCorr(v.correlativo)}?`)) return;
    this.actionError.set(''); this.actionMessage.set(''); this.sendingId.set(v.id);
    this.api.resumenDiario(v.id).subscribe({
      next: (res) => {
        this.sendingId.set(null);
        const msg = res?.mensaje || (res?.processing ? 'Resumen diario en proceso' : res?.accepted ? 'Resumen aceptado' : res?.estado || 'Procesado');
        this.actionMessage.set(`Resumen diario ${v.serie}-${this.padCorr(v.correlativo)}: ${msg}${res?.ticket ? ` (ticket ${res.ticket})` : ''}`);
        this.load();
        if (this.selected() && String(this.selected()!.id) === String(v.id)) this.api.getOne(v.id).subscribe({ next: d => this.selected.set(d) });
      },
      error: (err) => {
        this.sendingId.set(null);
        this.actionError.set(err?.error?.message || err?.error?.error || 'No se pudo enviar el resumen diario.');
        this.load();
      },
    });
  }

  openNota(v: VentaListItem, tipo: '07' | '08'): void {
    this.noteOpen.set(true);
    this.noteLoading.set(true);
    this.noteSaving.set(false);
    this.noteError.set('');
    this.noteRef.set(v as VentaDetail);
    this.noteTipo.set(tipo);
    this.noteFecha.set(this.today());
    this.noteMotivos.set([]);
    this.noteMotivo.set('');
    this.noteSeries.set([]);
    this.noteSerie.set('');
    this.noteDetalles.set([]);
    forkJoin({
      detail: this.api.getOne(v.id),
      motives: this.api.getNoteMotives(tipo),
      series: this.api.getSeries(tipo, v.tipo_documento_codigo),
    }).subscribe({
      next: ({ detail, motives, series }) => {
        this.noteRef.set(detail);
        this.noteMotivos.set(motives ?? []);
        this.noteMotivo.set(motives?.[0]?.codigo ?? '');
        this.noteSeries.set(series ?? []);
        this.noteSerie.set(series?.[0]?.serie ?? '');
        this.noteDetalles.set((detail.detalles ?? []).map((d) => {
          const precio = this.toNum(d.precio_unitario);
          const igvPct = this.toNum(d.igv_porcentaje ?? 18);
          const valor = d.valor_unitario != null ? this.toNum(d.valor_unitario) : +(precio / (1 + igvPct / 100)).toFixed(10);
          return {
            producto_id: d.producto_id != null ? Number(d.producto_id) : undefined,
            codigo_producto: d.codigo_producto ?? null,
            codigo_sunat: d.codigo_sunat ?? null,
            descripcion: d.descripcion,
            unidad_codigo: d.unidad_codigo || 'NIU',
            cantidad: Number(d.cantidad ?? 1),
            valor_unitario: valor,
            precio_unitario: precio,
            descuento: this.toNum(d.descuento),
            afectacion_igv: d.afectacion_igv || 'GRAVADO',
            codigo_afectacion: d.codigo_afectacion || '10',
            igv_porcentaje: igvPct,
          };
        }));
        this.noteLoading.set(false);
      },
      error: (err) => {
        this.noteLoading.set(false);
        this.noteError.set(err?.error?.message || err?.error?.error || 'No se pudo preparar la nota.');
      },
    });
  }

  changeNoteTipo(tipo: '07' | '08'): void {
    if (this.noteTipo() === tipo) return;
    this.noteTipo.set(tipo);
    this.noteError.set('');
    this.noteMotivo.set('');
    const ref = this.noteRef();
    if (!ref) return;
    forkJoin({
      motives: this.api.getNoteMotives(tipo),
      series: this.api.getSeries(tipo, ref.tipo_documento_codigo),
    }).subscribe({
      next: ({ motives, series }) => {
        this.noteMotivos.set(motives ?? []);
        this.noteMotivo.set(motives?.[0]?.codigo ?? '');
        this.noteSeries.set(series ?? []);
        this.noteSerie.set(series?.[0]?.serie ?? '');
      },
      error: () => this.noteError.set('No se pudieron cargar motivos o series para la nota.'),
    });
  }

  updateNoteDetail(index: number, field: keyof NoteDetailDraft, value: string | number): void {
    const numeric = field === 'cantidad' || field === 'valor_unitario' || field === 'precio_unitario' || field === 'descuento' || field === 'igv_porcentaje';
    const nextVal = numeric ? (Number(value) || 0) : String(value ?? '');
    this.noteDetalles.update((rows) => rows.map((row, i) => i === index ? { ...row, [field]: nextVal } : row));
  }

  submitNota(): void {
    const ref = this.noteRef();
    if (!ref) { this.noteError.set('No hay comprobante de referencia.'); return; }
    if (!this.noteSerie()) { this.noteError.set('No hay serie disponible para la nota.'); return; }
    if (!this.noteMotivo()) { this.noteError.set('Selecciona un motivo.'); return; }
    const detalles = this.noteDetalles();
    if (!detalles.length) { this.noteError.set('La nota debe tener al menos un ítem.'); return; }
    if (detalles.some((d) => !d.descripcion.trim() || !(Number(d.cantidad) > 0))) {
      this.noteError.set('Revisa la descripción y cantidad de los ítems.');
      return;
    }
    const corrRef = Number(String(ref.correlativo ?? '').replace(/\D/g, ''));
    const payload = {
      tipo_documento_codigo: this.noteTipo(),
      serie: this.noteSerie(),
      fecha_emision: new Date(this.noteFecha() + 'T00:00:00').toISOString(),
      moneda: ref.moneda || 'PEN',
      forma_pago: 'CONTADO',
      referencia_venta_id: Number(ref.id),
      referencia_tipo_documento_codigo: ref.tipo_documento_codigo,
      referencia_serie: ref.serie,
      referencia_correlativo: String(corrRef),
      motivo_nc_nd_codigo: this.noteMotivo(),
      detalles: detalles.map((d) => ({
        producto_id: d.producto_id,
        codigo_producto: d.codigo_producto,
        codigo_sunat: d.codigo_sunat,
        descripcion: d.descripcion,
        unidad_codigo: d.unidad_codigo,
        cantidad: Number(d.cantidad),
        valor_unitario: Number(d.valor_unitario),
        precio_unitario: Number(d.precio_unitario),
        descuento: Number(d.descuento || 0),
        afectacion_igv: d.afectacion_igv,
        codigo_afectacion: d.codigo_afectacion,
        igv_porcentaje: Number(d.igv_porcentaje),
      })),
    };
    this.noteSaving.set(true);
    this.noteError.set('');
    this.api.create(payload).subscribe({
      next: (res) => {
        this.noteSaving.set(false);
        this.noteOpen.set(false);
        const msg = res?.serie ? `Nota registrada: ${res.serie}-${this.padCorr(res.correlativo)}` : 'Nota registrada.';
        this.actionMessage.set(msg);
        this.selected.set(res ?? null);
        this.load();
      },
      error: (err) => {
        this.noteSaving.set(false);
        const msg = err?.error?.message || err?.error?.error || 'No se pudo emitir la nota.';
        this.noteError.set(typeof msg === 'string' ? msg : 'No se pudo emitir la nota.');
      },
    });
  }

  closeNota(): void {
    this.noteOpen.set(false);
    this.noteError.set('');
  }

  private today(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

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
  estadoLabel(v?: string): string { return ({ BORRADOR: 'Borrador', EMITIDO: 'Emitido', ANULADO: 'Anulado' } as Record<string,string>)[v ?? ''] ?? (v || '—'); }
  estadoBadge(v?: string): string { return ({ BORRADOR: 'bg-slate-200 text-slate-700', EMITIDO: 'bg-emerald-100 text-emerald-800', ANULADO: 'bg-red-100 text-red-700' } as Record<string,string>)[v ?? ''] ?? 'bg-slate-100 text-slate-700'; }
  sunatLabel(v?: string): string { return ({ PENDIENTE_ENVIO: 'Pendiente', ENVIADO: 'Enviado', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado', ANULADO: 'Anulado', OBSERVADO: 'Observado', ERROR: 'Error' } as Record<string,string>)[v ?? ''] ?? (v || '—'); }
  sunatBadge(v?: string): string { return ({ PENDIENTE_ENVIO: 'bg-amber-100 text-amber-800', ENVIADO: 'bg-blue-100 text-blue-800', ACEPTADO: 'bg-emerald-100 text-emerald-800', RECHAZADO: 'bg-red-100 text-red-700', ANULADO: 'bg-slate-200 text-slate-700', OBSERVADO: 'bg-orange-100 text-orange-800', ERROR: 'bg-red-100 text-red-700' } as Record<string,string>)[v ?? ''] ?? 'bg-slate-100 text-slate-700'; }
}

