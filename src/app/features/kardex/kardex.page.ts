import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { KardexApi, type KardexRow } from '../../core/kardex/kardex.api';

@Component({
  selector: 'app-kardex-page',
  imports: [FormsModule, DatePipe],
  template: `
  <div class="space-y-4">
    <section class="rounded-lg border border-slate-300 bg-white shadow-sm overflow-hidden">
      <div class="flex flex-wrap items-center gap-3 border-b border-slate-300 bg-[#f8f9fa] px-4 py-3">
        <h2 class="m-0 text-[15px] font-semibold text-slate-800">Kardex / Movimientos de inventario</h2>
        <div class="ml-auto flex flex-wrap items-center gap-2">
          <input type="date" [ngModel]="fecha()" (ngModelChange)="fecha.set($event)" class="h-9 rounded border border-slate-300 px-2 text-[13px]">
          <input type="date" [ngModel]="fechal()" (ngModelChange)="fechal.set($event)" class="h-9 rounded border border-slate-300 px-2 text-[13px]">
          <button type="button" (click)="load()" class="h-9 rounded bg-[#714B67] px-3 text-[13px] font-semibold text-white">Consultar</button>
        </div>
      </div>
      @if (error()) { <div class="px-4 py-2 text-[13px] text-red-700 bg-red-50 border-b border-red-200">{{ error() }}</div> }
      <div class="overflow-x-auto">
        <table class="w-full min-w-[900px] border-collapse text-left">
          <thead><tr class="border-b border-slate-300 bg-[#f8f9fa]">
            <th class="px-4 py-2.5 text-[13px] font-semibold">Fecha</th>
            <th class="px-4 py-2.5 text-[13px] font-semibold">Producto</th>
            <th class="px-4 py-2.5 text-[13px] font-semibold">Tipo</th>
            <th class="px-4 py-2.5 text-[13px] font-semibold">Origen</th>
            <th class="px-4 py-2.5 text-right text-[13px] font-semibold">Entrada</th>
            <th class="px-4 py-2.5 text-right text-[13px] font-semibold">Salida</th>
            <th class="px-4 py-2.5 text-right text-[13px] font-semibold">Saldo</th>
            <th class="px-4 py-2.5 text-[13px] font-semibold">Referencia</th>
          </tr></thead>
          <tbody>
            @for (r of rows(); track r.id) {
              <tr class="border-b border-slate-200">
                <td class="px-4 py-2.5 text-[13px] text-slate-700">{{ r.occurred_at | date:'dd/MM/yyyy HH:mm' }}</td>
                <td class="px-4 py-2.5 text-[13px]"><div class="font-medium text-slate-900">{{ r.producto?.descripcion || '-' }}</div><div class="text-[12px] text-slate-500">{{ r.producto?.codigo || '' }}</div></td>
                <td class="px-4 py-2.5 text-[13px]"><span class="rounded px-2 py-0.5 text-[11px] font-semibold" [class]="r.tipo==='ENTRADA' ? 'bg-emerald-100 text-emerald-700':'bg-rose-100 text-rose-700'">{{ r.tipo }}</span></td>
                <td class="px-4 py-2.5 text-[13px] text-slate-700">{{ r.origen }}</td>
                <td class="px-4 py-2.5 text-right text-[13px] tabular-nums">{{ (+(r.entrada ?? 0)) || '' }}</td>
                <td class="px-4 py-2.5 text-right text-[13px] tabular-nums">{{ (+(r.salida ?? 0)) || '' }}</td>
                <td class="px-4 py-2.5 text-right text-[13px] tabular-nums font-semibold">{{ r.saldo_after ?? '-' }}</td>
                <td class="px-4 py-2.5 text-[13px] text-slate-600">{{ r.referencia || r.motivo || '-' }}</td>
              </tr>
            } @empty {
              <tr><td colspan="8" class="px-4 py-10 text-center text-[13px] text-slate-500">{{ loading() ? 'Cargando...' : 'Sin movimientos' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  </div>`,
})
export class KardexPage {
  private readonly api = inject(KardexApi);
  readonly rows = signal<KardexRow[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly fecha = signal('');
  readonly fechal = signal('');

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true); this.error.set('');
    this.api.list({ fecha: this.fecha() || undefined, fechal: this.fechal() || undefined }).subscribe({
      next: (rows) => { this.rows.set(rows ?? []); this.loading.set(false); },
      error: (err) => { this.error.set(err?.error?.message || 'No se pudo cargar kardex'); this.loading.set(false); },
    });
  }
}
