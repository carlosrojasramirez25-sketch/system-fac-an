import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { GuiaRemisionApi, type GuiaRemision, type GuiaEstado, type SunatEstado, type ModalidadTraslado, type CreateGuiaRemisionPayload } from '../../core/guias-remision/guia-remision.api';
import { VentaApi, type VentaDetail } from '../../core/ventas/venta.api';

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

            <div class="space-y-5 px-5 py-4">
              <div class="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p class="m-0 text-[13px] font-semibold text-slate-800">Vincular venta (autocompletar)</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">Busca por tipo, serie y correlativo para traer destinatario e ítems.</p>
                  </div>
                  @if (ventaVinculada()) {
                    <span class="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">Venta vinculada: {{ ventaVinculada()?.serie }}-{{ ventaVinculada()?.correlativo }}</span>
                  }
                </div>
                <div class="mt-3 grid gap-3 sm:grid-cols-[160px_140px_140px_auto_auto] sm:items-end">
                  <label class="block text-[12px] font-medium text-slate-600">Tipo
                    <select [ngModel]="ventaTipo()" (ngModelChange)="ventaTipo.set($event)" class="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] outline-none focus:border-[#714B67]">
                      <option value="01">Factura (01)</option>
                      <option value="03">Boleta (03)</option>
                    </select>
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">Serie
                    <input [ngModel]="ventaSerie()" (ngModelChange)="ventaSerie.set($event)" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="F001 / B001" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">Correlativo
                    <input [ngModel]="ventaCorrelativo()" (ngModelChange)="ventaCorrelativo.set($event)" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="1" inputmode="numeric" />
                  </label>
                  <button type="button" (click)="buscarVenta()" [disabled]="ventaLookupLoading()" class="inline-flex h-9 items-center justify-center rounded bg-slate-800 px-4 text-[13px] font-semibold text-white hover:bg-slate-900 disabled:opacity-60">{{ ventaLookupLoading() ? 'Buscando...' : 'Buscar' }}</button>
                  <button type="button" (click)="limpiarVenta()" class="inline-flex h-9 items-center justify-center rounded border border-slate-300 bg-white px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Limpiar</button>
                </div>
                @if (ventaLookupError()) { <p class="m-0 mt-2 text-[12px] text-red-600">{{ ventaLookupError() }}</p> }
              </div>

              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label class="block text-[12px] font-medium text-slate-600">Serie (guía)
                  <input [(ngModel)]="form.serie" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="T001" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Motivo
                  <select [(ngModel)]="form.guia_motivo_codigo" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]">
                    <option value="01">01 - Venta</option>
                    <option value="02">02 - Compra</option>
                    <option value="04">04 - Traslado entre establecimientos</option>
                    <option value="08">08 - Importación</option>
                    <option value="09">09 - Exportación</option>
                    <option value="13">13 - Otros</option>
                  </select>
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Fecha emisión
                  <input type="date" [(ngModel)]="form.fecha_emision" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Fecha traslado
                  <input type="date" [(ngModel)]="form.fecha_traslado" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Modalidad
                  <select [(ngModel)]="form.modalidad_traslado" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]">
                    <option value="PRIVADO">PRIVADO</option>
                    <option value="PUBLICO">PUBLICO</option>
                  </select>
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Peso total
                  <input type="number" step="0.001" [(ngModel)]="form.peso_total" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Unidad peso
                  <input [(ngModel)]="form.unidad_peso" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="KGM" />
                </label>
              </div>

              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block text-[12px] font-medium text-slate-600">Punto de partida
                  <input [(ngModel)]="form.punto_partida" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Punto de llegada
                  <input [(ngModel)]="form.punto_llegada" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Ubigeo partida
                  <input [(ngModel)]="form.ubigeo_partida" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Ubigeo llegada
                  <input [(ngModel)]="form.ubigeo_llegada" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
              </div>

              <div class="grid gap-3 sm:grid-cols-3">
                <label class="block text-[12px] font-medium text-slate-600">Tipo doc. destinatario
                  <input [(ngModel)]="form.destinatario_tipo_doc_codigo" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="6" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Nro doc. destinatario
                  <input [(ngModel)]="form.destinatario_nro_doc" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Destinatario
                  <input [(ngModel)]="form.destinatario_nombre" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
              </div>

              <label class="block text-[12px] font-medium text-slate-600">Observación
                <input [(ngModel)]="form.observacion" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
              </label>

              <div>
                <div class="mb-2 flex items-center justify-between">
                  <p class="m-0 text-[13px] font-semibold text-slate-800">Detalle</p>
                  <button type="button" (click)="addDetalle()" class="text-[12px] font-medium text-blue-600 hover:underline">+ Agregar ítem</button>
                </div>
                <div class="overflow-x-auto rounded border border-slate-200">
                  <table class="w-full min-w-[640px] text-left">
                    <thead><tr class="bg-slate-50 text-[12px] text-slate-600">
                      <th class="px-3 py-2 font-semibold">#</th>
                      <th class="px-3 py-2 font-semibold">Descripción</th>
                      <th class="px-3 py-2 font-semibold">Código</th>
                      <th class="px-3 py-2 font-semibold">Und.</th>
                      <th class="px-3 py-2 font-semibold">Cantidad</th>
                      <th class="px-3 py-2"></th>
                    </tr></thead>
                    <tbody>
                      @for (d of detalles(); track $index; let i = $index) {
                        <tr class="border-t border-slate-100">
                          <td class="px-3 py-2 text-[12px] text-slate-500">{{ i + 1 }}</td>
                          <td class="px-3 py-2"><input [(ngModel)]="d.descripcion" class="h-8 w-full rounded border border-slate-300 px-2 text-[12px]" /></td>
                          <td class="px-3 py-2"><input [(ngModel)]="d.codigo_producto" class="h-8 w-full rounded border border-slate-300 px-2 text-[12px]" /></td>
                          <td class="px-3 py-2"><input [(ngModel)]="d.unidad_codigo" class="h-8 w-20 rounded border border-slate-300 px-2 text-[12px]" /></td>
                          <td class="px-3 py-2"><input type="number" min="0.001" step="0.001" [(ngModel)]="d.cantidad" class="h-8 w-24 rounded border border-slate-300 px-2 text-[12px]" /></td>
                          <td class="px-3 py-2 text-right"><button type="button" (click)="removeDetalle(i)" class="text-[12px] text-red-600 hover:underline" [disabled]="detalles().length <= 1">Quitar</button></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>

              @if (saveError()) { <p class="m-0 rounded bg-red-50 px-3 py-2 text-[12px] text-red-700">{{ saveError() }}</p> }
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

  readonly estadoTabs: { label: string; value: 'TODOS' | GuiaEstado }[] = [
    { label: 'Todas', value: 'TODOS' },
    { label: 'Borradores', value: 'BORRADOR' },
    { label: 'Emitidas', value: 'EMITIDO' },
    { label: 'Anuladas', value: 'ANULADO' },
  ];

  readonly guias = signal<GuiaRemision[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal('');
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

  constructor() { this.load(); }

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
  readonly detalles = signal<DetalleForm[]>([this.emptyDetalle()]);
  readonly ventaTipo = signal<'01' | '03'>('01');
  readonly ventaSerie = signal('');
  readonly ventaCorrelativo = signal('');
  readonly ventaLookupLoading = signal(false);
  readonly ventaLookupError = signal('');
  readonly ventaVinculada = signal<VentaDetail | null>(null);
  form: {
    serie: string; guia_motivo_codigo: string; fecha_emision: string; fecha_traslado: string;
    modalidad_traslado: ModalidadTraslado; punto_partida: string; ubigeo_partida: string;
    punto_llegada: string; ubigeo_llegada: string; destinatario_tipo_doc_codigo: string;
    destinatario_nro_doc: string; destinatario_nombre: string; peso_total: number | null;
    unidad_peso: string; observacion: string; venta_id: number | null;
  } = this.emptyForm();

  private emptyDetalle(): DetalleForm { return { descripcion: '', cantidad: 1, unidad_codigo: 'NIU', codigo_producto: '', producto_id: null }; }
  private emptyForm() {
    const today = new Date().toISOString().slice(0, 10);
    return { serie: 'T001', guia_motivo_codigo: '01', fecha_emision: today, fecha_traslado: today, modalidad_traslado: 'PRIVADO' as ModalidadTraslado, punto_partida: '', ubigeo_partida: '', punto_llegada: '', ubigeo_llegada: '', destinatario_tipo_doc_codigo: '6', destinatario_nro_doc: '', destinatario_nombre: '', peso_total: null as number | null, unidad_peso: 'KGM', observacion: '', venta_id: null as number | null };
  }

  openCreate(): void { this.form = this.emptyForm(); this.detalles.set([this.emptyDetalle()]); this.saveError.set(''); this.ventaTipo.set('01'); this.ventaSerie.set(''); this.ventaCorrelativo.set(''); this.ventaLookupError.set(''); this.ventaVinculada.set(null); this.showCreate.set(true); }
  closeCreate(): void { if (!this.saving()) this.showCreate.set(false); }
  addDetalle(): void { this.detalles.update((d) => [...d, this.emptyDetalle()]); }
  removeDetalle(i: number): void { this.detalles.update((d) => d.length > 1 ? d.filter((_, idx) => idx !== i) : d); }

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
      detalles: dets,
    };

    this.saving.set(true); this.saveError.set('');
    this.api.create(payload).subscribe({
      next: () => { this.saving.set(false); this.showCreate.set(false); this.page.set(1); this.load(); },
      error: (err) => { this.saving.set(false); this.saveError.set(err?.error?.message || err?.error?.error || 'No se pudo crear la guía.'); },
    });
  }

  buscarVenta(): void {
    const serie = this.ventaSerie().trim();
    const corrStr = this.ventaCorrelativo().trim();
    const corr = Number(corrStr);
    if (!serie || !corrStr || !Number.isFinite(corr) || corr <= 0) {
      this.ventaLookupError.set('Ingresa tipo, serie y correlativo.'); return;
    }
    this.ventaLookupLoading.set(true); this.ventaLookupError.set(''); this.ventaVinculada.set(null);
    this.ventaApi.list({ tipo_documento_codigo: this.ventaTipo(), serie, correlativo: corr, page: 1, limit: 5 }).subscribe({
      next: (res) => {
        const found = (res.data ?? [])[0];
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

  setEstadoFilter(v: 'TODOS' | GuiaEstado): void { this.estadoFilter.set(v); this.page.set(1); this.load(); }
  onSearchChange(v: string): void { this.search.set(v); this.debounceLoad(); }
  onSerieChange(v: string): void { this.serieFilter.set(v); this.debounceLoad(); }
  onCorrelativoChange(v: string): void { this.correlativoFilter.set(v.replace(/\D/g, '')); this.debounceLoad(); }
  onTipoChange(v: '' | '01' | '03'): void { this.tipoFilter.set(v); this.page.set(1); this.load(); }
  private debounceLoad(): void { if (this.searchTimer) clearTimeout(this.searchTimer); this.searchTimer = setTimeout(() => { this.page.set(1); this.load(); }, 300); }
  clearFilters(): void { this.search.set(''); this.serieFilter.set(''); this.correlativoFilter.set(''); this.tipoFilter.set(''); this.estadoFilter.set('TODOS'); this.page.set(1); this.load(); }
  prevPage(): void { if (this.page() > 1) { this.page.update((p) => p - 1); this.load(); } }
  nextPage(): void { if (this.page() < this.lastPage()) { this.page.update((p) => p + 1); this.load(); } }

  estadoLabel(v: GuiaEstado): string { return ({ BORRADOR: 'Borrador', EMITIDO: 'Emitido', ANULADO: 'Anulado', ERROR: 'Error' } as Record<string,string>)[v] ?? v; }
  estadoBadge(v: GuiaEstado): string { return ({ BORRADOR: 'bg-slate-200 text-slate-700', EMITIDO: 'bg-emerald-100 text-emerald-800', ANULADO: 'bg-red-100 text-red-700', ERROR: 'bg-amber-100 text-amber-800' } as Record<string,string>)[v] ?? 'bg-slate-100 text-slate-700'; }
  sunatLabel(v?: SunatEstado): string { return ({ PENDIENTE_ENVIO: 'Pendiente', ENVIADO: 'Enviado', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado', ANULADO: 'Anulado' } as Record<string,string>)[v ?? 'PENDIENTE_ENVIO'] ?? 'Pendiente'; }
  sunatBadge(v?: SunatEstado): string { return ({ PENDIENTE_ENVIO: 'bg-amber-100 text-amber-800', ENVIADO: 'bg-blue-100 text-blue-800', ACEPTADO: 'bg-emerald-100 text-emerald-800', RECHAZADO: 'bg-red-100 text-red-700', ANULADO: 'bg-slate-200 text-slate-700' } as Record<string,string>)[v ?? 'PENDIENTE_ENVIO'] ?? 'bg-slate-100 text-slate-700'; }
  motivoLabel(code: string): string { return ({ '01': 'Venta', '02': 'Compra', '04': 'Traslado entre establecimientos', '08': 'Importación', '09': 'Exportación', '13': 'Otros' } as Record<string,string>)[code] ?? code; }
}
