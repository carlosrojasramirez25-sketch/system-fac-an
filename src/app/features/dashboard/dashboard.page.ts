import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { Cia, CiaApi } from '../../core/auth/cia.api';
import { Cliente, ClienteApi } from '../../core/clientes/cliente.api';
import { CompraApi, CompraListResponse } from '../../core/compras/compra.api';
import { GuiaRemisionApi, GuiaRemisionListResponse } from '../../core/guias-remision/guia-remision.api';
import { ProductoApi, ProductoListResponse } from '../../core/productos/producto.api';
import {
  VentaListItem,
  VentaListResponse,
  VentaApi,
} from '../../core/ventas/venta.api';
import { SuscripcionStateService } from '../../core/suscripcion/suscripcion-state.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, DatePipe],
  template: `
    <div class="space-y-5">
      <section class="relative overflow-hidden rounded-3xl bg-slate-950 px-6 py-7 text-white shadow-[0_20px_50px_-20px_rgba(15,23,42,.6)] sm:px-8">
        <div class="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-500/20 blur-3xl"></div>
        <div class="pointer-events-none absolute -bottom-10 right-24 h-32 w-32 rounded-full bg-indigo-400/20 blur-2xl"></div>
        <div class="relative flex flex-wrap items-start justify-between gap-5">
          <div>
            <p class="m-0 text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">Panel principal</p>
            <h1 class="mt-2 m-0 text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">
              Hola{{ displayName() ? ', ' + displayName() : '' }}
            </h1>
            <p class="mt-2 m-0 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              @if (companyName()) {
                Resumen de operaciones de <span class="font-semibold text-white">{{ companyName() }}</span>.
              } @else {
                Este es el resumen de las operaciones de tu empresa.
              }
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <a routerLink="/punto-venta" class="inline-flex h-10 items-center rounded-xl bg-blue-500 px-4 text-sm font-semibold text-white transition hover:bg-blue-400">
              Nueva venta
            </a>
            <a routerLink="/mi-plan" class="inline-flex h-10 items-center rounded-xl border border-white/20 bg-white/5 px-4 text-sm font-semibold text-white transition hover:bg-white/10">
              Ver mi plan
            </a>
          </div>
        </div>
      </section>

      @if (loading()) {
        <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="h-[132px] animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5">
              <div class="h-3 w-24 rounded bg-slate-100"></div>
              <div class="mt-4 h-7 w-28 rounded bg-slate-100"></div>
              <div class="mt-4 h-3 w-36 rounded bg-slate-100"></div>
            </div>
          }
        </section>
      } @else {
        <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          @for (c of cards(); track c.label) {
            <article class="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div class="flex items-start justify-between gap-4">
                <div class="min-w-0">
                  <p class="m-0 text-sm font-medium text-slate-500">{{ c.label }}</p>
                  <p class="m-0 mt-2 truncate text-2xl font-extrabold tracking-[-0.02em] text-slate-900">{{ c.value }}</p>
                </div>
                <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl" [class]="c.iconClass">
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" [attr.d]="c.icon"/></svg>
                </div>
              </div>
              <p class="m-0 mt-3 text-xs text-slate-400">{{ c.hint }}</p>
            </article>
          }
        </section>
      }

      <section class="grid gap-4 xl:grid-cols-3">
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="m-0 text-base font-bold text-slate-900">Ventas recientes</h2>
              <p class="m-0 mt-1 text-sm text-slate-500">Últimos comprobantes registrados en tu sucursal.</p>
            </div>
            <a routerLink="/ventas" class="text-sm font-semibold text-blue-600 transition hover:text-blue-700">Ver todas</a>
          </div>

          @if (loading()) {
            <div class="mt-5 space-y-3">
              @for (i of [1, 2, 3]; track i) {
                <div class="h-14 animate-pulse rounded-xl bg-slate-50"></div>
              }
            </div>
          } @else if (!ventasRecientes().length) {
            <div class="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
              <p class="m-0 text-sm font-semibold text-slate-700">Aún no hay ventas registradas</p>
              <p class="mt-1 m-0 text-sm text-slate-500">Registra tu primer comprobante desde el punto de venta.</p>
              <a routerLink="/punto-venta" class="mt-4 inline-flex h-9 items-center rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-slate-800">Ir a punto de venta</a>
            </div>
          } @else {
            <div class="mt-4 overflow-x-auto">
              <table class="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr class="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                    <th class="pb-2 font-semibold">Comprobante</th>
                    <th class="pb-2 font-semibold">Cliente</th>
                    <th class="pb-2 font-semibold">Fecha</th>
                    <th class="pb-2 text-right font-semibold">Total</th>
                    <th class="pb-2 text-right font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-50">
                  @for (v of ventasRecientes(); track v.id) {
                    <tr>
                      <td class="py-3 pr-3">
                        <p class="m-0 text-xs font-semibold text-slate-500">{{ documentoLabel(v) }}</p>
                        <p class="m-0 mt-0.5 font-semibold text-slate-900">{{ v.serie }}-{{ v.correlativo ?? '—' }}</p>
                      </td>
                      <td class="max-w-[190px] truncate py-3 pr-3 text-slate-700">{{ v.cliente_nombre || v.cliente?.razon_social || '—' }}</td>
                      <td class="whitespace-nowrap py-3 pr-3 text-slate-500">{{ v.fecha_emision | date:'dd/MM/yyyy' }}</td>
                      <td class="whitespace-nowrap py-3 pr-3 text-right font-semibold text-slate-900">S/ {{ money(v.total) }}</td>
                      <td class="py-3 text-right">
                        <span class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold" [class]="estadoClass(v.estado)">{{ estadoLabel(v.estado) }}</span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </article>

        <div class="grid content-start gap-4">
          <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="m-0 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Mi suscripción</p>
                <h2 class="mt-1 m-0 text-lg font-bold text-slate-900">{{ planLabel() }}</h2>
              </div>
              <span class="rounded-full px-2.5 py-1 text-[11px] font-semibold" [class]="planClass()">{{ planEstadoLabel() }}</span>
            </div>
            <p class="mt-3 m-0 text-sm text-slate-500">{{ planDetail() }}</p>
            @if (suscripcion()?.pago_pendiente; as pago) {
              <p class="mt-3 m-0 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Pago pendiente de confirmación: {{ pago.plan?.nombre }} · S/ {{ money(pago.monto) }}
              </p>
            }
            @if (suscripcion()?.solo_lectura) {
              <p class="mt-3 m-0 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                Tu cuenta está en modo solo lectura hasta activar o renovar el plan.
              </p>
            }
            <a routerLink="/mi-plan" class="mt-4 inline-flex h-9 w-full items-center justify-center rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
              Gestionar suscripción
            </a>
          </article>

          <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h2 class="m-0 text-base font-bold text-slate-900">Accesos rápidos</h2>
            <p class="m-0 mt-1 text-sm text-slate-500">Acciones frecuentes.</p>
            <div class="mt-4 grid gap-2">
              @for (a of actions; track a.label) {
                <a [routerLink]="a.route" class="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-200 hover:bg-slate-50">
                  <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg" [class]="a.iconClass">
                    <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" [attr.d]="a.icon"/></svg>
                  </span>
                  <span>{{ a.label }}</span>
                </a>
              }
            </div>
          </article>
        </div>
      </section>
    </div>
  `,
})
export class DashboardPage {
  private readonly auth = inject(AuthService);
  private readonly ciaApi = inject(CiaApi);
  private readonly ventaApi = inject(VentaApi);
  private readonly clienteApi = inject(ClienteApi);
  private readonly productoApi = inject(ProductoApi);
  private readonly compraApi = inject(CompraApi);
  private readonly guiaApi = inject(GuiaRemisionApi);
  private readonly suscripcionState = inject(SuscripcionStateService);

