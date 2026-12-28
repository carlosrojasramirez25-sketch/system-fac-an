import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { PagoProveedorApi, type PagoProveedor } from '../../core/pagos-proveedor/pago-proveedor.api';

@Component({
  selector: 'app-pagos-proveedor-page',
  imports: [FormsModule, DatePipe, DecimalPipe],
  template: `
  <div class="space-y-4">
    <section class="rounded-lg border border-slate-300 bg-white shadow-sm overflow-hidden">
      <div class="flex items-center gap-3 border-b border-slate-300 bg-[#f8f9fa] px-4 py-3">
        <h2 class="m-0 text-[15px] font-semibold text-slate-800">Pagos a proveedores</h2>
        <button type="button" (click)="load()" class="ml-auto h-9 rounded bg-[#714B67] px-3 text-[13px] font-semibold text-white">Actualizar</button>
      </div>
      @if (error()) { <div class="px-4 py-2 text-[13px] text-red-700 bg-red-50 border-b border-red-200">{{ error() }}</div> }
      <div class="overflow-x-auto">
        <table class="w-full min-w-[900px] border-collapse text-left">
          <thead><tr class="border-b border-slate-300 bg-[#f8f9fa]">
            <th class="px-4 py-2.5 text-[13px] font-semibold">Fecha</th>
            <th class="px-4 py-2.5 text-[13px] font-semibold">Proveedor</th>
            <th class="px-4 py-2.5 text-[13px] font-semibold">Referencia</th>
            <th class="px-4 py-2.5 text-right text-[13px] font-semibold">Monto</th>
            <th class="px-4 py-2.5 text-[13px] font-semibold">Estado</th>
            <th class="px-4 py-2.5 text-right text-[13px] font-semibold">Acción</th>
          </tr></thead>
          <tbody>
            @for (p of rows(); track p.id) {
              <tr class="border-b border-slate-200">
                <td class="px-4 py-2.5 text-[13px]">{{ p.fecha_pago | date:'dd/MM/yyyy' }}</td>
                <td class="px-4 py-2.5 text-[13px]">{{ p.proveedor?.razon_social || '-' }} <span class="text-slate-500">{{ p.proveedor?.nro_doc || '' }}</span></td>
                <td class="px-4 py-2.5 text-[13px] text-slate-600">{{ p.referencia || '-' }}</td>
                <td class="px-4 py-2.5 text-right text-[13px] font-semibold tabular-nums">{{ p.moneda === 'USD' ? '$' : 'S/' }} {{ (+p.monto) | number:'1.2-2' }}</td>
                <td class="px-4 py-2.5 text-[13px]"><span class="rounded px-2 py-0.5 text-[11px] font-semibold" [class]="p.estado==='ANULADO' ? 'bg-rose-100 text-rose-700':'bg-emerald-100 text-emerald-700'">{{ p.estado }}</span></td>
                <td class="px-4 py-2.5 text-right">@if (p.estado !== 'ANULADO') { <button type="button" (click)="anular(p)" class="rounded border border-red-200 px-2.5 py-1 text-[12px] font-medium text-red-600 hover:bg-red-50">Anular</button> }</td>
              </tr>
            } @empty { <tr><td colspan="6" class="px-4 py-10 text-center text-[13px] text-slate-500">{{ loading() ? 'Cargando...' : 'Sin pagos registrados' }}</td></tr> }
          </tbody>
        </table>
      </div>
      <div class="border-t border-slate-200 bg-slate-50 px-4 py-3 text-[12px] text-slate-500">Los pagos se registran desde la API (POST /pagos-proveedor). Esta vista permite consultar/anular.</div>
    </section>
  </div>`,
})
export class PagosProveedorPage {
  private readonly api = inject(PagoProveedorApi);
  readonly rows = signal<PagoProveedor[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  constructor() { this.load(); }
  load() { this.loading.set(true); this.api.list().subscribe({ next: (r)=>{ this.rows.set(r??[]); this.loading.set(false); }, error:(e)=>{ this.error.set(e?.error?.message||'No se pudo cargar pagos'); this.loading.set(false);} }); }
  anular(p: PagoProveedor) {
    if (!confirm(`¿Anular pago ${p.id}?`)) return;
    this.api.anular(p.id).subscribe({ next: ()=> this.load(), error:(e)=> this.error.set(e?.error?.message||'No se pudo anular') });
  }
}
