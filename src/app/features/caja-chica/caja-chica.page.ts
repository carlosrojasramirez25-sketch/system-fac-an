import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { CajaChicaApi, type CajaChicaMotivo, type CajaChicaMovimiento } from '../../core/caja-chica/caja-chica.api';

@Component({
  selector: 'app-caja-chica-page',
  imports: [FormsModule, DatePipe, DecimalPipe],
  template: `
    <div class="space-y-4">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Movimientos</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ movimientos().length }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Registros en el periodo</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M3 7.5 7.5 3m0 0L12 7.5M7.5 3v13.5m13.5 0L16.5 21m0 0L12 16.5m4.5 4.5V7.5"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Ingresos</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-emerald-700">S/ {{ ingresos() | number:'1.2-2' }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Entradas registradas</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Egresos</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-rose-700">S/ {{ egresos() | number:'1.2-2' }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Salidas registradas</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Saldo</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight" [class]="saldo() >= 0 ? 'text-slate-900' : 'text-rose-700'">S/ {{ saldo() | number:'1.2-2' }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Ingresos - egresos</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M21 12a2.25 2.25 0 0 0-2.25-2.25H15a3 3 0 1 1-6 0H5.25A2.25 2.25 0 0 0 3 12m18 0v6a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 9m18 0V6a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 6v3"/></svg>
            </div>
          </div>
        </div>
      </div>

      <section class="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
        <div class="flex flex-col gap-3 border-b border-slate-300 bg-[#f8f9fa] px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 class="m-0 text-[15px] font-semibold text-slate-800">Caja chica</h2>
            <p class="m-0 mt-0.5 text-[12px] text-slate-500">Controla ingresos y egresos menores por sucursal.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <input type="date" [ngModel]="fecha()" (ngModelChange)="fecha.set($event)" class="h-9 rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-700 outline-none transition hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
            <input type="date" [ngModel]="fechal()" (ngModelChange)="fechal.set($event)" class="h-9 rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-700 outline-none transition hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
            <button type="button" (click)="clearFilters()" class="inline-flex h-9 items-center rounded px-3 text-[13px] font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900">Limpiar</button>
            <button type="button" (click)="load()" class="inline-flex h-9 items-center gap-2 rounded border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg>
              Consultar
            </button>
            <button type="button" (click)="openCreate()" class="inline-flex h-9 items-center gap-2 rounded bg-[#714B67] px-3.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#5f3f56]">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
              Nuevo movimiento
            </button>
          </div>
        </div>

        @if (error()) {
          <div class="border-b border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700">{{ error() }}</div>
        }

        <div class="overflow-x-auto">
          <table class="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr class="border-b border-slate-300 bg-[#f8f9fa]">
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Fecha</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Motivo</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Descripción</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Tipo</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Referencia</th>
                <th class="px-4 py-2.5 text-right text-[13px] font-semibold text-slate-700">Monto</th>
              </tr>
            </thead>
            <tbody>
              @for (m of movimientos(); track m.id) {
                <tr class="border-b border-slate-200 bg-white transition-colors duration-100 hover:bg-[#eef5ff]">
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-700">{{ m.fecha | date:'dd/MM/yyyy' }}</td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-medium text-slate-900">{{ m.motivo?.nombre || 'Sin motivo' }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-600">{{ m.descripcion || '-' }}</td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold" [class]="m.tipo === 'INGRESO' ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200'">
                      <span class="h-1.5 w-1.5 rounded-full bg-current"></span>
                      {{ m.tipo === 'INGRESO' ? 'Ingreso' : 'Egreso' }}
                    </span>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-600">{{ m.referencia || '-' }}</td>
                  <td class="px-4 py-3 text-right text-[13px] font-semibold tabular-nums" [class]="m.tipo === 'INGRESO' ? 'text-emerald-700' : 'text-rose-700'">
                    {{ m.tipo === 'INGRESO' ? '+' : '-' }} S/ {{ (+m.monto) | number:'1.2-2' }}
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-5 py-14">
                    <div class="mx-auto flex max-w-sm flex-col items-center text-center">
                      <div class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/></svg>
                      </div>
                      <p class="m-0 mt-4 text-[13px] font-medium text-slate-800">{{ loading() ? 'Cargando movimientos...' : 'No hay movimientos registrados' }}</p>
                      <p class="m-0 mt-1 text-[13px] text-slate-500">{{ loading() ? 'Espere un momento.' : 'Registra un ingreso o egreso para comenzar.' }}</p>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="flex items-center justify-between gap-3 border-t border-slate-300 bg-[#f8f9fa] px-4 py-2.5">
          <p class="m-0 text-[13px] text-slate-600">{{ movimientos().length }} movimiento(s)</p>
          <p class="m-0 text-[13px] text-slate-600">Saldo del periodo: <span class="font-semibold" [class]="saldo() >= 0 ? 'text-slate-900' : 'text-rose-700'">S/ {{ saldo() | number:'1.2-2' }}</span></p>
        </div>
      </section>
    </div>

    @if (showCreate()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" (click)="closeCreate()">
        <div class="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-300 bg-white shadow-2xl" (click)="$event.stopPropagation()">
          <div class="flex items-start justify-between gap-4 border-b border-slate-300 bg-[#f8f9fa] px-5 py-4">
            <div>
              <h3 class="m-0 text-[17px] font-semibold text-slate-800">Nuevo movimiento</h3>
              <p class="m-0 mt-1 text-[13px] text-slate-500">Registra un ingreso o egreso de caja chica.</p>
            </div>
            <button type="button" (click)="closeCreate()" class="grid h-8 w-8 place-items-center rounded text-slate-500 transition hover:bg-slate-200 hover:text-slate-800" aria-label="Cerrar">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
            </button>
          </div>

          <div class="space-y-5 px-5 py-5">
            <div class="grid gap-2 sm:grid-cols-2">
              <button type="button" (click)="tipo.set('INGRESO')" class="rounded-xl border px-4 py-3 text-left transition" [class]="tipo() === 'INGRESO' ? 'border-emerald-300 bg-emerald-50 ring-2 ring-emerald-500/10' : 'border-slate-200 bg-white hover:border-slate-300'">
                <p class="m-0 text-[13px] font-semibold" [class]="tipo() === 'INGRESO' ? 'text-emerald-800' : 'text-slate-800'">Ingreso</p>
                <p class="m-0 mt-1 text-[12px] text-slate-500">Entrada de dinero a caja chica.</p>
              </button>
              <button type="button" (click)="tipo.set('EGRESO')" class="rounded-xl border px-4 py-3 text-left transition" [class]="tipo() === 'EGRESO' ? 'border-rose-300 bg-rose-50 ring-2 ring-rose-500/10' : 'border-slate-200 bg-white hover:border-slate-300'">
                <p class="m-0 text-[13px] font-semibold" [class]="tipo() === 'EGRESO' ? 'text-rose-800' : 'text-slate-800'">Egreso</p>
                <p class="m-0 mt-1 text-[12px] text-slate-500">Salida o gasto de caja chica.</p>
              </button>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block text-[13px] font-medium text-slate-700">Motivo
                <select [ngModel]="motivoId()" (ngModelChange)="motivoId.set($event)" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10">
                  <option value="">Seleccionar motivo</option>
                  @for (m of motivos(); track m.id) { <option [value]="m.id">{{ m.nombre }}</option> }
                </select>
              </label>
              <label class="block text-[13px] font-medium text-slate-700">Fecha
                <input type="date" [ngModel]="formFecha()" (ngModelChange)="formFecha.set($event)" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
              </label>
              <label class="block text-[13px] font-medium text-slate-700">Monto
                <div class="relative mt-1.5">
                  <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-slate-400">S/</span>
                  <input type="number" min="0" step="0.01" [ngModel]="monto()" (ngModelChange)="monto.set(+$event)" class="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" placeholder="0.00" />
                </div>
              </label>
              <label class="block text-[13px] font-medium text-slate-700">Referencia
                <input [ngModel]="referencia()" (ngModelChange)="referencia.set($event)" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" placeholder="Opcional" />
              </label>
            </div>

            <label class="block text-[13px] font-medium text-slate-700">Descripción
              <textarea [ngModel]="descripcion()" (ngModelChange)="descripcion.set($event)" rows="3" class="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" placeholder="Detalle del movimiento"></textarea>
            </label>

            <div class="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <p class="m-0 text-[13px] font-medium text-slate-800">Agregar motivo rápido</p>
              <p class="m-0 mt-1 text-[12px] text-slate-500">Crea un motivo sin salir del registro.</p>
              <div class="mt-3 flex flex-col gap-2 sm:flex-row">
                <input [ngModel]="nuevoMotivo()" (ngModelChange)="nuevoMotivo.set($event)" placeholder="Ej. Movilidad, útiles, refrigerio" class="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                <button type="button" (click)="saveMotivo()" [disabled]="savingMotivo() || !nuevoMotivo().trim()" class="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">
                  {{ savingMotivo() ? 'Guardando...' : 'Agregar motivo' }}
                </button>
              </div>
            </div>

            @if (formError()) {
              <div class="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] text-red-700">{{ formError() }}</div>
            }
          </div>

          <div class="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4">
            <button type="button" (click)="closeCreate()" class="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50">Cancelar</button>
            <button type="button" (click)="save()" [disabled]="saving()" class="inline-flex h-10 items-center rounded-lg bg-[#714B67] px-4 text-[13px] font-semibold text-white transition hover:bg-[#5f3f56] disabled:opacity-50">
              {{ saving() ? 'Guardando...' : 'Registrar movimiento' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class CajaChicaPage {
  private readonly api = inject(CajaChicaApi);

  readonly motivos = signal<CajaChicaMotivo[]>([]);
  readonly movimientos = signal<CajaChicaMovimiento[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly savingMotivo = signal(false);
  readonly error = signal('');
  readonly formError = signal('');
  readonly showCreate = signal(false);

  readonly fecha = signal('');
  readonly fechal = signal('');
  readonly motivoId = signal('');
  readonly tipo = signal<'INGRESO' | 'EGRESO'>('EGRESO');
  readonly formFecha = signal(new Date().toISOString().slice(0, 10));
  readonly monto = signal<number>(0);
  readonly descripcion = signal('');
  readonly referencia = signal('');
  readonly nuevoMotivo = signal('');

  readonly ingresos = computed(() => this.movimientos().filter((m) => m.tipo === 'INGRESO').reduce((acc, m) => acc + Number(m.monto || 0), 0));
  readonly egresos = computed(() => this.movimientos().filter((m) => m.tipo === 'EGRESO').reduce((acc, m) => acc + Number(m.monto || 0), 0));
  readonly saldo = computed(() => this.ingresos() - this.egresos());

  constructor() {
    this.load();
    this.loadMotivos();
  }

  loadMotivos(): void {
    this.api.listMotivos().subscribe({ next: (rows) => this.motivos.set(rows ?? []), error: () => {} });
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.listMovimientos(this.fecha() || undefined, this.fechal() || undefined).subscribe({
      next: (rows) => { this.movimientos.set(rows ?? []); this.loading.set(false); },
      error: (err) => { this.error.set(err?.error?.message || 'No se pudo cargar caja chica.'); this.loading.set(false); },
    });
  }

  clearFilters(): void {
    this.fecha.set('');
    this.fechal.set('');
    this.load();
  }

  openCreate(): void {
    this.formError.set('');
    this.showCreate.set(true);
    if (this.motivos().length === 0) this.loadMotivos();
  }

  closeCreate(): void {
    if (this.saving()) return;
    this.showCreate.set(false);
    this.formError.set('');
  }

  save(): void {
    const monto = Number(this.monto());
    if (!this.motivoId()) { this.formError.set('Selecciona un motivo.'); return; }
    if (!this.formFecha()) { this.formError.set('La fecha es obligatoria.'); return; }
    if (!(monto > 0)) { this.formError.set('Ingresa un monto mayor a 0.'); return; }

    this.saving.set(true);
    this.formError.set('');
    this.api.createMovimiento({
      caja_chica_motivo_id: Number(this.motivoId()),
      tipo: this.tipo(),
      fecha: this.formFecha(),
      monto,
      descripcion: this.descripcion().trim() || undefined,
      referencia: this.referencia().trim() || undefined,
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.showCreate.set(false);
        this.monto.set(0);
        this.descripcion.set('');
        this.referencia.set('');
        this.load();
      },
      error: (err) => { this.formError.set(err?.error?.message || 'No se pudo registrar el movimiento.'); this.saving.set(false); },
    });
  }

  saveMotivo(): void {
    const nombre = this.nuevoMotivo().trim();
    if (!nombre) return;
    this.savingMotivo.set(true);
    this.formError.set('');
    this.api.createMotivo({ nombre, tipo: this.tipo() }).subscribe({
      next: (motivo) => {
        this.nuevoMotivo.set('');
        this.savingMotivo.set(false);
        this.loadMotivos();
        this.motivoId.set(String(motivo.id));
      },
      error: (err) => { this.formError.set(err?.error?.message || 'No se pudo crear el motivo.'); this.savingMotivo.set(false); },
    });
  }
}