  readonly user = this.auth.user;
  readonly suscripcion = this.suscripcionState.state;
  readonly loading = signal(true);
  readonly company = signal<Cia | null>(null);
  readonly ventasMes = signal<VentaListResponse | null>(null);
  readonly ventasRecientes = signal<VentaListItem[]>([]);
  readonly clientes = signal<Cliente[]>([]);
  readonly productosTotal = signal(0);
  readonly comprasMesTotal = signal(0);
  readonly guiasTotal = signal(0);

  readonly displayName = computed(() => {
    const u = this.user();
    if (!u) return '';
    return [u.nombre, u.apellido_paterno].filter(Boolean).join(' ').trim() || u.email;
  });

  readonly companyName = computed(() => {
    const c = this.company();
    return c ? (c.nombre_comercial || c.razon_social) : '';
  });

  readonly cards = computed(() => {
    const ventas = this.ventasMes();
    const totalVentas = Number(ventas?.summary?.total ?? 0) || 0;
    const docs = ventas?.meta?.total ?? 0;
    const compras = this.comprasMesTotal();
    return [
      {
        label: 'Ventas del mes',
        value: `S/ ${this.money(totalVentas)}`,
        hint: `${docs} comprobante${docs === 1 ? '' : 's'} emitido${docs === 1 ? '' : 's'}`,
        iconClass: 'bg-blue-50 text-blue-600',
        icon: 'M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
      },
      {
        label: 'Clientes',
        value: `${this.clientes().length}`,
        hint: 'Clientes registrados',
        iconClass: 'bg-violet-50 text-violet-600',
        icon: 'M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z',
      },
      {
        label: 'Productos',
        value: `${this.productosTotal()}`,
        hint: 'Productos y servicios activos',
        iconClass: 'bg-amber-50 text-amber-600',
        icon: 'm20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z',
      },
      {
        label: 'Compras y guías',
        value: `${compras + this.guiasTotal()}`,
        hint: `${compras} compra${compras === 1 ? '' : 's'} del mes · ${this.guiasTotal()} guía${this.guiasTotal() === 1 ? '' : 's'}`,
        iconClass: 'bg-emerald-50 text-emerald-600',
        icon: 'M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25',
      },
    ];
  });

