import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import {
  PagoAdmin,
  SuscripcionApi,
} from '../../../core/suscripcion/suscripcion.api';

@Component({
  selector: 'app-admin-pagos-page',
  imports: [DatePipe, DecimalPipe],
  template: `
    <div class="space-y-5">
      <section class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p class="m-0 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Administración</p>
          <h1 class="mt-1 m-0 text-2xl font-extrabold tracking-[-0.03em] text-slate-900">Pagos de suscripción</h1>
          <p class="mt-1 m-0 text-sm text-slate-500">Revisa comprobantes, confirma el pago para activar el plan o recházalo indicando el motivo.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          @for (f of filtros; track f.value) {
            <button type="button" (click)="cambiarFiltro(f.value)"
              class="rounded-full border px-3 py-1.5 text-xs font-semibold transition"
              [class]="filtro() === f.value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'">
              {{ f.label }}
            </button>
          }
        </div>
      </section>

      @if (error()) {
        <div class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{{ error() }}</div>
      }
      @if (success()) {
        <div class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{{ success() }}</div>
      }

      @if (loading()) {
        <div class="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">Cargando pagos...</div>
      } @else if (!pagos().length) {
        <div class="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">No hay pagos para mostrar.</div>
      } @else {
        <div class="grid gap-4">
          @for (pago of pagos(); track pago.id) {
            <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p class="m-0 text-base font-bold text-slate-900">Pago #{{ pago.id }} · {{ pago.plan?.nombre ?? 'Plan' }}</p>
                  <p class="mt-0.5 m-0 text-sm text-slate-500">{{ pago.usuario?.nombre || 'Usuario' }} · {{ pago.usuario?.email || '—' }}</p>
                  <p class="mt-0.5 m-0 text-xs text-slate-500">{{ pago.created_at | date:'dd/MM/yyyy HH:mm' }} · {{ pago.medio_pago }}{{ pago.referencia_externa ? ' · Ref. ' + pago.referencia_externa : '' }}</p>
                </div>
                <div class="flex flex-col items-end gap-2">
                  <p class="m-0 text-xl font-extrabold text-slate-900">S/ {{ pago.monto | number:'1.2-2' }}</p>
                  <span class="rounded-full px-2.5 py-1 text-xs font-semibold" [class]="estadoClass(pago.estado)">{{ estadoLabel(pago.estado) }}</span>
                </div>
              </div>

              @if (pago.notas) {
                <p class="mt-3 m-0 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{{ pago.notas }}</p>
              }

              <div class="mt-4 flex flex-wrap items-center gap-2">
                <button type="button" (click)="verVoucher(pago)" class="inline-flex h-9 items-center rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">Ver comprobante</button>
                @if (pago.estado === 'PENDIENTE') {
                  <button type="button" (click)="aceptar(pago)" [disabled]="procesando() === pago.id" class="inline-flex h-9 items-center rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60">Confirmar y activar plan</button>
                  <button type="button" (click)="rechazar(pago)" [disabled]="procesando() === pago.id" class="inline-flex h-9 items-center rounded-xl bg-red-600 px-4 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60">Rechazar</button>
                }
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class AdminPagosPage {
  private readonly api = inject(SuscripcionApi);

  readonly filtros = [
    { value: 'PENDIENTE', label: 'Pendientes' },
    { value: '', label: 'Todos' },
    { value: 'CONFIRMADO', label: 'Confirmados' },
    { value: 'RECHAZADO', label: 'Rechazados' },
  ];
  readonly filtro = signal('PENDIENTE');
  readonly pagos = signal<PagoAdmin[]>([]);
  readonly loading = signal(true);
  readonly procesando = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  constructor() {
    this.cargar();
  }

  cambiarFiltro(valor: string): void {
    this.filtro.set(valor);
    this.cargar();
  }

  private cargar(): void {
    this.error.set(null);
    this.loading.set(true);
    this.api.listarPagosAdmin(this.filtro() || undefined).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (pagos) => this.pagos.set(pagos),
      error: () => {
        this.pagos.set([]);
        this.error.set('No se pudieron cargar los pagos.');
      },
    });
  }

  verVoucher(pago: PagoAdmin): void {
    this.error.set(null);
    const preview = window.open('', '_blank');
    if (preview) preview.opener = null;
    this.api.voucherBlob(pago.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        if (preview) preview.location.href = url;
        else window.open(url, '_blank', 'noopener');
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: () => {
        preview?.close();
        this.error.set('No se pudo abrir el comprobante.');
      },
    });
  }

  aceptar(pago: PagoAdmin): void {
    if (!window.confirm(`¿Confirmar el pago #${pago.id} y activar el plan ${pago.plan?.nombre ?? ''}?`)) return;
    this.procesar(pago.id, this.api.aceptarPago(pago.id), 'Pago confirmado y plan activado.');
  }

  rechazar(pago: PagoAdmin): void {
    const motivo = window.prompt('Motivo del rechazo:', 'Comprobante ilegible');
    if (motivo === null) return;
    if (!motivo.trim()) {
      this.error.set('Debes indicar el motivo del rechazo.');
      return;
    }
    this.procesar(pago.id, this.api.rechazarPago(pago.id, motivo.trim()), 'Pago rechazado.');
  }

  private procesar(id: string, request: import('rxjs').Observable<unknown>, mensaje: string): void {
    this.error.set(null);
    this.success.set(null);
    this.procesando.set(id);
    request.pipe(finalize(() => this.procesando.set(null))).subscribe({
      next: () => {
        this.success.set(mensaje);
        this.cargar();
      },
      error: (err) => this.error.set(this.apiError(err)),
    });
  }

  estadoLabel(estado: string): string {
    const labels: Record<string, string> = { PENDIENTE: 'Pendiente', CONFIRMADO: 'Confirmado', RECHAZADO: 'Rechazado', ANULADO: 'Anulado' };
    return labels[estado] ?? estado;
  }

  estadoClass(estado: string): string {
    if (estado === 'CONFIRMADO') return 'bg-emerald-100 text-emerald-800';
    if (estado === 'RECHAZADO' || estado === 'ANULADO') return 'bg-red-100 text-red-800';
    return 'bg-amber-100 text-amber-800';
  }

  private apiError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const msg = err.error?.message;
      if (Array.isArray(msg)) return msg.join(', ');
      if (typeof msg === 'string' && msg) return msg;
      if (err.status === 403) return 'No tienes permisos para realizar esta acción.';
    }
    return 'No se pudo completar la operación.';
  }
}
