import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { GuiaRemisionApi, type GuiaRemision, type GuiaEstado, type SunatEstado, type ModalidadTraslado, type CreateGuiaRemisionPayload } from '../../core/guias-remision/guia-remision.api';
import { VentaApi, type VentaDetail } from '../../core/ventas/venta.api';
import { SucursalApi } from '../../core/auth/sucursal.api';
import { AuthService } from '../../core/auth/auth.service';
import { ConsultaApi } from '../../core/consulta/consulta.api';
import { ClienteApi, type Cliente } from '../../core/clientes/cliente.api';

interface DetalleForm { descripcion: string; cantidad: number; unidad_codigo: string; codigo_producto: string; producto_id?: number | null; }

@Component({
  selector: 'app-guias-remision-page',
  imports: [FormsModule, DatePipe],
  template: `
    <div class="space-y-4">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Guías</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ total() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Registros encontrados</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Emitidas</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-emerald-700">{{ emitidas() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">En la página actual</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Pendientes SUNAT</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-amber-700">{{ pendientesSunat() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Por enviar/aceptar</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Anuladas</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-red-600">{{ anuladas() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">En la página actual</p>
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
          <div class="flex flex-1 flex-col gap-3 md:flex-row md:items-center md:flex-wrap">
            <select [ngModel]="tipoFilter()" (ngModelChange)="onTipoChange($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-700 outline-none transition hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 md:w-44">
              <option value="">Tipo: Todos</option>
              <option value="01">Factura</option>
              <option value="03">Boleta</option>
            </select>
            <input [ngModel]="serieFilter()" (ngModelChange)="onSerieChange($event)" type="text" placeholder="Serie (ej. T001)"
              class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 md:w-36" />
            <input [ngModel]="correlativoFilter()" (ngModelChange)="onCorrelativoChange($event)" type="text" inputmode="numeric" placeholder="Correlativo"
              class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 md:w-32" />
            <div class="relative w-full md:max-w-xs">
              <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
              <input [ngModel]="search()" (ngModelChange)="onSearchChange($event)" type="text" placeholder="Destinatario..."
                class="h-9 w-full rounded border border-slate-300 bg-white pl-9 pr-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
            </div>
            <button type="button" (click)="clearFilters()" class="inline-flex h-9 items-center justify-center rounded px-3 text-[13px] font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900">Limpiar</button>
          </div>
          <button type="button" (click)="openCreate()" class="inline-flex h-9 items-center gap-2 rounded bg-blue-600 px-3.5 text-[13px] font-semibold text-white transition hover:bg-blue-700">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
            Nueva guía
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr class="border-b border-slate-300 bg-[#f8f9fa]">
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Guía</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Destinatario</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Emisión / Traslado</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Motivo</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">SUNAT</th>
                <th class="px-4 py-2.5 text-[13px] font-semibold text-slate-700">Estado</th>
              </tr>
            </thead>
            <tbody>
              @for (g of guias(); track g.id) {
                <tr class="border-b border-slate-200 bg-white transition-colors duration-100 hover:bg-[#eef5ff]">
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-semibold text-slate-900">{{ g.serie }}-{{ g.correlativo ?? '—' }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">Guía de remisión</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-medium text-slate-900">{{ g.destinatario_nombre || '—' }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ g.destinatario_nro_doc || 'Sin documento' }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-700">
                    <p class="m-0">{{ g.fecha_emision | date:'dd/MM/yyyy' }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">Traslado: {{ g.fecha_traslado ? (g.fecha_traslado | date:'dd/MM/yyyy') : '—' }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-700">{{ motivoLabel(g.guia_motivo_codigo) }}</td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <span class="inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium" [class]="sunatBadge(g.sunat_estado)">{{ sunatLabel(g.sunat_estado) }}</span>
                  </td>
                  <td class="px-4 py-3">
                    <span class="inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium" [class]="estadoBadge(g.estado)">{{ estadoLabel(g.estado) }}</span>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-5 py-14">
                    <div class="mx-auto flex max-w-sm flex-col items-center text-center">
                      <div class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125"/></svg>
                      </div>
                      <p class="m-0 mt-4 text-[13px] font-medium text-slate-800">{{ loading() ? 'Cargando guías...' : 'No se encontraron guías de remisión' }}</p>
                      <p class="m-0 mt-1 text-[13px] text-slate-500">{{ loading() ? 'Espere un momento.' : (loadError() || 'Aún no hay registros.') }}</p>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="flex flex-col gap-2 border-t border-slate-300 bg-[#f8f9fa] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p class="m-0 text-[13px] text-slate-600">{{ guias().length }} / {{ total() }}</p>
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

      @if (showCreate()) {
        <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/45 p-4 sm:p-6">
          <div class="w-full max-w-4xl rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
            <div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 class="m-0 text-base font-semibold text-slate-900">Nueva guía de remisión</h2>
                <p class="m-0 mt-0.5 text-[12px] text-slate-500">Crea la guía (cabecera + detalle) usando el backend.</p>
              </div>
              <button type="button" (click)="closeCreate()" class="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800">✕</button>
            </div>

            <div class="space-y-4 px-5 py-4">

              <section class="rounded-xl border border-slate-200 bg-white">
                <div class="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                  <div class="flex items-center gap-2">
                    <span class="grid h-7 w-7 place-items-center rounded-lg bg-[#f3eef2] text-[#714B67]">
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"/></svg>
                    </span>
                    <div>
                      <p class="m-0 text-[13px] font-semibold text-slate-900">Documento</p>
                      <p class="m-0 text-[11px] text-slate-500">Datos principales de la guia y venta vinculada</p>
                    </div>
                  </div>
                  @if (ventaVinculada()) {
                    <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                      <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                      Venta {{ ventaVinculada()?.serie }}-{{ padCorr(ventaVinculada()?.correlativo) }}
                    </span>
                  }
                </div>
                <div class="space-y-4 p-4">
                  <div class="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <p class="m-0 mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">Vincular venta (opcional)</p>
                    <div class="grid gap-3 sm:grid-cols-[150px_minmax(0,140px)_minmax(0,160px)_auto_auto] sm:items-end">
                      <label class="block text-[12px] font-medium text-slate-600">Tipo
                        <select [ngModel]="ventaTipo()" (ngModelChange)="ventaTipo.set($event)" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]">
                          <option value="2">Factura</option>
                          <option value="1">Boleta</option>
                        </select>
                      </label>
                      <label class="block text-[12px] font-medium text-slate-600">Serie
                        <input [ngModel]="ventaSerie()" (ngModelChange)="ventaSerie.set($event)" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="F001" />
                      </label>
                      <label class="block text-[12px] font-medium text-slate-600">Correlativo
                        <input [ngModel]="ventaCorrelativo()" (ngModelChange)="ventaCorrelativo.set($event)" (blur)="formatCorrelativoInput()" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="00000001" inputmode="numeric" />
                      </label>
                      <button type="button" (click)="buscarVenta()" [disabled]="ventaLookupLoading()" class="inline-flex h-9 items-center justify-center gap-2 rounded bg-[#714B67] px-4 text-[13px] font-semibold text-white hover:bg-[#5f3f57] disabled:opacity-60">
                        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
                        {{ ventaLookupLoading() ? 'Buscando...' : 'Buscar venta' }}
                      </button>
                      <button type="button" (click)="limpiarVenta()" class="inline-flex h-9 items-center justify-center rounded border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-600 hover:bg-slate-50">Limpiar</button>
                    </div>
                    @if (ventaLookupError()) { <p class="m-0 mt-2 text-[12px] text-red-600">{{ ventaLookupError() }}</p> }
                  </div>

                  <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <label class="block text-[12px] font-medium text-slate-600">Serie guia <span class="text-red-500">*</span>
                      <input [(ngModel)]="form.serie" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="T001" />
                    </label>
                    <label class="block text-[12px] font-medium text-slate-600">Motivo de traslado <span class="text-red-500">*</span>
                      <select [(ngModel)]="form.guia_motivo_codigo" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]">
                        <option value="01">01 - Venta</option>
                        <option value="02">02 - Compra</option>
                        <option value="04">04 - Traslado entre establecimientos</option>
                        <option value="08">08 - Importacion</option>
                        <option value="09">09 - Exportacion</option>
                        <option value="13">13 - Otros</option>
                      </select>
                    </label>
                    <label class="block text-[12px] font-medium text-slate-600">Fecha emision <span class="text-red-500">*</span>
                      <input type="date" [(ngModel)]="form.fecha_emision" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                    </label>
                    <label class="block text-[12px] font-medium text-slate-600">Fecha traslado
                      <input type="date" [(ngModel)]="form.fecha_traslado" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                    </label>
                  </div>
                </div>
              </section>

              <section class="rounded-xl border border-slate-200 bg-white">
                <div class="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
                  <span class="grid h-7 w-7 place-items-center rounded-lg bg-[#f3eef2] text-[#714B67]">
                    <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"/></svg>
                  </span>
                  <div>
                    <p class="m-0 text-[13px] font-semibold text-slate-900">Traslado y transporte</p>
                    <p class="m-0 text-[11px] text-slate-500">Modalidad, ruta y responsable del traslado</p>
                  </div>
                </div>
                <div class="space-y-4 p-4">
                  <div>
                    <p class="m-0 mb-2 text-[12px] font-medium text-slate-600">Modalidad de traslado <span class="text-red-500">*</span></p>
                    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button type="button" (click)="form.modalidad_traslado = 'PRIVADO'" class="flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition" [class]="form.modalidad_traslado === 'PRIVADO' ? 'border-[#714B67] bg-[#faf6f9] ring-1 ring-[#714B67]/25 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'">
                        <span class="grid h-10 w-10 shrink-0 place-items-center rounded-lg" [class]="form.modalidad_traslado === 'PRIVADO' ? 'bg-[#714B67] text-white' : 'bg-slate-100 text-slate-500'">
                          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"/></svg>
                        </span>
                        <span class="min-w-0 flex-1">
                          <span class="block text-[13px] font-semibold" [class]="form.modalidad_traslado === 'PRIVADO' ? 'text-[#5a3b52]' : 'text-slate-800'">Transporte privado</span>
                          <span class="block text-[11px] text-slate-500">Vehiculo y conductor propios</span>
                        </span>
                        @if (form.modalidad_traslado === 'PRIVADO') { <span class="ml-auto text-[#714B67]"><svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z" clip-rule="evenodd"/></svg></span> }
                      </button>
                      <button type="button" (click)="form.modalidad_traslado = 'PUBLICO'" class="flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition" [class]="form.modalidad_traslado === 'PUBLICO' ? 'border-[#714B67] bg-[#faf6f9] ring-1 ring-[#714B67]/25 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'">
                        <span class="grid h-10 w-10 shrink-0 place-items-center rounded-lg" [class]="form.modalidad_traslado === 'PUBLICO' ? 'bg-[#714B67] text-white' : 'bg-slate-100 text-slate-500'">
                          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 7.5h7.5m-7.5 3H12m-6.75 3h1.5m12 0h1.5m-3.75 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-9 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0ZM3.75 6h11.25l2.69 4.484c.2.333.31.714.31 1.103V15a.75.75 0 0 1-.75.75h-1.5m-9 0H5.25A.75.75 0 0 1 4.5 15V6.75A.75.75 0 0 1 5.25 6h-.75 0Z"/></svg>
                        </span>
                        <span class="min-w-0 flex-1">
                          <span class="block text-[13px] font-semibold" [class]="form.modalidad_traslado === 'PUBLICO' ? 'text-[#5a3b52]' : 'text-slate-800'">Transporte publico</span>
                          <span class="block text-[11px] text-slate-500">Empresa transportista registrada (MTC)</span>
                        </span>
                        @if (form.modalidad_traslado === 'PUBLICO') { <span class="ml-auto text-[#714B67]"><svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z" clip-rule="evenodd"/></svg></span> }
                      </button>
                    </div>
                  </div>

                  <div class="rounded-lg border border-slate-200 p-3">
                    <p class="m-0 mb-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">Punto de partida</p>
                    <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
                      <label class="block text-[12px] font-medium text-slate-600">Direccion <span class="text-red-500">*</span>
                        <input [(ngModel)]="form.punto_partida" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Direccion de origen" />
                      </label>
                      <label class="block text-[12px] font-medium text-slate-600">Ubigeo
                        <input [(ngModel)]="form.ubigeo_partida" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="000000" />
                      </label>
                    </div>
                  </div>

                  <div class="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                    <div class="mb-3 flex items-center justify-between gap-2">
                      <p class="m-0 text-[12px] font-semibold text-slate-800">{{ form.modalidad_traslado === 'PUBLICO' ? 'Empresa transportista' : 'Conductor y vehiculo' }}</p>
                      <span class="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide" [class]="form.modalidad_traslado === 'PUBLICO' ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' : 'bg-violet-50 text-violet-700 ring-1 ring-violet-200'">{{ form.modalidad_traslado === 'PUBLICO' ? 'Publico' : 'Privado' }}</span>
                    </div>
                    @if (form.modalidad_traslado === 'PRIVADO') {
                      <div class="space-y-3">
                        <label class="inline-flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[12px] text-slate-700 cursor-pointer">
                          <input type="checkbox" [(ngModel)]="form.vehiculo_m1_l" class="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#714B67] focus:ring-[#714B67]" />
                          <span>
                            <span class="block font-medium text-slate-800">Vehículo categoría M1 o L</span>
                            <span class="block text-[11px] text-slate-500">Autos/hasta 8 asientos o motos. En SUNAT no se registra placa ni datos del conductor.</span>
                          </span>
                        </label>
                        @if (!form.vehiculo_m1_l) {
                          <div class="grid gap-3 sm:grid-cols-3">
                            <label class="block text-[12px] font-medium text-slate-600">Nombre del conductor
                              <input [(ngModel)]="form.conductor_nombre" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Nombres y apellidos" />
                            </label>
                            <label class="block text-[12px] font-medium text-slate-600">N. licencia
                              <input [(ngModel)]="form.conductor_licencia" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Q00000000" />
                            </label>
                            <label class="block text-[12px] font-medium text-slate-600">Placa del vehiculo
                              <input [(ngModel)]="form.vehiculo_placa" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="ABC-123" />
                            </label>
                          </div>
                        } @else {
                          <p class="m-0 rounded-md bg-amber-50 px-3 py-2 text-[11px] text-amber-800 ring-1 ring-amber-200">Para M1/L no se consigna placa ni conductor en la GRE (según SUNAT).</p>
                        }
                      </div>
                    } @else {
                      <div class="grid gap-3 sm:grid-cols-3">
                        <label class="block text-[12px] font-medium text-slate-600">Razon social
                          <input [(ngModel)]="form.transportista_nombre" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Transportes S.A.C." />
                        </label>
                        <label class="block text-[12px] font-medium text-slate-600">RUC
                          <input [(ngModel)]="form.transportista_ruc" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="20XXXXXXXXX" />
                        </label>
                        <label class="block text-[12px] font-medium text-slate-600">Registro MTC
                          <input [(ngModel)]="form.transportista_mtc" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="N. registro" />
                        </label>
                      </div>
                    }
                  </div>
                </div>
              </section>

              <section class="rounded-xl border border-slate-200 bg-white">
                <div class="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
                  <span class="grid h-7 w-7 place-items-center rounded-lg bg-[#f3eef2] text-[#714B67]">
                    <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"/></svg>
                  </span>
                  <div>
                    <p class="m-0 text-[13px] font-semibold text-slate-900">Destinatario</p>
                    <p class="m-0 text-[11px] text-slate-500">Quien recibe los bienes</p>
                  </div>
                </div>
                <div class="space-y-3 p-4">
                  <div class="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)_auto] sm:items-end">
                    <label class="block text-[12px] font-medium text-slate-600">Tipo documento
                      <select [(ngModel)]="form.destinatario_tipo_doc_codigo" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]">
                        <option value="6">RUC</option>
                        <option value="1">DNI</option>
                        <option value="4">CE</option>
                        <option value="7">Pasaporte</option>
                        <option value="0">Otros</option>
                      </select>
                    </label>
                    <div class="relative block text-[12px] font-medium text-slate-600">N. documento
                      <input [ngModel]="form.destinatario_nro_doc" (ngModelChange)="onDestDocChange($event)" (focus)="docFocused.set(true)" (blur)="hideDocOptions()" (keydown)="onDestDocKeydown($event)" autocomplete="off" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Numero de documento" />
                      @if (docFocused() && docMatches().length > 0) {
                        <div class="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
                          @for (c of docMatches(); track c.id; let i = $index) {
                            <button type="button" (mousedown)="selectDestinatario(c)" (mouseenter)="docActiveIndex.set(i)" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[12px] transition-colors hover:bg-slate-50" [class.bg-slate-100]="docActiveIndex() === i">
                              <span class="font-medium text-slate-900">{{ c.nro_doc }}</span>
                              <span class="truncate text-[11px] text-slate-500">{{ c.razon_social }}</span>
                            </button>
                          }
                        </div>
                      }
                    </div>
                    <button type="button" (click)="buscarDestinatario()" [disabled]="destinoLookupLoading()" class="inline-flex h-9 items-center justify-center gap-2 rounded border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
                      {{ destinoLookupLoading() ? 'Buscando...' : 'Buscar' }}
                    </button>
                  </div>
                  @if (destinoLookupError()) { <p class="m-0 text-[12px] text-red-600">{{ destinoLookupError() }}</p> }
                  @if (destinoLookupMsg()) { <p class="m-0 text-[12px] text-emerald-700">{{ destinoLookupMsg() }}</p> }
                  <label class="block text-[12px] font-medium text-slate-600 sm:col-span-2">Nombre / Razon social
                    <input [(ngModel)]="form.destinatario_nombre" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Destinatario" />
                  </label>
                  <div class="grid gap-3 sm:col-span-2 sm:grid-cols-[minmax(0,1fr)_180px]">
                    <label class="block text-[12px] font-medium text-slate-600">Punto de llegada (direccion) <span class="text-red-500">*</span>
                      <input [(ngModel)]="form.punto_llegada" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Direccion de destino / entrega" />
                    </label>
                    <label class="block text-[12px] font-medium text-slate-600">Ubigeo llegada
                      <input [(ngModel)]="form.ubigeo_llegada" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="000000" />
                    </label>
                  </div>
                  <p class="m-0 text-[11px] text-slate-500 sm:col-span-2">Se autocompleta al buscar la venta o el RUC del destinatario.</p>
                </div>
              </section>

              <section class="rounded-xl border border-slate-200 bg-white">
                <div class="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                  <div class="flex items-center gap-2">
                    <span class="grid h-7 w-7 place-items-center rounded-lg bg-[#f3eef2] text-[#714B67]">
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"/></svg>
                    </span>
                    <div>
                      <p class="m-0 text-[13px] font-semibold text-slate-900">Bienes a trasladar</p>
                      <p class="m-0 text-[11px] text-slate-500">Detalle de los items de la guia</p>
                    </div>
                  </div>
                  <button type="button" (click)="addDetalle()" class="inline-flex h-8 items-center gap-1.5 rounded border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50">+ Agregar item</button>
                </div>
                <div class="overflow-x-auto">
                  <table class="w-full min-w-[640px] text-left">
                    <thead><tr class="border-b border-slate-200 bg-slate-50 text-[12px] text-slate-600">
                      <th class="px-4 py-2.5 font-semibold w-12">#</th>
                      <th class="px-4 py-2.5 font-semibold">Descripcion</th>
                      <th class="px-4 py-2.5 font-semibold w-36">Codigo</th>
                      <th class="px-4 py-2.5 font-semibold w-24">Unidad</th>
                      <th class="px-4 py-2.5 font-semibold w-28">Cantidad</th>
                      <th class="px-4 py-2.5 w-16"></th>
                    </tr></thead>
                    <tbody>
                      @for (d of detalles(); track $index; let i = $index) {
                        <tr class="border-b border-slate-100 last:border-b-0">
                          <td class="px-4 py-2 text-[12px] text-slate-500">{{ i + 1 }}</td>
                          <td class="px-4 py-2"><input [(ngModel)]="d.descripcion" class="h-8 w-full rounded border border-slate-300 px-2 text-[12px] outline-none focus:border-[#714B67]" placeholder="Descripcion del bien" /></td>
                          <td class="px-4 py-2"><input [(ngModel)]="d.codigo_producto" class="h-8 w-full rounded border border-slate-300 px-2 text-[12px] outline-none focus:border-[#714B67]" /></td>
                          <td class="px-4 py-2"><input [(ngModel)]="d.unidad_codigo" class="h-8 w-full rounded border border-slate-300 px-2 text-[12px] outline-none focus:border-[#714B67]" /></td>
                          <td class="px-4 py-2"><input type="number" min="0.001" step="0.001" [(ngModel)]="d.cantidad" class="h-8 w-full rounded border border-slate-300 px-2 text-[12px] outline-none focus:border-[#714B67]" /></td>
                          <td class="px-4 py-2 text-right"><button type="button" (click)="removeDetalle(i)" class="text-[12px] font-medium text-red-600 hover:text-red-700 hover:underline">Quitar</button></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
                <div class="grid gap-3 border-t border-slate-200 bg-slate-50/50 p-4 sm:grid-cols-[180px_120px_minmax(0,1fr)]">
                  <label class="block text-[12px] font-medium text-slate-600">Peso total
                    <input type="number" step="0.001" [(ngModel)]="form.peso_total" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="0.000" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">Unidad
                    <input [(ngModel)]="form.unidad_peso" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="KGM" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">Observacion
                    <input [(ngModel)]="form.observacion" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Nota opcional para la guia" />
                  </label>
                </div>
              </section>

              @if (saveError()) { <p class="m-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">{{ saveError() }}</p> }
            </div>
            <div class="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button type="button" (click)="closeCreate()" class="inline-flex h-9 items-center rounded border border-slate-300 bg-white px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Cancelar</button>
              <button type="button" (click)="save()" [disabled]="saving()" class="inline-flex h-9 items-center rounded bg-blue-600 px-4 text-[13px] font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{{ saving() ? 'Guardando...' : 'Guardar guía' }}</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class GuiasRemisionPage {
  private readonly api = inject(GuiaRemisionApi);
  private readonly ventaApi = inject(VentaApi);
  private readonly sucursalApi = inject(SucursalApi);
  private readonly auth = inject(AuthService);
  private readonly consultaApi = inject(ConsultaApi);
  private readonly clienteApi = inject(ClienteApi);

  readonly estadoTabs: { label: string; value: 'TODOS' | GuiaEstado }[] = [
    { label: 'Todas', value: 'TODOS' },
    { label: 'Borradores', value: 'BORRADOR' },
    { label: 'Emitidas', value: 'EMITIDO' },
    { label: 'Anuladas', value: 'ANULADO' },
  ];

  readonly guias = signal<GuiaRemision[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly actionError = signal('');
  readonly actionMessage = signal('');
  readonly sendingId = signal<string | number | null>(null);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly lastPage = signal(1);
  readonly limit = 15;
  readonly search = signal('');
  readonly serieFilter = signal('');
  readonly correlativoFilter = signal('');
  readonly tipoFilter = signal<'' | '01' | '03'>('');
  readonly estadoFilter = signal<'TODOS' | GuiaEstado>('TODOS');
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() { this.load(); this.loadClientes(); }

  private loadClientes(): void {
    this.clienteApi.list().subscribe({ next: (rows) => this.clientes.set(rows ?? []), error: () => this.clientes.set([]) });
  }

  load(): void {
    this.loading.set(true); this.loadError.set('');
    const filter: { page: number; limit: number; search?: string; estado?: GuiaEstado; serie?: string; correlativo?: number; tipo_documento_codigo?: string } = { page: this.page(), limit: this.limit };
    const q = this.search().trim(); if (q) filter.search = q;
    const serie = this.serieFilter().trim(); if (serie) filter.serie = serie;
    const corr = this.correlativoFilter().trim(); if (corr && /^\d+$/.test(corr)) filter.correlativo = Number(corr);
    if (this.tipoFilter()) filter.tipo_documento_codigo = this.tipoFilter();
    if (this.estadoFilter() !== 'TODOS') filter.estado = this.estadoFilter() as GuiaEstado;
    this.api.list(filter).subscribe({
      next: (res) => { this.guias.set(res.data ?? []); this.total.set(res.meta?.total ?? res.data?.length ?? 0); this.lastPage.set(res.meta?.lastPage ?? 1); this.loading.set(false); },
      error: (err) => { this.guias.set([]); this.total.set(0); this.lastPage.set(1); this.loading.set(false); this.loadError.set(err?.error?.message || err?.error?.error || 'No se pudo cargar guías.'); },
    });
  }

  readonly emitidas = computed(() => this.guias().filter((g) => g.estado === 'EMITIDO').length);
  readonly anuladas = computed(() => this.guias().filter((g) => g.estado === 'ANULADO').length);
  readonly pendientesSunat = computed(() => this.guias().filter((g) => (g.sunat_estado ?? 'PENDIENTE_ENVIO') === 'PENDIENTE_ENVIO' && g.estado !== 'ANULADO').length);

  readonly showCreate = signal(false);
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly detalles = signal<DetalleForm[]>([]);
  readonly ventaTipo = signal<'1' | '2'>('2');
  readonly ventaSerie = signal('');
  readonly ventaCorrelativo = signal('');
  readonly ventaLookupLoading = signal(false);
  readonly ventaLookupError = signal('');
  readonly ventaVinculada = signal<VentaDetail | null>(null);
  readonly destinoLookupLoading = signal(false);
  readonly destinoLookupError = signal('');
  readonly destinoLookupMsg = signal('');
  readonly clientes = signal<Cliente[]>([]);
  readonly docFocused = signal(false);
  readonly docActiveIndex = signal(-1);
  readonly docMatches = computed(() => {
    const q = (this.form.destinatario_nro_doc || '').trim().toLowerCase();
    if (!q) return [];
    return this.clientes()
      .filter((c) => c.activo)
      .filter((c) => (c.nro_doc || '').toLowerCase().includes(q) || (c.razon_social || '').toLowerCase().includes(q))
      .slice(0, 8);
  });
  form: {
    serie: string; guia_motivo_codigo: string; fecha_emision: string; fecha_traslado: string;
    modalidad_traslado: ModalidadTraslado; punto_partida: string; ubigeo_partida: string;
    punto_llegada: string; ubigeo_llegada: string; destinatario_tipo_doc_codigo: string;
    destinatario_nro_doc: string; destinatario_nombre: string; peso_total: number | null;
    unidad_peso: string; observacion: string; venta_id: number | null;
    conductor_nombre: string; conductor_licencia: string; vehiculo_placa: string;
    vehiculo_m1_l: boolean;
    transportista_nombre: string; transportista_ruc: string; transportista_mtc: string;
  } = this.emptyForm();

  private emptyDetalle(): DetalleForm { return { descripcion: '', cantidad: 1, unidad_codigo: 'NIU', codigo_producto: '', producto_id: null }; }
  private emptyForm() {
    const today = new Date().toISOString().slice(0, 10);
    return { serie: 'T001', guia_motivo_codigo: '01', fecha_emision: today, fecha_traslado: today, modalidad_traslado: 'PRIVADO' as ModalidadTraslado, punto_partida: '', ubigeo_partida: '', punto_llegada: '', ubigeo_llegada: '', destinatario_tipo_doc_codigo: '6', destinatario_nro_doc: '', destinatario_nombre: '', peso_total: null as number | null, unidad_peso: 'KGM', observacion: '', venta_id: null as number | null, conductor_nombre: '', conductor_licencia: '', vehiculo_placa: '', vehiculo_m1_l: false, transportista_nombre: '', transportista_ruc: '', transportista_mtc: '' };
  }

  openCreate(): void {
    this.form = this.emptyForm();
    this.detalles.set([]);
    this.saveError.set(''); this.ventaTipo.set('2'); this.ventaSerie.set(''); this.ventaCorrelativo.set('');
    this.ventaLookupError.set(''); this.ventaVinculada.set(null);
    this.showCreate.set(true);
    this.prefillPuntoPartida();
  }

  private prefillPuntoPartida(): void {
    const sucursalId = this.auth.user()?.sucursalId;
    this.sucursalApi.list().subscribe({
      next: (rows) => {
        const pick = (sucursalId ? rows.find((s) => String(s.id) === String(sucursalId)) : null) ?? rows.find((s) => s.activa) ?? rows[0];
        if (!pick) return;
        if (!this.form.punto_partida?.trim() && pick.direccion) this.form.punto_partida = pick.direccion;
        if (!this.form.ubigeo_partida?.trim() && pick.ubigeo) this.form.ubigeo_partida = pick.ubigeo;
      },
      error: () => undefined,
    });
  }
  closeCreate(): void { if (!this.saving()) this.showCreate.set(false); }
  addDetalle(): void { this.detalles.update((d) => [...d, this.emptyDetalle()]); }
  removeDetalle(i: number): void { this.detalles.update((d) => d.filter((_, idx) => idx !== i)); }

  save(): void {
    const f = this.form;
    const dets = this.detalles().map((d, i) => ({
      nro_item: i + 1,
      descripcion: d.descripcion.trim(),
      cantidad: Number(d.cantidad),
      unidad_codigo: d.unidad_codigo?.trim() || 'NIU',
      codigo_producto: d.codigo_producto?.trim() || null,
      producto_id: d.producto_id ?? null,
    })).filter((d) => d.descripcion && d.cantidad > 0);

    if (!f.serie.trim() || !f.guia_motivo_codigo || !f.fecha_emision || !f.punto_partida.trim() || !f.punto_llegada.trim()) {
      this.saveError.set('Completa serie, motivo, fecha de emisión, punto de partida y llegada.'); return;
    }
    if (!dets.length) { this.saveError.set('Agrega al menos un ítem con descripción y cantidad.'); return; }

    const transporte_snapshot = f.modalidad_traslado === 'PUBLICO'
      ? {
          empresa: f.transportista_nombre?.trim() || undefined,
          ruc: f.transportista_ruc?.trim() || undefined,
          mtc: f.transportista_mtc?.trim() || undefined,
        }
      : f.vehiculo_m1_l
        ? { categoria_vehiculo: 'M1_L' }
        : {
            conductor: f.conductor_nombre?.trim() || undefined,
            licencia: f.conductor_licencia?.trim() || undefined,
            placa: f.vehiculo_placa?.trim() || undefined,
          };
    const hasTransporte = Object.values(transporte_snapshot).some((v) => !!v);

    const payload: CreateGuiaRemisionPayload = {
      serie: f.serie.trim(),
      guia_motivo_codigo: f.guia_motivo_codigo,
      fecha_emision: new Date(f.fecha_emision).toISOString(),
      fecha_traslado: f.fecha_traslado ? new Date(f.fecha_traslado).toISOString() : null,
      modalidad_traslado: f.modalidad_traslado,
      punto_partida: f.punto_partida.trim(),
      ubigeo_partida: f.ubigeo_partida?.trim() || null,
      punto_llegada: f.punto_llegada.trim(),
      ubigeo_llegada: f.ubigeo_llegada?.trim() || null,
      destinatario_tipo_doc_codigo: f.destinatario_tipo_doc_codigo?.trim() || null,
      destinatario_nro_doc: f.destinatario_nro_doc?.trim() || null,
      destinatario_nombre: f.destinatario_nombre?.trim() || null,
      peso_total: f.peso_total != null ? Number(f.peso_total) : null,
      unidad_peso: f.unidad_peso?.trim() || 'KGM',
      observacion: f.observacion?.trim() || null,
      venta_id: f.venta_id ?? null,
      transporte_snapshot: hasTransporte ? transporte_snapshot : null,
      detalles: dets,
    };

    this.saving.set(true); this.saveError.set('');
    this.api.create(payload).subscribe({
      next: () => { this.saving.set(false); this.showCreate.set(false); this.page.set(1); this.load(); },
      error: (err) => { this.saving.set(false); this.saveError.set(err?.error?.message || err?.error?.error || 'No se pudo crear la guía.'); },
    });
  }

  formatCorrelativoInput(): void {
    const raw = this.ventaCorrelativo().trim();
    if (!raw) return;
    const n = Number(raw.replace(/\D/g, ''));
    if (Number.isFinite(n) && n > 0) this.ventaCorrelativo.set(String(Math.trunc(n)).padStart(8, '0'));
  }

  buscarVenta(): void {
    this.formatCorrelativoInput();
    const serie = this.ventaSerie().trim();
    const corrStr = this.ventaCorrelativo().trim();
    const corr = Number(corrStr);
    if (!serie || !corrStr || !Number.isFinite(corr) || corr <= 0) {
      this.ventaLookupError.set('Ingresa tipo, serie y correlativo.'); return;
    }
    this.ventaLookupLoading.set(true); this.ventaLookupError.set(''); this.ventaVinculada.set(null);
    this.ventaApi.list({ tipo_documento_codigo: this.ventaTipo(), serie, correlativo: corr, page: 1, limit: 5 }).subscribe({
      next: (res) => {
        const rows = res.data ?? [];
        const found = rows.find((v) => String(v.serie).toUpperCase() === serie.toUpperCase() && Number(v.correlativo) === corr) ?? rows[0];
        if (!found) { this.ventaLookupLoading.set(false); this.ventaLookupError.set('No se encontró la venta.'); return; }
        this.ventaApi.getOne(found.id).subscribe({
          next: (detalle) => { this.applyVenta(detalle); this.ventaLookupLoading.set(false); },
          error: () => { this.applyVenta(found as any); this.ventaLookupLoading.set(false); },
        });
      },
      error: (err) => { this.ventaLookupLoading.set(false); this.ventaLookupError.set(err?.error?.message || err?.error?.error || 'No se pudo buscar la venta.'); },
    });
  }

  private applyVenta(v: VentaDetail): void {
    this.ventaVinculada.set(v);
    this.form.venta_id = Number(v.id);
    this.form.guia_motivo_codigo = '01';
    const nombre = v.cliente?.razon_social ?? v.cliente_nombre ?? '';
    const doc = v.cliente?.nro_doc ?? v.cliente_nro_doc ?? '';
    const tipoDoc = v.cliente?.tipo_doc_codigo ?? v.cliente_tipo_doc_codigo ?? (doc.length === 11 ? '6' : doc.length === 8 ? '1' : '');
    this.form.destinatario_nombre = nombre;
    this.form.destinatario_nro_doc = doc;
    this.form.destinatario_tipo_doc_codigo = tipoDoc;

    const direccion = (v as any).cliente_direccion ?? (v as any).cliente?.direccion ?? '';
    const ubigeo = (v as any).cliente?.ubigeo ?? (v as any).cliente_ubigeo ?? '';
    if (direccion) this.form.punto_llegada = direccion;
    if (ubigeo) this.form.ubigeo_llegada = ubigeo;

    const clienteId = (v as any).cliente_id ?? v.cliente?.id ?? null;
    if (clienteId && (!direccion || !ubigeo)) {
      this.clienteApi.getOne(String(clienteId)).subscribe({
        next: (c) => {
          if (!this.form.punto_llegada && c.direccion) this.form.punto_llegada = c.direccion;
          if (!this.form.ubigeo_llegada && c.ubigeo) this.form.ubigeo_llegada = c.ubigeo;
        },
        error: () => undefined,
      });
    }

    const dets = (v.detalles ?? []).map((d) => ({
      descripcion: d.descripcion ?? '',
      cantidad: Number(d.cantidad) || 1,
      unidad_codigo: d.unidad_codigo || 'NIU',
      codigo_producto: d.codigo_producto ?? '',
      producto_id: d.producto_id != null ? Number(d.producto_id) : null,
    })).filter((d) => d.descripcion);
    if (dets.length) this.detalles.set(dets);
    this.ventaLookupError.set('');
  }

  limpiarVenta(): void {
    this.ventaVinculada.set(null);
    this.form.venta_id = null;
    this.ventaSerie.set('');
    this.ventaCorrelativo.set('');
    this.ventaLookupError.set('');
  }

  onDestDocChange(value: string): void {
    this.form.destinatario_nro_doc = (value || '').replace(/[^\dA-Za-z-]/g, '').slice(0, 20);
    this.docActiveIndex.set(-1);
    this.destinoLookupError.set(''); this.destinoLookupMsg.set('');
    const exact = this.clientes().find((c) => c.activo && c.nro_doc === this.form.destinatario_nro_doc);
    if (exact) this.selectDestinatario(exact, false);
  }

  hideDocOptions(): void { setTimeout(() => this.docFocused.set(false), 120); }

  onDestDocKeydown(event: KeyboardEvent): void {
    const options = this.docMatches();
    if (event.key === 'Escape') { this.docFocused.set(false); this.docActiveIndex.set(-1); return; }
    if (!options.length) {
      if (event.key === 'Enter') { event.preventDefault(); this.buscarDestinatario(); }
      return;
    }
    if (event.key === 'ArrowDown') { event.preventDefault(); this.docActiveIndex.set(Math.min(this.docActiveIndex() + 1, options.length - 1)); return; }
    if (event.key === 'ArrowUp') { event.preventDefault(); this.docActiveIndex.set(Math.max(this.docActiveIndex() - 1, 0)); return; }
    if (event.key === 'Enter') { event.preventDefault(); const idx = this.docActiveIndex(); this.selectDestinatario(idx >= 0 ? options[idx] : options[0]); }
  }

  selectDestinatario(c: Cliente, close = true): void {
    this.form.destinatario_tipo_doc_codigo = c.tipo_doc_codigo || this.form.destinatario_tipo_doc_codigo;
    this.form.destinatario_nro_doc = c.nro_doc || '';
    this.form.destinatario_nombre = c.razon_social || c.nombre_comercial || '';
    if (c.direccion) this.form.punto_llegada = c.direccion;
    if (c.ubigeo) this.form.ubigeo_llegada = c.ubigeo;
    this.destinoLookupError.set('');
    this.destinoLookupMsg.set(c.direccion ? 'Destinatario seleccionado (dirección autocompletada).' : 'Destinatario seleccionado.');
    if (close) { this.docFocused.set(false); this.docActiveIndex.set(-1); }
  }

  buscarDestinatario(): void {
    const doc = (this.form.destinatario_nro_doc || '').trim();
    const local = this.clientes().find((c) => c.activo && c.nro_doc === doc);
    if (local) { this.selectDestinatario(local); return; }
    if (!/^\d{11}$/.test(doc)) {
      this.destinoLookupError.set('Ingresa un RUC de 11 dígitos para buscar en SUNAT.');
      this.destinoLookupMsg.set('');
      return;
    }
    this.destinoLookupLoading.set(true); this.destinoLookupError.set(''); this.destinoLookupMsg.set('');
    this.consultaApi.consultarRuc(doc).subscribe({
      next: (res) => {
        this.form.destinatario_tipo_doc_codigo = '6';
        this.form.destinatario_nro_doc = res.ruc || doc;
        this.form.destinatario_nombre = res.razon_social || this.form.destinatario_nombre;
        if (res.direccion) this.form.punto_llegada = res.direccion;
        if (res.ubigeo) this.form.ubigeo_llegada = res.ubigeo;
        this.destinoLookupMsg.set(res.es_baja ? `Encontrado (estado: ${res.estado || 'BAJA'})` : `Encontrado: ${res.condicion || res.estado || 'ACTIVO'}`);
        this.destinoLookupLoading.set(false);
      },
      error: (err) => {
        this.destinoLookupLoading.set(false);
        this.destinoLookupError.set(err?.error?.message || err?.error?.error || 'No se pudo consultar el RUC.');
      },
    });
  }

  padCorr(v: number | string | null | undefined): string {
    if (v == null || v === '') return '-';
    const n = Number(v);
    return Number.isFinite(n) ? String(n).padStart(8, '0') : String(v);
  }

  setEstadoFilter(v: 'TODOS' | GuiaEstado): void { this.estadoFilter.set(v); this.page.set(1); this.load(); }
  onSearchChange(v: string): void { this.search.set(v); this.debounceLoad(); }
  onSerieChange(v: string): void { this.serieFilter.set(v); this.debounceLoad(); }
  onCorrelativoChange(v: string): void { this.correlativoFilter.set(v.replace(/\D/g, '')); this.debounceLoad(); }
  onTipoChange(v: '' | '01' | '03'): void { this.tipoFilter.set(v); this.page.set(1); this.load(); }
  private debounceLoad(): void { if (this.searchTimer) clearTimeout(this.searchTimer); this.searchTimer = setTimeout(() => { this.page.set(1); this.load(); }, 300); }
  clearFilters(): void { this.search.set(''); this.serieFilter.set(''); this.correlativoFilter.set(''); this.tipoFilter.set(''); this.estadoFilter.set('TODOS'); this.page.set(1); this.load(); }
  prevPage(): void { if (this.page() > 1) { this.page.update((p) => p - 1); this.load(); } }
  nextPage(): void { if (this.page() < this.lastPage()) { this.page.update((p) => p + 1); this.load(); } }

  sendSunat(g: GuiaRemision): void {
    this.actionError.set(''); this.actionMessage.set(''); this.sendingId.set(g.id);
    this.api.sendToSunat(g.id).subscribe({
      next: (res) => {
        this.sendingId.set(null);
        const msg = res?.sunat_mensaje || res?.mensaje || res?.message || res?.sunat_estado || 'Procesado';
        this.actionMessage.set(`SUNAT ${g.serie}-${g.correlativo ?? '—'}: ${msg}`);
        this.load();
      },
      error: (err) => {
        this.sendingId.set(null);
        this.actionError.set(err?.error?.message || err?.error?.error || 'No se pudo enviar la guía a SUNAT.');
        this.load();
      },
    });
  }

  estadoLabel(v: GuiaEstado): string { return ({ BORRADOR: 'Borrador', EMITIDO: 'Emitido', ANULADO: 'Anulado', ERROR: 'Error' } as Record<string,string>)[v] ?? v; }
  estadoBadge(v: GuiaEstado): string { return ({ BORRADOR: 'bg-slate-200 text-slate-700', EMITIDO: 'bg-emerald-100 text-emerald-800', ANULADO: 'bg-red-100 text-red-700', ERROR: 'bg-amber-100 text-amber-800' } as Record<string,string>)[v] ?? 'bg-slate-100 text-slate-700'; }
  sunatLabel(v?: SunatEstado): string { return ({ PENDIENTE_ENVIO: 'Pendiente', ENVIADO: 'Enviado', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado', ANULADO: 'Anulado' } as Record<string,string>)[v ?? 'PENDIENTE_ENVIO'] ?? 'Pendiente'; }
  sunatBadge(v?: SunatEstado): string { return ({ PENDIENTE_ENVIO: 'bg-amber-100 text-amber-800', ENVIADO: 'bg-blue-100 text-blue-800', ACEPTADO: 'bg-emerald-100 text-emerald-800', RECHAZADO: 'bg-red-100 text-red-700', ANULADO: 'bg-slate-200 text-slate-700' } as Record<string,string>)[v ?? 'PENDIENTE_ENVIO'] ?? 'bg-slate-100 text-slate-700'; }
  motivoLabel(code: string): string { return ({ '01': 'Venta', '02': 'Compra', '04': 'Traslado entre establecimientos', '08': 'Importación', '09': 'Exportación', '13': 'Otros' } as Record<string,string>)[code] ?? code; }
}