  readonly planLabel = computed(() => {
    const s = this.suscripcion();
    if (!s) return 'Cargando...';
    if (s.sin_suscripcion || !s.suscripcion) return 'Sin plan';
    if (s.suscripcion.es_prueba) return 'Prueba gratuita';
    return s.suscripcion.plan.nombre;
  });

  readonly planEstadoLabel = computed(() => {
    const estado = this.suscripcion()?.suscripcion?.estado;
    const labels: Record<string, string> = {
      PRUEBA: 'Trial',
      ACTIVA: 'Activa',
      PENDIENTE_PAGO: 'Pago pendiente',
      SUSPENDIDA: 'Suspendida',
      VENCIDA: 'Vencida',
      CANCELADA: 'Cancelada',
    };
    return estado ? labels[estado] ?? estado : 'Sin plan';
  });

  readonly planClass = computed(() => {
    const estado = this.suscripcion()?.suscripcion?.estado;
    if (estado === 'ACTIVA') return 'bg-emerald-100 text-emerald-800';
    if (estado === 'PRUEBA') return 'bg-blue-100 text-blue-800';
    if (estado === 'VENCIDA' || estado === 'SUSPENDIDA' || estado === 'CANCELADA') return 'bg-red-100 text-red-800';
    return 'bg-amber-100 text-amber-800';
  });

  readonly planDetail = computed(() => {
    const s = this.suscripcion();
    if (!s) return 'Consultando tu suscripción...';
    if (s.sin_suscripcion || !s.suscripcion) return 'Aún no tienes una suscripción activa.';
    const sub = s.suscripcion;
    const restantes = sub.dias_restantes;
    if (sub.es_prueba && sub.estado === 'PRUEBA') {
      return `Te quedan ${restantes} día${restantes === 1 ? '' : 's'} de prueba gratuita.`;
    }
    if (sub.estado === 'ACTIVA') {
      return `Plan vigente hasta el ${this.dateLabel(sub.vence_en)}${restantes != null ? ` (${restantes} día${restantes === 1 ? '' : 's'} restantes)` : ''}.`;
    }
    return `Estado actual: ${this.planEstadoLabel().toLowerCase()}.`;
  });

