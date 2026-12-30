import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ClienteApi, type Cliente, type CreateClientePayload, type TipoPersona } from '../../core/clientes/cliente.api';
import { ConsultaApi } from '../../core/consulta/consulta.api';
import { UbigeoApi, type Departamento, type Distrito, type Provincia } from '../../core/ubigeo/ubigeo.api';

@Component({
  selector: 'app-clientes-page',
  imports: [FormsModule],
  template: `
    <div class="space-y-4">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Clientes</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ clientes().length }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Total registrados</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Activos</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-emerald-700">{{ activos() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Disponibles</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Inactivos</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-700">{{ inactivos() }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Dados de baja</p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Mostrando</p>
          <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ filtered().length }}</p>
          <p class="m-0 mt-1 text-xs text-slate-500">Según filtros</p>
        </div>
      </div>

      <section class="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
        <div class="flex items-center border-b border-slate-300 bg-white px-4">
          @for (tab of tabs; track tab.value) {
            <button type="button" (click)="estadoFilter.set(tab.value)" class="-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-[13px] font-semibold transition" [class]="estadoFilter() === tab.value ? 'border-[#714B67] text-[#714B67]' : 'border-transparent text-slate-500 hover:text-slate-800'">{{ tab.label }}</button>
          }
        </div>

        <div class="flex flex-col gap-3 border-b border-slate-300 bg-[#f8f9fa] px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div class="flex flex-1 flex-col gap-3 md:flex-row md:items-center md:flex-wrap">
            <div class="relative w-full md:max-w-sm">
              <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
              <input [ngModel]="search()" (ngModelChange)="search.set($event)" type="text" placeholder="Buscar por nombre o documento..."
                class="h-9 w-full rounded border border-slate-300 bg-white pl-9 pr-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" />
            </div>
            <select [ngModel]="tipoPersonaFilter()" (ngModelChange)="tipoPersonaFilter.set($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-700 outline-none transition hover:border-slate-400 focus:border-[#714B67] md:w-44">
              <option value="">Todas las personas</option>
              <option value="NATURAL">Natural</option>
              <option value="JURIDICA">Jurídica</option>
            </select>
            <select [ngModel]="tipoDocFilter()" (ngModelChange)="tipoDocFilter.set($event)" class="h-9 w-full rounded border border-slate-300 bg-white px-3 text-[13px] text-slate-700 outline-none transition hover:border-slate-400 focus:border-[#714B67] md:w-44">
              <option value="">Todos los documentos</option>
              <option value="1">DNI</option>
              <option value="6">RUC</option>
              <option value="4">CE</option>
              <option value="7">Pasaporte</option>
              <option value="0">Otros</option>
            </select>
            <button type="button" (click)="clearFilters()" class="inline-flex h-9 items-center justify-center rounded px-3 text-[13px] font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900">Limpiar</button>
          </div>
          <button type="button" (click)="openCreate()" class="inline-flex h-9 items-center gap-2 rounded bg-blue-600 px-3.5 text-[13px] font-semibold text-white transition hover:bg-blue-700">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
            Nuevo cliente
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr class="border-b border-slate-300 bg-[#f8f9fa]">
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Cliente</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Documento</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Contacto</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Dirección</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Estado</th>
                <th class="px-4 py-2.5 text-[13px] font-semibold text-slate-700 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              @for (c of filtered(); track c.id) {
                <tr class="border-b border-slate-200 bg-white transition-colors duration-100 hover:bg-[#eef5ff]">
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-semibold text-slate-900">{{ c.razon_social }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ c.nombre_comercial || (c.tipo_persona === 'JURIDICA' ? 'Persona jurídica' : 'Persona natural') }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <p class="m-0 text-[13px] font-medium text-slate-900">{{ docLabel(c.tipo_doc_codigo) }}: {{ c.nro_doc }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ c.tipo_persona }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-700">
                    <p class="m-0">{{ c.telefono || '—' }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ c.email || 'Sin correo' }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3 text-[13px] text-slate-700">
                    <p class="m-0 truncate max-w-[260px]">{{ c.direccion || '—' }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ c.ubigeo || '' }}</p>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-3">
                    <span class="inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium" [class]="c.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'">{{ c.activo ? 'Activo' : 'Inactivo' }}</span>
                  </td>
                  <td class="px-4 py-3 text-right">
                    <div class="inline-flex items-center gap-3">
                      <button type="button" (click)="openEdit(c)" class="text-[13px] font-medium text-[#714B67] hover:underline">Editar</button>
                      <button type="button" (click)="toggleActivo(c)" class="text-[13px] font-medium hover:underline" [class]="c.activo ? 'text-red-600' : 'text-emerald-700'">{{ c.activo ? 'Desactivar' : 'Activar' }}</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-5 py-14">
                    <div class="mx-auto flex max-w-sm flex-col items-center text-center">
                      <div class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Z"/></svg>
                      </div>
                      <p class="m-0 mt-4 text-[13px] font-medium text-slate-800">{{ loading() ? 'Cargando clientes...' : 'No se encontraron clientes' }}</p>
                      <p class="m-0 mt-1 text-[13px] text-slate-500">{{ loading() ? 'Espere un momento.' : (loadError() || 'Crea tu primer cliente.') }}</p>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      @if (showForm()) {
        <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/45 p-4 sm:p-6" (click)="closeForm()">
          <div class="w-full max-w-3xl rounded-2xl bg-white shadow-xl ring-1 ring-slate-200" (click)="$event.stopPropagation()">
            <div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 class="m-0 text-base font-semibold text-slate-900">{{ editing() ? 'Editar cliente' : 'Nuevo cliente' }}</h2>
                <p class="m-0 mt-0.5 text-[12px] text-slate-500">Registra los datos del cliente.</p>
              </div>
              <button type="button" (click)="closeForm()" class="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800">✕</button>
            </div>
            <div class="space-y-4 px-5 py-4">
              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label class="block text-[12px] font-medium text-slate-600">Tipo documento
                  <select [(ngModel)]="form.tipo_doc_codigo" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]">
                    <option value="6">RUC</option>
                    <option value="1">DNI</option>
                    <option value="4">Carnet Extranjeria</option>
                    <option value="7">Pasaporte</option>
                    <option value="0">Otros</option>
                  </select>
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Nro. documento
                  <div class="mt-1 flex gap-2">
                    <input [(ngModel)]="form.nro_doc" class="h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" [placeholder]="form.tipo_doc_codigo === '6' ? '11 digitos' : 'Numero'" />
                    @if (form.tipo_doc_codigo === '6') {
                      <button type="button" (click)="consultarDocumento()" [disabled]="consultando()" class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded border border-slate-300 bg-white px-3 text-[12px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                        {{ consultando() ? 'Buscando...' : 'Buscar RUC' }}
                      </button>
                    }
                  </div>
                  @if (consultaError()) { <p class="m-0 mt-1 text-[11px] text-red-600">{{ consultaError() }}</p> }
                  @if (consultaMsg()) { <p class="m-0 mt-1 text-[11px] text-emerald-700">{{ consultaMsg() }}</p> }
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Tipo persona
                  <select [(ngModel)]="form.tipo_persona" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]">
                    <option value="NATURAL">Natural</option>
                    <option value="JURIDICA">Juridica</option>
                  </select>
                </label>
                <label class="block text-[12px] font-medium text-slate-600 sm:col-span-2">Razon social / Nombre
                  <input [(ngModel)]="form.razon_social" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Nombre comercial
                  <input [(ngModel)]="form.nombre_comercial" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600 sm:col-span-2 lg:col-span-3">Direccion
                  <input [(ngModel)]="form.direccion" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Direccion fiscal / domicilio" />
                </label>

                <div class="block text-[12px] font-medium text-slate-600 relative">
                  <span>Departamento</span>
                  <button type="button" (click)="toggleDepDD()" class="mt-1 flex h-9 w-full items-center justify-between rounded border border-slate-300 bg-white px-3 text-[13px] font-normal text-slate-700 outline-none focus:border-[#714B67]">
                    <span class="truncate">{{ depNombre() || 'Seleccionar...' }}</span>
                    <i class="pi pi-chevron-down text-[10px] text-slate-400"></i>
                  </button>
                  @if (depOpen()) {
                    <div class="absolute z-30 mt-1 w-full rounded border border-slate-200 bg-white shadow-lg">
                      <div class="border-b border-slate-100 p-1.5">
                        <input [ngModel]="depQuery()" (ngModelChange)="depQuery.set($event)" placeholder="Buscar..." class="h-8 w-full rounded border border-slate-200 px-2 text-[12px] outline-none focus:border-[#714B67]" />
                      </div>
                      <div class="max-h-44 overflow-auto py-1">
                        <button type="button" (click)="selectDepartamento('')" class="block w-full px-3 py-1.5 text-left text-[12px] text-slate-500 hover:bg-slate-50">Seleccionar...</button>
                        @for (d of departamentosFiltrados(); track d.codigo) {
                          <button type="button" (click)="selectDepartamento(d.codigo)" class="block w-full px-3 py-1.5 text-left text-[12px] hover:bg-[#F6F1F5]" [class.bg-[#F6F1F5]]="dep()===d.codigo" [class.text-[#714B67]]="dep()===d.codigo">{{ d.nombre }}</button>
                        }
                        @if (departamentosFiltrados().length === 0) { <div class="px-3 py-2 text-[12px] text-slate-400">Sin resultados</div> }
                      </div>
                    </div>
                  }
                </div>
                <div class="block text-[12px] font-medium text-slate-600 relative">
                  <span>Provincia</span>
                  <button type="button" (click)="toggleProvDD()" [disabled]="!dep()" class="mt-1 flex h-9 w-full items-center justify-between rounded border border-slate-300 bg-white px-3 text-[13px] font-normal text-slate-700 outline-none focus:border-[#714B67] disabled:bg-slate-50 disabled:text-slate-400">
                    <span class="truncate">{{ provNombre() || (dep() ? 'Seleccionar...' : 'Elige departamento') }}</span>
                    <i class="pi pi-chevron-down text-[10px] text-slate-400"></i>
                  </button>
                  @if (provOpen()) {
                    <div class="absolute z-30 mt-1 w-full rounded border border-slate-200 bg-white shadow-lg">
                      <div class="border-b border-slate-100 p-1.5">
                        <input [ngModel]="provQuery()" (ngModelChange)="provQuery.set($event)" placeholder="Buscar..." class="h-8 w-full rounded border border-slate-200 px-2 text-[12px] outline-none focus:border-[#714B67]" />
                      </div>
                      <div class="max-h-44 overflow-auto py-1">
                        <button type="button" (click)="selectProvincia('')" class="block w-full px-3 py-1.5 text-left text-[12px] text-slate-500 hover:bg-slate-50">Seleccionar...</button>
                        @for (p of provinciasFiltradas(); track p.codigo) {
                          <button type="button" (click)="selectProvincia(p.codigo)" class="block w-full px-3 py-1.5 text-left text-[12px] hover:bg-[#F6F1F5]" [class.bg-[#F6F1F5]]="prov()===p.codigo" [class.text-[#714B67]]="prov()===p.codigo">{{ p.nombre }}</button>
                        }
                        @if (provinciasFiltradas().length === 0) { <div class="px-3 py-2 text-[12px] text-slate-400">Sin resultados</div> }
                      </div>
                    </div>
                  }
                </div>
                <div class="block text-[12px] font-medium text-slate-600 relative">
                  <span>Distrito</span>
                  <button type="button" (click)="toggleDistDD()" [disabled]="!prov()" class="mt-1 flex h-9 w-full items-center justify-between rounded border border-slate-300 bg-white px-3 text-[13px] font-normal text-slate-700 outline-none focus:border-[#714B67] disabled:bg-slate-50 disabled:text-slate-400">
                    <span class="truncate">{{ distNombre() || (prov() ? 'Seleccionar...' : 'Elige provincia') }}</span>
                    <i class="pi pi-chevron-down text-[10px] text-slate-400"></i>
                  </button>
                  @if (distOpen()) {
                    <div class="absolute z-30 mt-1 w-full rounded border border-slate-200 bg-white shadow-lg">
                      <div class="border-b border-slate-100 p-1.5">
                        <input [ngModel]="distQuery()" (ngModelChange)="distQuery.set($event)" placeholder="Buscar..." class="h-8 w-full rounded border border-slate-200 px-2 text-[12px] outline-none focus:border-[#714B67]" />
                      </div>
                      <div class="max-h-44 overflow-auto py-1">
                        <button type="button" (click)="selectDistrito('')" class="block w-full px-3 py-1.5 text-left text-[12px] text-slate-500 hover:bg-slate-50">Seleccionar...</button>
                        @for (d of distritosFiltrados(); track d.codigo) {
                          <button type="button" (click)="selectDistrito(d.codigo)" class="block w-full px-3 py-1.5 text-left text-[12px] hover:bg-[#F6F1F5]" [class.bg-[#F6F1F5]]="dist()===d.codigo" [class.text-[#714B67]]="dist()===d.codigo">{{ d.nombre }}</button>
                        }
                        @if (distritosFiltrados().length === 0) { <div class="px-3 py-2 text-[12px] text-slate-400">Sin resultados</div> }
                      </div>
                    </div>
                  }
                </div>
                <label class="block text-[12px] font-medium text-slate-600">Ubigeo
                  <input [ngModel]="form.ubigeo" readonly class="mt-1 h-9 w-full rounded border border-slate-200 bg-slate-50 px-3 text-[13px] text-slate-700 outline-none" placeholder="Se completa al elegir distrito" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Email
                  <input [(ngModel)]="form.email" type="email" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Telefono
                  <input [(ngModel)]="form.telefono" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="flex items-center gap-2 text-[13px] text-slate-700 pt-6">
                  <input type="checkbox" [(ngModel)]="form.retenedor" class="h-4 w-4 rounded border-slate-300" /> Agente retenedor
                </label>
                <label class="flex items-center gap-2 text-[13px] text-slate-700 pt-6">
                  <input type="checkbox" [(ngModel)]="form.activo" class="h-4 w-4 rounded border-slate-300" /> Activo
                </label>
              </div>
              @if (saveError()) { <p class="m-0 rounded bg-red-50 px-3 py-2 text-[12px] text-red-700">{{ saveError() }}</p> }
            </div>
            <div class="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button type="button" (click)="closeForm()" class="inline-flex h-9 items-center rounded border border-slate-300 bg-white px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Cancelar</button>
              <button type="button" (click)="save()" [disabled]="saving()" class="inline-flex h-9 items-center rounded bg-blue-600 px-4 text-[13px] font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{{ saving() ? 'Guardando...' : 'Guardar' }}</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ClientesPage {
  private readonly api = inject(ClienteApi);
  private readonly consultaApi = inject(ConsultaApi);
  private readonly ubigeoApi = inject(UbigeoApi);

  readonly tabs = [
    { label: 'Todos', value: 'TODOS' as const },
    { label: 'Activos', value: 'ACTIVO' as const },
    { label: 'Inactivos', value: 'INACTIVO' as const },
  ];

  readonly clientes = signal<Cliente[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly search = signal('');
  readonly estadoFilter = signal<'TODOS' | 'ACTIVO' | 'INACTIVO'>('TODOS');
  readonly tipoPersonaFilter = signal<'' | TipoPersona>('');
  readonly tipoDocFilter = signal('');

  readonly showForm = signal(false);
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly editing = signal<Cliente | null>(null);
  readonly consultando = signal(false);
  readonly consultaError = signal('');
  readonly consultaMsg = signal('');
  form: CreateClientePayload = this.emptyForm();
  readonly dep = signal('');
  readonly prov = signal('');
  readonly dist = signal('');
  readonly departamentos = signal<Departamento[]>([]);
  readonly provincias = signal<Provincia[]>([]);
  readonly distritos = signal<Distrito[]>([]);
  readonly depOpen = signal(false);
  readonly provOpen = signal(false);
  readonly distOpen = signal(false);
  readonly depQuery = signal('');
  readonly provQuery = signal('');
  readonly distQuery = signal('');
  readonly depNombre = computed(() => this.departamentos().find((x) => x.codigo === this.dep())?.nombre ?? '');
  readonly provNombre = computed(() => this.provincias().find((x) => x.codigo === this.prov())?.nombre ?? '');
  readonly distNombre = computed(() => this.distritos().find((x) => x.codigo === this.dist())?.nombre ?? '');
  readonly departamentosFiltrados = computed(() => { const q=this.depQuery().trim().toLowerCase(); const rows=this.departamentos(); return q?rows.filter(r=>r.nombre.toLowerCase().includes(q)):rows; });
  readonly provinciasFiltradas = computed(() => { const q=this.provQuery().trim().toLowerCase(); const rows=this.provincias(); return q?rows.filter(r=>r.nombre.toLowerCase().includes(q)):rows; });
  readonly distritosFiltrados = computed(() => { const q=this.distQuery().trim().toLowerCase(); const rows=this.distritos(); return q?rows.filter(r=>r.nombre.toLowerCase().includes(q)):rows; });

  readonly activos = computed(() => this.clientes().filter((c) => c.activo).length);
  readonly inactivos = computed(() => this.clientes().filter((c) => !c.activo).length);
  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const estado = this.estadoFilter();
    const tp = this.tipoPersonaFilter();
    const td = this.tipoDocFilter();
    return this.clientes().filter((c) => {
      if (estado === 'ACTIVO' && !c.activo) return false;
      if (estado === 'INACTIVO' && c.activo) return false;
      if (tp && c.tipo_persona !== tp) return false;
      if (td && c.tipo_doc_codigo !== td) return false;
      if (!q) return true;
      const hay = `${c.razon_social} ${c.nombre_comercial ?? ''} ${c.nro_doc} ${c.email ?? ''} ${c.telefono ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  });

  constructor() { this.load(); this.loadDepartamentos(); }

  private loadDepartamentos(): void {
    this.ubigeoApi.departamentos().subscribe({ next: (rows) => this.departamentos.set(rows ?? []), error: () => this.departamentos.set([]) });
  }

  private ensureDepartamentosLoaded(): void {
    if (this.departamentos().length > 0) return;
    this.loadDepartamentos();
  }

  load(): void {
    this.loading.set(true); this.loadError.set('');
    this.api.list().subscribe({
      next: (rows) => { this.clientes.set(rows ?? []); this.loading.set(false); },
      error: (err) => { this.clientes.set([]); this.loading.set(false); this.loadError.set(err?.error?.message || err?.error?.error || 'No se pudo cargar clientes.'); },
    });
  }

  private emptyForm(): CreateClientePayload {
    return { tipo_doc_codigo: '6', nro_doc: '', tipo_persona: 'JURIDICA', razon_social: '', nombre_comercial: '', direccion: '', ubigeo: '', email: '', telefono: '', retenedor: false, activo: true };
  }

  private syncUbigeoParts(u?: string | null): void {
    const v = (u || '').replace(/\D/g, '');
    this.dep.set(v.slice(0, 2));
    this.prov.set(v.slice(2, 4));
    this.dist.set(v.slice(4, 6));
    const dep=this.dep(), prov=this.prov(), dist=this.dist();
    this.form.ubigeo = (dep && prov && dist) ? `${dep}${prov}${dist}` : v;
  }

  onDepartamentoChange(codigo: string): void {
    this.dep.set(codigo || '');
    this.prov.set('');
    this.dist.set('');
    this.provincias.set([]);
    this.distritos.set([]);
    this.form.ubigeo = '';
    const dep = this.dep();
    if (dep) this.ubigeoApi.provincias(dep).subscribe({ next: (rows) => this.provincias.set(rows ?? []), error: () => this.provincias.set([]) });
  }

  onProvinciaChange(codigo: string): void {
    this.prov.set(codigo || '');
    this.dist.set('');
    this.distritos.set([]);
    this.form.ubigeo = '';
    const dep = this.dep(); const prov = this.prov();
    if (dep && prov) this.ubigeoApi.distritos(dep, prov).subscribe({ next: (rows) => this.distritos.set(rows ?? []), error: () => this.distritos.set([]) });
  }

  onDistritoChange(codigo: string): void {
    this.dist.set(codigo || '');
    const dep = this.dep(), prov = this.prov(), dist = this.dist();
    this.form.ubigeo = (dep && prov && dist) ? `${dep}${prov}${dist}` : '';
  }

  private loadUbigeoFromValue(u?: string | null): void {
    this.syncUbigeoParts(u);
    this.provincias.set([]); this.distritos.set([]);
    if (this.departamentos().length === 0) {
      this.ubigeoApi.departamentos().subscribe({ next: (rows) => this.departamentos.set(rows ?? []), error: () => this.departamentos.set([]) });
    }
    const dep = this.dep();
    if (dep) {
      this.ubigeoApi.provincias(dep).subscribe({
        next: (provs) => {
          this.provincias.set(provs ?? []);
          const d = this.dep(); const p = this.prov();
          if (d && p) {
            this.ubigeoApi.distritos(d, p).subscribe({ next: (dists) => this.distritos.set(dists ?? []), error: () => this.distritos.set([]) });
          }
        },
        error: () => this.provincias.set([]),
      });
    }
  }

  toggleDepDD(): void { const v = !this.depOpen(); this.depOpen.set(v); this.provOpen.set(false); this.distOpen.set(false); if (v) this.depQuery.set(''); }
  toggleProvDD(): void { if (!this.dep()) return; const v = !this.provOpen(); this.provOpen.set(v); this.depOpen.set(false); this.distOpen.set(false); if (v) this.provQuery.set(''); }
  toggleDistDD(): void { if (!this.prov()) return; const v = !this.distOpen(); this.distOpen.set(v); this.depOpen.set(false); this.provOpen.set(false); if (v) this.distQuery.set(''); }
  selectDepartamento(codigo: string): void { this.onDepartamentoChange(codigo); this.depOpen.set(false); this.depQuery.set(''); }
  selectProvincia(codigo: string): void { this.onProvinciaChange(codigo); this.provOpen.set(false); this.provQuery.set(''); }
  selectDistrito(codigo: string): void { this.onDistritoChange(codigo); this.distOpen.set(false); this.distQuery.set(''); }

  openCreate(): void { this.editing.set(null); this.form = this.emptyForm(); this.dep.set(''); this.prov.set(''); this.dist.set(''); this.provincias.set([]); this.distritos.set([]); this.depOpen.set(false); this.provOpen.set(false); this.distOpen.set(false); this.depQuery.set(''); this.provQuery.set(''); this.distQuery.set(''); this.saveError.set(''); this.consultaError.set(''); this.consultaMsg.set(''); this.ensureDepartamentosLoaded(); this.showForm.set(true); }
  openEdit(c: Cliente): void {
    this.editing.set(c);
    this.form = { tipo_doc_codigo: c.tipo_doc_codigo, nro_doc: c.nro_doc, tipo_persona: c.tipo_persona, razon_social: c.razon_social, nombre_comercial: c.nombre_comercial ?? '', direccion: c.direccion ?? '', ubigeo: c.ubigeo ?? '', email: c.email ?? '', telefono: c.telefono ?? '', retenedor: !!c.retenedor, activo: !!c.activo };
    this.depOpen.set(false); this.provOpen.set(false); this.distOpen.set(false); this.depQuery.set(''); this.provQuery.set(''); this.distQuery.set('');
    this.ensureDepartamentosLoaded();
    this.loadUbigeoFromValue(c.ubigeo);
    this.saveError.set(''); this.consultaError.set(''); this.consultaMsg.set(''); this.showForm.set(true);
  }
  closeForm(): void { if (!this.saving()) { this.showForm.set(false); this.depOpen.set(false); this.provOpen.set(false); this.distOpen.set(false); } }

  save(): void {
    const f = this.form;
    if (!f.tipo_doc_codigo?.trim() || !f.nro_doc?.trim() || !f.razon_social?.trim()) { this.saveError.set('Tipo de documento, número y razón social son obligatorios.'); return; }
    const payload: CreateClientePayload = {
      tipo_doc_codigo: f.tipo_doc_codigo.trim(),
      nro_doc: f.nro_doc.trim(),
      tipo_persona: f.tipo_persona,
      razon_social: f.razon_social.trim(),
      nombre_comercial: f.nombre_comercial?.trim() || null,
      direccion: f.direccion?.trim() || null,
      ubigeo: f.ubigeo?.trim() || null,
      email: f.email?.trim() || null,
      telefono: f.telefono?.trim() || null,
      retenedor: !!f.retenedor,
      activo: !!f.activo,
    };
    this.saving.set(true); this.saveError.set('');
    const editing = this.editing();
    const req = editing ? this.api.update(editing.id, payload) : this.api.create(payload);
    req.subscribe({
      next: () => { this.saving.set(false); this.showForm.set(false); this.load(); },
      error: (err) => { this.saving.set(false); this.saveError.set(err?.error?.message || err?.error?.error || 'No se pudo guardar el cliente.'); },
    });
  }

  toggleActivo(c: Cliente): void {
    const req = c.activo ? this.api.remove(c.id) : this.api.update(c.id, { activo: true });
    req.subscribe({ next: () => this.load(), error: (err) => { this.loadError.set(err?.error?.message || err?.error?.error || 'No se pudo actualizar.'); } });
  }

  consultarDocumento(): void {
    const ruc = (this.form.nro_doc || '').trim();
    if (!/^\d{11}$/.test(ruc)) { this.consultaError.set('Ingresa un RUC de 11 digitos.'); this.consultaMsg.set(''); return; }
    this.consultando.set(true); this.consultaError.set(''); this.consultaMsg.set('');
    this.consultaApi.consultarRuc(ruc).subscribe({
      next: (res) => {
        this.form.tipo_doc_codigo = '6';
        this.form.tipo_persona = 'JURIDICA';
        this.form.nro_doc = res.ruc || ruc;
        this.form.razon_social = res.razon_social || this.form.razon_social;
        this.form.direccion = res.direccion || this.form.direccion || '';
        this.form.ubigeo = res.ubigeo || this.form.ubigeo || '';
        this.loadUbigeoFromValue(this.form.ubigeo);
        this.consultaMsg.set(res.es_baja ? `Encontrado (estado: ${res.estado || 'BAJA'})` : `Encontrado: ${res.condicion || res.estado || 'ACTIVO'}`);
        this.consultando.set(false);
      },
      error: (err) => { this.consultando.set(false); this.consultaError.set(err?.error?.message || err?.error?.error || 'No se pudo consultar el RUC.'); },
    });
  }

  clearFilters(): void { this.search.set(''); this.estadoFilter.set('TODOS'); this.tipoPersonaFilter.set(''); this.tipoDocFilter.set(''); }
  docLabel(code: string): string { return ({ '1': 'DNI', '6': 'RUC', '4': 'CE', '7': 'PAS', '0': 'OTRO' } as Record<string,string>)[code] ?? code; }
}
