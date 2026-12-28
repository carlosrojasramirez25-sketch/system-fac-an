import { Component, computed, inject, signal } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CategoriaApi } from '../../core/categorias/categoria.api';
import { MarcaApi } from '../../core/marcas/marca.api';
import { UnidadApi } from '../../core/unidades/unidad.api';
import { MetodoPagoApi } from '../../core/metodos-pago/metodo-pago.api';
import { BancoApi } from '../../core/bancos/banco.api';
import { BilleteraDigitalApi } from '../../core/billeteras-digitales/billetera-digital.api';
import { TipoCambioApi } from '../../core/tipos-cambio/tipo-cambio.api';
import { ProductoConceptoApi } from '../../core/producto-conceptos/producto-concepto.api';
import { TipoDocumentoApi } from '../../core/catalogos/tipo-documento.api';

type TabKey = 'categorias' | 'marcas' | 'unidades' | 'producto-conceptos' | 'metodos-pago' | 'bancos' | 'billeteras-digitales' | 'tipos-cambio' | 'tipos-documento';
type GroupKey = 'catalogo-productos' | 'pagos' | 'otros';
type AnyRow = Record<string, any>;

@Component({
  selector: 'app-mantenimiento-page',
  imports: [FormsModule, SlicePipe],
  template: `
    <div class="space-y-4">
      <section class="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 px-5 py-5">
          <div class="flex items-start gap-3">
            <div class="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#714B67]/10 text-[#714B67]">
              <i class="pi pi-cog text-[18px]"></i>
            </div>
            <div>
              <h1 class="m-0 text-xl font-semibold tracking-[-0.01em] text-slate-900">Mantenimiento</h1>
              <p class="mt-1 m-0 text-[13px] text-slate-500">Catálogos base del sistema. Activa o desactiva registros sin perder su historial.</p>
            </div>
          </div>
        </div>

        <div class="p-4 sm:p-5 space-y-6">
          @if (msg()) { <div class="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-700">{{ msg() }}</div> }
          @if (error()) { <div class="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] text-red-700">{{ error() }}</div> }

          @for (group of groups; track group.key) {
            <section class="space-y-3">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <h2 class="m-0 text-[15px] font-semibold text-slate-900">{{ group.label }}</h2>
                  <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ group.desc }}</p>
                </div>
                <span class="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">{{ group.items.length }} módulos</span>
              </div>

              <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                @for (t of group.items; track t.key) {
                  <article class="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:border-[#d8cdd6] hover:shadow-[0_10px_24px_-16px_rgba(15,23,42,0.22)]">
                    <div class="flex items-start gap-3">
                      <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#714B67]/10 text-[#714B67]">
                        <i [class]="t.icon + ' text-[16px]'"></i>
                      </div>
                      <div class="min-w-0 flex-1">
                        <div class="flex items-start justify-between gap-2">
                          <div class="min-w-0">
                            <p class="m-0 text-[15px] font-semibold text-slate-900">{{ t.label }}</p>
                            <p class="m-0 mt-1 text-[12px] leading-5 text-slate-500">{{ t.desc }}</p>
                          </div>
                          <span class="inline-flex shrink-0 items-center rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">{{ countFor(t.key) }}</span>
                        </div>
                      </div>
                    </div>

                    <div class="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <p class="m-0 text-[11px] text-slate-500">
                        @if (t.key === 'tipos-cambio') { Registros por fecha } @else { {{ activeCountFor(t.key) }} activos }
                      </p>
                      <button type="button" (click)="openModule(t.key)" class="inline-flex items-center gap-2 rounded-lg bg-[#714B67] px-3.5 py-2 text-[12px] font-medium text-white transition hover:bg-[#5f3f56]">
                        <span>Administrar</span>
                        <i class="pi pi-arrow-right text-[11px]"></i>
                      </button>
                    </div>
                  </article>
                }
              </div>
            </section>
          }
        </div>
      </section>

      @if (listModalOpen()) {
        <div class="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-[2px]" (click)="closeListModal()">
          <div class="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" (click)="$event.stopPropagation()">
            <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div class="flex items-start gap-3">
                <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#714B67]/10 text-[#714B67]">
                  <i [class]="currentIcon() + ' text-[16px]'"></i>
                </div>
                <div>
                  <h2 class="m-0 text-base font-semibold text-slate-900">{{ currentLabel() }}</h2>
                  <p class="m-0 mt-1 text-[13px] text-slate-500">{{ currentDesc() }} Los inactivos no se mostrarán en formularios, pero puedes reactivarlos aquí.</p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" (click)="openCreate()" class="inline-flex h-9 items-center gap-2 rounded-lg bg-[#714B67] px-3.5 text-[13px] font-medium text-white hover:bg-[#5f3f56]">
                  <i class="pi pi-plus text-[12px]"></i> Nuevo
                </button>
                <button type="button" (click)="closeListModal()" class="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                  <i class="pi pi-times text-[13px]"></i>
                </button>
              </div>
            </div>

            <div class="border-b border-slate-100 px-5 py-3">
              <div class="flex flex-wrap items-center gap-3">
                <div class="relative min-w-[220px] flex-1">
                  <i class="pi pi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-slate-400"></i>
                  <input [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Buscar..."
                    class="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                </div>
                @if (activeTab() !== 'tipos-cambio') {
                  <div class="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                    @for (f of statusFilters; track f.value) {
                      <button type="button" (click)="statusFilter.set(f.value)"
                        class="rounded-md px-3 py-1.5 text-[12px] font-medium transition"
                        [class]="statusFilter() === f.value ? 'bg-white text-[#714B67] shadow-sm' : 'text-slate-600 hover:text-slate-900'">
                        {{ f.label }}
                      </button>
                    }
                  </div>
                }
                <span class="text-[12px] text-slate-500">{{ filtered().length }} registro(s)</span>
              </div>
            </div>

            <div class="overflow-auto px-5 py-4">
              @if (loading()) {
                <div class="space-y-2">
                  @for (i of [1,2,3,4,5]; track i) { <div class="h-14 animate-pulse rounded-lg bg-slate-100"></div> }
                </div>
              } @else {
                <div class="overflow-hidden rounded-xl border border-slate-200">
                  <table class="min-w-full text-left text-[13px]">
                    <thead class="bg-slate-50 text-slate-600">
                      <tr>
                        @if (activeTab() === 'unidades' || activeTab() === 'producto-conceptos' || activeTab() === 'tipos-documento') { <th class="px-4 py-3 font-semibold">Código</th> }
                        @if (activeTab() === 'tipos-cambio') {
                          <th class="px-4 py-3 font-semibold">Fecha</th>
                          <th class="px-4 py-3 font-semibold">Compra</th>
                          <th class="px-4 py-3 font-semibold">Venta</th>
                        } @else if (activeTab() === 'tipos-documento') {
                          <th class="px-4 py-3 font-semibold">Descripción</th>
                          <th class="px-4 py-3 font-semibold">Sigla</th>
                          <th class="px-4 py-3 font-semibold">SUNAT</th>
                          <th class="px-4 py-3 font-semibold">Estado</th>
                          <th class="px-4 py-3 font-semibold">Disponible</th>
                        } @else {
                          <th class="px-4 py-3 font-semibold">Nombre</th>
                          <th class="px-4 py-3 font-semibold">Estado</th>
                          <th class="px-4 py-3 font-semibold">Disponible</th>
                        }
                        <th class="px-4 py-3 font-semibold text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 bg-white">
                      @for (row of filtered(); track rowKey(row)) {
                        <tr class="hover:bg-slate-50/70">
                          @if (activeTab() === 'unidades' || activeTab() === 'producto-conceptos' || activeTab() === 'tipos-documento') { <td class="px-4 py-3 font-medium text-slate-800">{{ row['codigo'] }}</td> }
                          @if (activeTab() === 'tipos-cambio') {
                            <td class="px-4 py-3 font-medium text-slate-800">{{ row['fecha'] | slice:0:10 }}</td>
                            <td class="px-4 py-3 text-slate-700">S/ {{ row['compra'] }}</td>
                            <td class="px-4 py-3 text-slate-700">S/ {{ row['venta'] }}</td>
                          } @else if (activeTab() === 'tipos-documento') {
                            <td class="px-4 py-3 font-medium text-slate-800">{{ row['descripcion'] }}</td>
                            <td class="px-4 py-3 text-slate-700">{{ row['sigla'] || '-' }}</td>
                            <td class="px-4 py-3 text-slate-700">{{ row['codigo_sunat'] || '-' }}</td>
                            <td class="px-4 py-3">
                              <span class="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold" [class]="row['activo'] ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'">{{ row['activo'] ? 'Activo' : 'Inactivo' }}</span>
                            </td>
                            <td class="px-4 py-3">
                              <button type="button" (click)="toggleActive(row)" [disabled]="savingRowId() === rowKey(row)" class="relative inline-flex h-6 w-11 items-center rounded-full transition disabled:opacity-60" [class]="row['activo'] ? 'bg-emerald-500' : 'bg-slate-300'" [attr.aria-label]="row['activo'] ? 'Desactivar' : 'Activar'">
                                <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition" [class]="row['activo'] ? 'translate-x-6' : 'translate-x-1'"></span>
                              </button>
                            </td>
                          } @else {
                            <td class="px-4 py-3">
                              <p class="m-0 font-medium text-slate-800">{{ row['nombre'] }}</p>
                              @if (activeTab() !== 'unidades' && activeTab() !== 'producto-conceptos') { <p class="m-0 mt-0.5 text-[11px] text-slate-400">ID {{ row['id'] }}</p> }
                              @if (activeTab() === 'producto-conceptos') { <p class="m-0 mt-0.5 text-[11px] text-slate-400">Código {{ row['codigo'] }}</p> }
                            </td>
                            <td class="px-4 py-3">
                              <span class="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold" [class]="row['activo'] ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'">{{ row['activo'] ? 'Activo' : 'Inactivo' }}</span>
                            </td>
                            <td class="px-4 py-3">
                              <button type="button" (click)="toggleActive(row)" [disabled]="savingRowId() === rowKey(row)" class="relative inline-flex h-6 w-11 items-center rounded-full transition disabled:opacity-60" [class]="row['activo'] ? 'bg-emerald-500' : 'bg-slate-300'" [attr.aria-label]="row['activo'] ? 'Desactivar' : 'Activar'">
                                <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition" [class]="row['activo'] ? 'translate-x-6' : 'translate-x-1'"></span>
                              </button>
                            </td>
                          }
                          <td class="px-4 py-3">
                            <div class="flex items-center justify-end gap-2">
                              <button type="button" (click)="openEdit(row)" class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50">
                                <i class="pi pi-pencil text-[11px]"></i> Editar
                              </button>
                            </div>
                          </td>
                        </tr>
                      } @empty {
                        <tr><td class="px-4 py-10 text-center text-slate-500" [attr.colspan]="activeTab()==='tipos-cambio'?4:(activeTab()==='tipos-documento'?6:(activeTab()==='unidades'||activeTab()==='producto-conceptos'?5:4))">No hay registros para mostrar.</td></tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </div>
        </div>
      }

      @if (formModalOpen()) {
        <div class="fixed inset-0 z-[60] grid place-items-center bg-slate-950/45 p-4" (click)="closeFormModal()">
          <div class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl" (click)="$event.stopPropagation()">
            <div class="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
              <div>
                <h2 class="m-0 text-base font-semibold text-slate-900">{{ editing() ? 'Editar registro' : 'Nuevo registro' }}</h2>
                <p class="m-0 mt-1 text-[13px] text-slate-500">{{ currentLabel() }}</p>
              </div>
              <button type="button" (click)="closeFormModal()" class="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <i class="pi pi-times text-[13px]"></i>
              </button>
            </div>
            <div class="space-y-4 px-5 py-5">
              @if (activeTab() === 'unidades' || activeTab() === 'producto-conceptos' || activeTab() === 'tipos-documento') {
                <label class="block text-[13px] font-medium text-slate-700">Código
                  <input [(ngModel)]="form['codigo']" [disabled]="!!editing()" maxlength="20" placeholder="Código"
                    class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10 disabled:bg-slate-100" />
                </label>
              }
              @if (activeTab() === 'tipos-cambio') {
                <label class="block text-[13px] font-medium text-slate-700">Fecha
                  <input type="date" [(ngModel)]="form['fecha']" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                </label>
                <div class="grid gap-4 sm:grid-cols-2">
                  <label class="block text-[13px] font-medium text-slate-700">Compra
                    <input type="number" step="0.001" [(ngModel)]="form['compra']" placeholder="0.000" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                  </label>
                  <label class="block text-[13px] font-medium text-slate-700">Venta
                    <input type="number" step="0.001" [(ngModel)]="form['venta']" placeholder="0.000" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                  </label>
                </div>
              } @else if (activeTab() === 'tipos-documento') {
                <label class="block text-[13px] font-medium text-slate-700">Descripción
                  <input [(ngModel)]="form['descripcion']" placeholder="Ej. FACTURA" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                </label>
                <div class="grid gap-4 sm:grid-cols-2">
                  <label class="block text-[13px] font-medium text-slate-700">Sigla
                    <input [(ngModel)]="form['sigla']" placeholder="F" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                  </label>
                  <label class="block text-[13px] font-medium text-slate-700">Código SUNAT
                    <input [(ngModel)]="form['codigo_sunat']" placeholder="01" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                  </label>
                </div>
                <label class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-[13px] text-slate-700">
                  <input type="checkbox" [(ngModel)]="form['activo']" class="h-4 w-4 rounded border-slate-300 text-[#714B67]" />
                  <span><span class="block font-medium text-slate-800">Registro activo</span><span class="block text-[12px] text-slate-500">Si lo desactivas, no aparecerá en formularios.</span></span>
                </label>
              } @else {
                <label class="block text-[13px] font-medium text-slate-700">Nombre
                  <input [(ngModel)]="form['nombre']" placeholder="Ingresa un nombre" class="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-[13px] outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
                </label>
                <label class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-[13px] text-slate-700">
                  <input type="checkbox" [(ngModel)]="form['activo']" class="h-4 w-4 rounded border-slate-300 text-[#714B67]" />
                  <span>
                    <span class="block font-medium text-slate-800">Registro activo</span>
                    <span class="block text-[12px] text-slate-500">Si lo desactivas, no aparecerá en formularios pero seguirá disponible aquí.</span>
                  </span>
                </label>
              }
              @if (formError()) { <div class="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700">{{ formError() }}</div> }
            </div>
            <div class="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button type="button" (click)="closeFormModal()" class="h-10 rounded-lg border border-slate-300 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Cancelar</button>
              <button type="button" (click)="save()" [disabled]="saving()" class="inline-flex h-10 items-center gap-2 rounded-lg bg-[#714B67] px-4 text-[13px] font-medium text-white hover:bg-[#5f3f56] disabled:opacity-60">
                <i class="pi" [class]="saving() ? 'pi-spinner pi-spin' : 'pi-check'"></i>
                {{ saving() ? 'Guardando...' : 'Guardar' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class MantenimientoPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly categoriaApi = inject(CategoriaApi);
  private readonly marcaApi = inject(MarcaApi);
  private readonly unidadApi = inject(UnidadApi);
  private readonly metodoPagoApi = inject(MetodoPagoApi);
  private readonly bancoApi = inject(BancoApi);
  private readonly billeteraApi = inject(BilleteraDigitalApi);
  private readonly tipoCambioApi = inject(TipoCambioApi);
  private readonly productoConceptoApi = inject(ProductoConceptoApi);
  private readonly tipoDocumentoApi = inject(TipoDocumentoApi);

  readonly tabs: { key: TabKey; label: string; icon: string; desc: string; group: GroupKey }[] = [
    { key: 'categorias', label: 'Categorías', icon: 'pi pi-tags', desc: 'Organiza los productos por categoría.', group: 'catalogo-productos' },
    { key: 'marcas', label: 'Marcas', icon: 'pi pi-bookmark', desc: 'Gestiona marcas comerciales.', group: 'catalogo-productos' },
    { key: 'unidades', label: 'Unidades', icon: 'pi pi-box', desc: 'Unidades de medida para productos.', group: 'catalogo-productos' },
    { key: 'producto-conceptos', label: 'Conceptos', icon: 'pi pi-list', desc: 'Conceptos/tipos para clasificar productos.', group: 'catalogo-productos' },
    { key: 'metodos-pago', label: 'Métodos de pago', icon: 'pi pi-credit-card', desc: 'Formas de pago disponibles.', group: 'pagos' },
    { key: 'bancos', label: 'Bancos', icon: 'pi pi-building-columns', desc: 'Entidades bancarias.', group: 'pagos' },
    { key: 'billeteras-digitales', label: 'Billeteras digitales', icon: 'pi pi-mobile', desc: 'Yape, Plin y otras billeteras.', group: 'pagos' },
    { key: 'tipos-cambio', label: 'Tipos de cambio', icon: 'pi pi-dollar', desc: 'Compra y venta por fecha.', group: 'otros' },
    { key: 'tipos-documento', label: 'Tipos de documento', icon: 'pi pi-file', desc: 'Documentos SUNAT/operativos configurados.', group: 'otros' },
  ];
  readonly groups: { key: GroupKey; label: string; desc: string; items: { key: TabKey; label: string; icon: string; desc: string; group: GroupKey }[] }[] = [
    { key: 'catalogo-productos', label: 'Catálogo de productos', desc: 'Define la estructura base para registrar productos.', items: this.tabs.filter(t => t.group === 'catalogo-productos') },
    { key: 'pagos', label: 'Pagos y finanzas', desc: 'Configura medios de cobro y entidades financieras.', items: this.tabs.filter(t => t.group === 'pagos') },
    { key: 'otros', label: 'Otros catálogos', desc: 'Parámetros complementarios del sistema.', items: this.tabs.filter(t => t.group === 'otros') },
  ];
  readonly statusFilters: { value: 'todos' | 'activos' | 'inactivos'; label: string }[] = [
    { value: 'todos', label: 'Todos' }, { value: 'activos', label: 'Activos' }, { value: 'inactivos', label: 'Inactivos' },
  ];

  readonly activeTab = signal<TabKey>('categorias');
  readonly rows = signal<AnyRow[]>([]);
  readonly counts = signal<Record<string, { total: number; activos: number }>>({});
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly savingRowId = signal<string | null>(null);
  readonly listModalOpen = signal(false);
  readonly formModalOpen = signal(false);
  readonly editing = signal<AnyRow | null>(null);
  readonly search = signal('');
  readonly statusFilter = signal<'todos' | 'activos' | 'inactivos'>('todos');
  readonly msg = signal('');
  readonly error = signal('');
  readonly formError = signal('');
  form: AnyRow = this.emptyForm();

  readonly currentLabel = computed(() => this.tabs.find(t => t.key === this.activeTab())?.label ?? '');
  readonly currentDesc = computed(() => this.tabs.find(t => t.key === this.activeTab())?.desc ?? '');
  readonly currentIcon = computed(() => this.tabs.find(t => t.key === this.activeTab())?.icon ?? 'pi pi-folder');
  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    let list = this.rows();
    if (this.activeTab() !== 'tipos-cambio') {
      if (this.statusFilter() === 'activos') list = list.filter(r => !!r['activo']);
      if (this.statusFilter() === 'inactivos') list = list.filter(r => !r['activo']);
    }
    if (!q) return list;
    return list.filter(r => Object.values(r).some(v => String(v ?? '').toLowerCase().includes(q)));
  });

  constructor() {
    this.refreshCounts();
    this.route.queryParamMap.subscribe(p => {
      const t = (p.get('tab') as TabKey) || '';
      if (t && this.tabs.some(x => x.key === t)) {
        this.activeTab.set(t);
        this.listModalOpen.set(true);
        this.load();
      } else {
        this.listModalOpen.set(false);
        this.formModalOpen.set(false);
      }
    });
  }

  countFor(key: TabKey) { return this.counts()[key]?.total ?? 0; }
  activeCountFor(key: TabKey) { return this.counts()[key]?.activos ?? 0; }
  rowKey(row: AnyRow) { return String(row['id'] ?? row['codigo'] ?? row['fecha']); }
  emptyForm(): AnyRow { return { codigo: '', nombre: '', descripcion: '', sigla: '', codigo_sunat: '', activo: true, fecha: new Date().toISOString().slice(0, 10), compra: 0, venta: 0 }; }

  openModule(tab: TabKey) { this.search.set(''); this.statusFilter.set('todos'); this.router.navigate([], { relativeTo: this.route, queryParams: { tab } }); }
  closeListModal() { this.router.navigate([], { relativeTo: this.route, queryParams: { tab: null } }); }
  openCreate() { this.editing.set(null); this.form = this.emptyForm(); this.formError.set(''); this.formModalOpen.set(true); }
  openEdit(row: AnyRow) { this.editing.set(row); this.form = { ...this.emptyForm(), ...row, fecha: String(row['fecha'] ?? '').slice(0, 10) }; this.formError.set(''); this.formModalOpen.set(true); }
  closeFormModal() { if (this.saving()) return; this.formModalOpen.set(false); }

  private apiFor(tab: TabKey): any {
    switch (tab) {
      case 'categorias': return this.categoriaApi;
      case 'marcas': return this.marcaApi;
      case 'unidades': return this.unidadApi;
      case 'producto-conceptos': return this.productoConceptoApi;
      case 'metodos-pago': return this.metodoPagoApi;
      case 'bancos': return this.bancoApi;
      case 'billeteras-digitales': return this.billeteraApi;
      case 'tipos-cambio': return this.tipoCambioApi;
      case 'tipos-documento': return this.tipoDocumentoApi;
    }
  }

  refreshCounts() {
    const keys = this.tabs.map(t => t.key);
    for (const key of keys) {
      this.apiFor(key).list().subscribe({
        next: (r: any[]) => {
          const list = r ?? [];
          this.counts.update(c => ({ ...c, [key]: { total: list.length, activos: list.filter(x => !!x['activo']).length } }));
        },
        error: () => this.counts.update(c => ({ ...c, [key]: { total: 0, activos: 0 } })),
      });
    }
  }

  load(tab: TabKey = this.activeTab()) {
    this.loading.set(true); this.error.set('');
    this.apiFor(tab).list().subscribe({
      next: (r: any[]) => { this.rows.set(r ?? []); this.loading.set(false); this.counts.update(c => ({ ...c, [tab]: { total: (r ?? []).length, activos: (r ?? []).filter(x => !!x['activo']).length } })); },
      error: (e: any) => { this.error.set(e?.error?.message || 'No se pudo cargar'); this.loading.set(false); },
    });
  }

  save() {
    this.formError.set(''); this.msg.set('');
    const tab = this.activeTab();
    let payload: any;
    if (tab === 'tipos-cambio') {
      payload = { fecha: this.form['fecha'], compra: Number(this.form['compra']), venta: Number(this.form['venta']) };
    } else if (tab === 'unidades') {
      payload = { codigo: String(this.form['codigo'] || '').trim().toUpperCase(), nombre: String(this.form['nombre'] || '').trim(), activo: !!this.form['activo'] };
    } else if (tab === 'tipos-documento') {
      payload = {
        codigo: String(this.form['codigo'] || '').trim(),
        descripcion: String(this.form['descripcion'] || '').trim(),
        sigla: String(this.form['sigla'] || '').trim().toUpperCase(),
        codigo_sunat: String(this.form['codigo_sunat'] || '').trim() || null,
        activo: !!this.form['activo'],
      };
    } else if (tab === 'producto-conceptos') {
      payload = { codigo: String(this.form['codigo'] || '').trim().toUpperCase(), nombre: String(this.form['nombre'] || '').trim(), activo: !!this.form['activo'] };
    } else {
      payload = { nombre: String(this.form['nombre'] || '').trim(), activo: !!this.form['activo'] };
    }

    if (tab === 'unidades' && !payload.codigo) { this.formError.set('Código es requerido'); return; }
    if (tab === 'producto-conceptos' && (!payload.codigo || !payload.nombre)) { this.formError.set('Código y nombre son requeridos'); return; }
    if (tab === 'tipos-documento' && (!payload.codigo || !payload.descripcion || !payload.sigla)) { this.formError.set('Código, descripción y sigla son requeridos'); return; }
    if (!['tipos-cambio','tipos-documento','producto-conceptos'].includes(tab) && !payload.nombre) { this.formError.set('Nombre es requerido'); return; }
    if (tab === 'tipos-cambio' && (!payload.fecha || !(payload.compra > 0) || !(payload.venta > 0))) { this.formError.set('Fecha, compra y venta son requeridos'); return; }

    this.saving.set(true);
    const editing = this.editing();
    const id = editing ? String(editing['id'] ?? editing['codigo']) : '';
    const req = editing
      ? this.apiFor(tab).update(id, tab === 'unidades' ? { nombre: payload.nombre, activo: payload.activo } : (tab === 'tipos-documento' ? { descripcion: payload.descripcion, sigla: payload.sigla, codigo_sunat: payload.codigo_sunat, activo: payload.activo } : payload))
      : this.apiFor(tab).create(payload);
    req.subscribe({
      next: () => { this.saving.set(false); this.formModalOpen.set(false); this.msg.set(editing ? 'Actualizado correctamente.' : 'Creado correctamente.'); this.load(tab); this.refreshCounts(); },
      error: (e: any) => { this.saving.set(false); this.formError.set(e?.error?.message || 'No se pudo guardar'); },
    });
  }

  toggleActive(row: AnyRow) {
    const tab = this.activeTab();
    if (tab === 'tipos-cambio') return;
    const id = this.rowKey(row);
    this.savingRowId.set(id); this.error.set(''); this.msg.set('');
    this.apiFor(tab).update(String(row['id'] ?? row['codigo']), { activo: !row['activo'] }).subscribe({
      next: () => { this.savingRowId.set(null); this.msg.set(!row['activo'] ? 'Registro activado.' : 'Registro desactivado.'); this.load(tab); this.refreshCounts(); },
      error: (e: any) => { this.savingRowId.set(null); this.error.set(e?.error?.message || 'No se pudo actualizar el estado'); },
    });
  }

  remove(row: AnyRow) {
    const label = row['nombre'] ?? row['codigo'] ?? row['fecha'];
    if (!confirm(`¿Eliminar "${label}"?`)) return;
    this.msg.set(''); this.error.set('');
    const tab = this.activeTab();
    this.apiFor(tab).remove(String(row['id'] ?? row['codigo'])).subscribe({
      next: () => { this.msg.set('Eliminado correctamente.'); this.load(tab); this.refreshCounts(); },
      error: (e: any) => { this.error.set(e?.error?.message || 'No se pudo eliminar'); },
    });
  }
}