  readonly actions = [
    { label: 'Registrar venta', route: '/punto-venta', iconClass: 'bg-blue-50 text-blue-600', icon: 'M12 4.5v15m7.5-7.5h-15' },
    { label: 'Agregar cliente', route: '/clientes', iconClass: 'bg-violet-50 text-violet-600', icon: 'M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374 21c-2.331 0-4.512-.645-6.374-1.766Z' },
    { label: 'Nuevo producto', route: '/productos', iconClass: 'bg-amber-50 text-amber-600', icon: 'M20.25 7.5 12 3.75 3.75 7.5m16.5 0-8.25 3.75m8.25-3.75v9L12 20.25m0-9L3.75 7.5m8.25 3.75v9M3.75 7.5v9L12 20.25' },
    { label: 'Registrar compra', route: '/compras', iconClass: 'bg-emerald-50 text-emerald-600', icon: 'M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272' },
    { label: 'Configuración de empresa', route: '/empresa', iconClass: 'bg-slate-100 text-slate-600', icon: 'M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75' },
  ];

  constructor() {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const fechaFin = `${monthKey}-${String(now.getDate()).padStart(2, '0')}`;
    const fechaInicio = `${monthKey}-01`;

    forkJoin({
      cias: this.ciaApi.list().pipe(catchError(() => of([] as Cia[]))),
      ventasMes: this.ventaApi.list({ fecha_inicio: fechaInicio, fecha_fin: fechaFin, limit: 1 }).pipe(catchError(() => of(null))),
      ventasRecientes: this.ventaApi.list({ limit: 5 }).pipe(catchError(() => of(null))),
      clientes: this.clienteApi.list().pipe(catchError(() => of([] as Cliente[]))),
      productos: this.productoApi.list({ limit: 1, activo: true }).pipe(catchError(() => of(null))),
      compras: this.compraApi.list({ mes: monthKey, limit: 1 }).pipe(catchError(() => of(null))),
      guias: this.guiaApi.list({ page: 1, limit: 1 }).pipe(catchError(() => of(null))),
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe((res) => {
        const tenantId = this.user()?.tenantId;
        this.company.set(res.cias.find((c) => c.id === tenantId) ?? res.cias[0] ?? null);
        this.ventasMes.set(res.ventasMes);
        this.ventasRecientes.set(res.ventasRecientes?.data ?? []);
        this.clientes.set(res.clientes);
        this.productosTotal.set(res.productos?.meta?.total ?? 0);
        this.comprasMesTotal.set(res.compras?.meta?.total ?? 0);
        this.guiasTotal.set(res.guias?.meta?.total ?? 0);
      });
  }


  money(value: unknown): string {
    const n = Number(value ?? 0);
    if (!Number.isFinite(n)) return '0.00';
    return new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  }

  private dateLabel(value: string | null | undefined): string {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('es-PE');
  }

  documentoLabel(v: VentaListItem): string {
    const code = v.tipo_documento_codigo;
    const labels: Record<string, string> = {
      '01': 'Factura',
      '03': 'Boleta',
      '07': 'Nota de crédito',
      '08': 'Nota de débito',
      '09': 'Guía de remisión',
      '12': 'Ticket',
    };
    return labels[code] ?? v.tipo_documento?.descripcion ?? code ?? 'Comprobante';
  }

  estadoLabel(estado?: string): string {
    const labels: Record<string, string> = { BORRADOR: 'Borrador', EMITIDO: 'Emitido', ANULADO: 'Anulado' };
    return estado ? labels[estado] ?? estado : '—';
  }

  estadoClass(estado?: string): string {
    if (estado === 'EMITIDO') return 'bg-emerald-50 text-emerald-700';
    if (estado === 'ANULADO') return 'bg-red-50 text-red-700';
    return 'bg-slate-100 text-slate-600';
  }
}
