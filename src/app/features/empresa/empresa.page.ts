import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { CiaApi, type Cia, type UpdateCiaPayload } from '../../core/auth/cia.api';
import { SucursalApi, type Sucursal, type SucursalPayload } from '../../core/auth/sucursal.api';
import { ConsultaApi } from '../../core/consulta/consulta.api';
import { UbigeoApi, type Departamento, type Distrito, type Provincia } from '../../core/ubigeo/ubigeo.api';
import { environment } from '../../../environments/environment';

type CiaForm = { ruc: string; razon_social: string; nombre_comercial: string; direccion: string; emite_igv: boolean; usuario_sol: string; clave_sol_encriptada: string; sunat_client_id: string; sunat_client_secret_enc: string; cuenta_detraccion: string; limite_retencion: number | string; logo_url: string; };

@Component({
  selector: 'app-empresa-page',
  imports: [FormsModule],
  template: `
    <div class="space-y-4">
      <section class="rounded-lg border border-slate-300 bg-white shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5">
          <div>
            <h1 class="m-0 text-lg font-semibold text-slate-900">Empresa y sucursales</h1>
            <p class="mt-1 m-0 text-[13px] text-slate-500">Administra la informaciÃ³n de tu empresa y sus sucursales.</p>
          </div>
          @if (activeTab() === 'empresas') {
            <button type="button" (click)="openCreateEmpresa()" class="inline-flex h-9 items-center gap-2 rounded bg-[#714B67] px-4 text-[13px] font-medium text-white hover:bg-[#5f3f56]">
              <i class="pi pi-plus text-[12px]"></i> Nueva empresa
            </button>
          } @else {
            <button type="button" (click)="openCreateSucursal()" [disabled]="!activeCiaId()" class="inline-flex h-9 items-center gap-2 rounded bg-[#714B67] px-4 text-[13px] font-medium text-white hover:bg-[#5f3f56] disabled:opacity-60">
              <i class="pi pi-plus text-[12px]"></i> Nueva sucursal
            </button>
          }
        </div>

        <div class="p-4 sm:p-5 space-y-4">
          <div class="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button type="button" (click)="activeTab.set('empresas')" class="rounded-md px-4 py-2 text-[13px] font-medium transition" [class]="activeTab()==='empresas' ? 'bg-white text-[#714B67] shadow-sm' : 'text-slate-600 hover:text-slate-900'">Empresas</button>
            <button type="button" (click)="activeTab.set('sucursales')" class="rounded-md px-4 py-2 text-[13px] font-medium transition" [class]="activeTab()==='sucursales' ? 'bg-white text-[#714B67] shadow-sm' : 'text-slate-600 hover:text-slate-900'">Sucursales</button>
          </div>

          @if (pageError()) { <div class="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ pageError() }}</div> }
          @if (pageMsg()) { <div class="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] text-emerald-700">{{ pageMsg() }}</div> }

          @if (activeTab() === 'empresas') {
            <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              @for (c of cias(); track c.id) {
                <article class="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-[#d8cdd6] hover:shadow-[0_10px_24px_-16px_rgba(15,23,42,0.25)]">
                  <div class="p-4">
                    <div class="flex items-center gap-3">
                      <div class="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                        @if (logoSrc(c.logo_url)) {
                          <img [src]="logoSrc(c.logo_url)" [alt]="c.razon_social" class="h-full w-full object-cover" />
                        } @else {
                          <div class="grid h-full w-full place-items-center bg-[#f7f3f6] text-[15px] font-semibold tracking-tight text-[#714B67]">
                            {{ (c.razon_social || 'E').charAt(0) }}
                          </div>
                        }
                      </div>
                      <div class="min-w-0 flex-1">
                        <div class="flex items-start justify-between gap-2">
                          <p class="m-0 truncate text-[16px] font-semibold leading-[1.25] tracking-[-0.015em] text-slate-900" [title]="c.razon_social">{{ c.razon_social }}</p>
                          @if (isActiveCia(c.id)) {
                            <span class="inline-flex shrink-0 items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold tracking-[0.01em] text-emerald-700 ring-1 ring-inset ring-emerald-200/80">Activa</span>
                          }
                        </div>
                        <p class="m-0 mt-1 text-[12px] font-medium tracking-[0.01em] text-slate-400">RUC <span class="ml-1 font-semibold tracking-[0.02em] text-slate-700">{{ c.ruc }}</span></p>
                      </div>
                    </div>

                    <div class="mt-4 space-y-3 border-t border-slate-100 pt-3.5">
                      <div class="min-w-0">
                        <p class="m-0 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                          <i class="pi pi-map-marker text-[10px] text-slate-400"></i>UbicaciÃ³n
                        </p>
                        <p class="m-0 mt-1 text-[13px] leading-[1.55] text-slate-600" [title]="c.direccion || ''">{{ c.direccion || 'Sin direcciÃ³n' }}</p>
                      </div>
                      <div class="min-w-0">
                        <p class="m-0 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                          <i class="pi pi-id-card text-[10px] text-slate-400"></i>Usuario SOL
                        </p>
                        <p class="m-0 mt-1 truncate text-[13px] font-medium tracking-[0.005em] text-slate-800" [title]="c.usuario_sol || ''">{{ c.usuario_sol || 'No configurado' }}</p>
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center justify-end border-t border-slate-100 bg-slate-50/40 px-4 py-2.5">
                    <button type="button" (click)="openEdit(c)" class="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-[12px] font-medium tracking-[0.01em] text-slate-700 transition hover:border-[#714B67]/30 hover:bg-[#faf7f9] hover:text-[#714B67]">
                      <i class="pi pi-pencil text-[11px]"></i>
                      <span>Editar</span>
                    </button>
                  </div>
                </article>
              } @empty {
                <div class="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center text-[13px] text-slate-500 md:col-span-2 xl:col-span-3">{{ loadingCias() ? 'Cargando empresas...' : 'No hay empresas registradas.' }}</div>
              }
            </div>
          } @else {
            <div class="space-y-3">
              @if (!isActiveCia(activeCiaId() || '')) {
                <p class="m-0 rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 py-4 text-[13px] text-slate-500">No hay empresa activa en sesiÃ³n. Para listar/crear sucursales se usa la empresa activa (backend).</p>
              }
              <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                @for (s of sucursales(); track s.id) {
                  <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-[#d8cdd6] hover:shadow-[0_10px_24px_-16px_rgba(15,23,42,0.25)]">
                    <div class="flex items-start justify-between gap-3">
                      <div class="min-w-0">
                        <p class="m-0 truncate text-[14px] font-semibold text-slate-900">{{ s.nombre }}</p>
                        <p class="m-0 mt-1 text-[12px] text-slate-500">CÃ³digo: <span class="font-medium text-slate-700">{{ s.codigo || '-' }}</span> Â· Local: <span class="font-medium text-slate-700">{{ s.cod_local || '-' }}</span></p>
                      </div>
                      <span class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold" [class]="s.activa ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'">{{ s.activa ? 'Activa' : 'Inactiva' }}</span>
                    </div>
                    <p class="m-0 mt-3 text-[12px] text-slate-500">DirecciÃ³n</p>
                    <p class="m-0 mt-0.5 text-[13px] text-slate-700">{{ s.direccion || 'Sin direcciÃ³n' }}</p>
                    <p class="m-0 mt-2 text-[12px] text-slate-500">Ubigeo: <span class="font-medium text-slate-700">{{ s.ubigeo || '-' }}</span></p>
                    <div class="mt-3 flex justify-end">
                      <button type="button" (click)="editSucursal(s)" class="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 hover:border-[#714B67]/30 hover:text-[#714B67]">
                        <i class="pi pi-pencil text-[11px]"></i> Editar
                      </button>
                    </div>
                  </article>
                } @empty {
                  <div class="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center text-[13px] text-slate-500 md:col-span-2 xl:col-span-3">{{ loadingSucursales() ? 'Cargando sucursales...' : 'No hay sucursales.' }}</div>
                }
              </div>
            </div>
          }
        </div>
      </section>

      @if (showCiaModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4" (click)="closeCiaModal()">
          <div class="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl" (click)="$event.stopPropagation()">
            <div class="flex shrink-0 items-start justify-between gap-3 rounded-t-xl border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h3 class="m-0 text-base font-semibold text-slate-900">{{ modalCiaId() ? 'Editar empresa' : 'Nueva empresa' }}</h3>
                <p class="mt-1 m-0 text-[12px] text-slate-500">Completa los datos de la empresa.</p>
              </div>
              <button type="button" (click)="closeCiaModal()" class="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-[16px] font-bold text-slate-700 hover:bg-slate-100" aria-label="Cerrar" title="Cerrar">âœ•</button>
            </div>
            <div class="min-h-0 flex-1 space-y-4 p-5" [class.overflow-y-auto]="!depOpen() && !provOpen() && !distOpen()" [class.overflow-visible]="depOpen() || provOpen() || distOpen()">
              @if (modalError()) { <div class="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ modalError() }}</div> }
              @if (modalMsg()) { <div class="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] text-emerald-700">{{ modalMsg() }}</div> }

              <section class="rounded-lg border border-slate-200 bg-white">
                <div class="flex items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                  <span class="grid h-7 w-7 place-items-center rounded-md bg-[#F6F1F5] text-[#714B67]"><i class="pi pi-building text-[12px]"></i></span>
                  <div>
                    <p class="m-0 text-[13px] font-semibold text-slate-800">Datos generales</p>
                    <p class="m-0 text-[11px] text-slate-500">InformaciÃ³n principal de la empresa.</p>
                  </div>
                </div>
                <div class="grid gap-3 p-4 sm:grid-cols-2">
                  <label class="block text-[12px] font-medium text-slate-600">RUC
                    <div class="mt-1 flex gap-2">
                      <input [(ngModel)]="ciaForm.ruc" [readonly]="!!modalCiaId()" (ngModelChange)="onRucInput($event)" class="h-9 w-full rounded border px-3 text-[13px] outline-none focus:border-[#714B67]" [class]="modalCiaId() ? 'border-slate-200 bg-slate-50 text-slate-600' : 'border-slate-300 bg-white'" maxlength="11" placeholder="11 dÃ­gitos" />
                      @if (!modalCiaId()) {
                        <button type="button" (click)="consultarRuc()" [disabled]="consultandoRuc() || ciaForm.ruc.trim().length !== 11" class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded border border-slate-300 bg-white px-3 text-[12px] font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60">
                          {{ consultandoRuc() ? 'Buscando...' : 'Buscar RUC' }}
                        </button>
                      }
                    </div>
                    @if (rucError()) { <p class="m-0 mt-1 text-[11px] text-red-600">{{ rucError() }}</p> }
                    @if (rucMsg()) { <p class="m-0 mt-1 text-[11px] text-emerald-700">{{ rucMsg() }}</p> }
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">RazÃ³n social
                    <input [(ngModel)]="ciaForm.razon_social" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">Nombre comercial
                    <input [(ngModel)]="ciaForm.nombre_comercial" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">Logo (URL)
                    <input [(ngModel)]="ciaForm.logo_url" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="/uploads/logos/..." />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600 sm:col-span-2">DirecciÃ³n fiscal
                    <input [(ngModel)]="ciaForm.direccion" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                  </label>
                  <label class="flex items-center gap-2 text-[13px] text-slate-700 sm:col-span-2">
                    <input type="checkbox" [(ngModel)]="ciaForm.emite_igv" class="h-4 w-4 rounded border-slate-300 accent-[#714B67]" /> Emite IGV
                  </label>
                </div>
              </section>

              <section class="rounded-lg border border-slate-200 bg-white">
                <div class="flex items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                  <span class="grid h-7 w-7 place-items-center rounded-md bg-[#F6F1F5] text-[#714B67]"><i class="pi pi-shield text-[12px]"></i></span>
                  <div>
                    <p class="m-0 text-[13px] font-semibold text-slate-800">ConfiguraciÃ³n SUNAT</p>
                    <p class="m-0 text-[11px] text-slate-500">Credenciales y parÃ¡metros de facturaciÃ³n.</p>
                  </div>
                </div>
                <div class="grid gap-3 p-4 sm:grid-cols-2">
                  <label class="block text-[12px] font-medium text-slate-600">Usuario SOL
                    <input [(ngModel)]="ciaForm.usuario_sol" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">Clave SOL
                    <input [(ngModel)]="ciaForm.clave_sol_encriptada" type="password" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Solo si deseas cambiarla" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">SUNAT Client ID
                    <input [(ngModel)]="ciaForm.sunat_client_id" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">SUNAT Client Secret
                    <input [(ngModel)]="ciaForm.sunat_client_secret_enc" type="password" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Solo si deseas cambiarlo" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">Cuenta detracciÃ³n
                    <input [(ngModel)]="ciaForm.cuenta_detraccion" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">LÃ­mite retenciÃ³n
                    <input [(ngModel)]="ciaForm.limite_retencion" type="number" step="0.01" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                  </label>
                </div>
              </section>
            </div>
            <div class="flex shrink-0 items-center justify-end gap-2 rounded-b-xl border-t border-slate-200 bg-white px-5 py-4">
              <button type="button" (click)="closeCiaModal()" class="h-9 rounded border border-slate-300 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Cancelar</button>
              <button type="button" (click)="saveEmpresa()" [disabled]="savingCia()" class="inline-flex h-9 items-center gap-2 rounded bg-[#714B67] px-4 text-[13px] font-medium text-white hover:bg-[#5f3f56] disabled:opacity-60">{{ savingCia() ? 'Guardando...' : (modalCiaId() ? 'Guardar empresa' : 'Crear empresa') }}</button>
            </div>
          </div>
        </div>
      }

      @if (showSucursalModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4" (click)="closeSucursalModal()">
          <div class="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl" (click)="$event.stopPropagation()">
            <div class="flex shrink-0 items-start justify-between gap-3 rounded-t-xl border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h3 class="m-0 text-base font-semibold text-slate-900">{{ editingSucursalId() ? 'Editar sucursal' : 'Nueva sucursal' }}</h3>
                <p class="mt-1 m-0 text-[12px] text-slate-500">Completa los datos de la sucursal.</p>
              </div>
              <button type="button" (click)="closeSucursalModal()" class="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-[16px] font-bold text-slate-700 hover:bg-slate-100" aria-label="Cerrar" title="Cerrar">âœ•</button>
            </div>
            <div class="min-h-0 flex-1 space-y-4 p-5" [class.overflow-y-auto]="!depOpen() && !provOpen() && !distOpen()" [class.overflow-visible]="depOpen() || provOpen() || distOpen()">
              @if (modalError()) { <div class="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ modalError() }}</div> }
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block text-[12px] font-medium text-slate-600 sm:col-span-2">Nombre
                  <input [(ngModel)]="sucursalForm.nombre" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">CÃ³digo
                  <input [(ngModel)]="sucursalForm.codigo" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">CÃ³digo local
                  <input [(ngModel)]="sucursalForm.cod_local" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" maxlength="4" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Nro. serie
                  <input [(ngModel)]="sucursalForm.nro_serie" type="number" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="flex items-center gap-2 pt-6 text-[13px] text-slate-700">
                  <input type="checkbox" [(ngModel)]="sucursalForm.activa" class="h-4 w-4 rounded border-slate-300 accent-[#714B67]" /> Sucursal activa
                </label>
                <label class="block text-[12px] font-medium text-slate-600 sm:col-span-2">DirecciÃ³n
                  <input [(ngModel)]="sucursalForm.direccion" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <div class="relative block text-[12px] font-medium text-slate-600">
                  <span>Departamento</span>
                  <button type="button" (click)="toggleDepDD()" class="mt-1 flex h-9 w-full items-center justify-between rounded border border-slate-300 bg-white px-3 text-[13px] font-normal text-slate-700">
                    <span class="truncate">{{ depNombre() || 'Seleccionar...' }}</span>
                    <i class="pi" [class.pi-chevron-up]="depOpen()" [class.pi-chevron-down]="!depOpen()" style="font-size:10px;color:#94a3b8"></i>
                  </button>
                  @if (depOpen()) {
                    <div class="absolute left-0 right-0 top-full z-50 mt-1 rounded border border-slate-200 bg-white shadow-lg">
                      <div class="border-b border-slate-100 p-1.5"><input [ngModel]="depQuery()" (ngModelChange)="depQuery.set($event)" placeholder="Buscar departamento..." class="h-8 w-full rounded border border-slate-200 px-2 text-[12px] outline-none focus:border-[#714B67]" /></div>
                      <div class="max-h-36 overflow-y-auto py-1">
                        <button type="button" (mousedown)="selectDepartamento('')" class="block w-full px-3 py-1.5 text-left text-[12px] text-slate-500 hover:bg-slate-50">Seleccionar...</button>
                        @for (d of departamentosFiltrados(); track d.codigo) {
                          <button type="button" (mousedown)="selectDepartamento(d.codigo)" class="block w-full px-3 py-1.5 text-left text-[12px] hover:bg-[#F6F1F5]" [class.bg-[#F6F1F5]]="dep===d.codigo" [class.text-[#714B67]]="dep===d.codigo" [class.font-medium]="dep===d.codigo">{{ d.nombre }}</button>
                        }
                        @if (departamentosFiltrados().length === 0) { <div class="px-3 py-2 text-[12px] text-slate-400">Sin resultados</div> }
                      </div>
                    </div>
                  }
                </div>
                <div class="relative block text-[12px] font-medium text-slate-600">
                  <span>Provincia</span>
                  <button type="button" (click)="toggleProvDD()" [disabled]="!dep" class="mt-1 flex h-9 w-full items-center justify-between rounded border border-slate-300 bg-white px-3 text-[13px] font-normal text-slate-700 disabled:bg-slate-50 disabled:text-slate-400">
                    <span class="truncate">{{ provNombre() || (dep ? 'Seleccionar...' : 'Elige departamento') }}</span>
                    <i class="pi" [class.pi-chevron-up]="provOpen()" [class.pi-chevron-down]="!provOpen()" style="font-size:10px;color:#94a3b8"></i>
                  </button>
                  @if (provOpen()) {
                    <div class="absolute left-0 right-0 top-full z-50 mt-1 rounded border border-slate-200 bg-white shadow-lg">
                      <div class="border-b border-slate-100 p-1.5"><input [ngModel]="provQuery()" (ngModelChange)="provQuery.set($event)" placeholder="Buscar provincia..." class="h-8 w-full rounded border border-slate-200 px-2 text-[12px] outline-none focus:border-[#714B67]" /></div>
                      <div class="max-h-36 overflow-y-auto py-1">
                        <button type="button" (mousedown)="selectProvincia('')" class="block w-full px-3 py-1.5 text-left text-[12px] text-slate-500 hover:bg-slate-50">Seleccionar...</button>
                        @for (p of provinciasFiltradas(); track p.codigo) {
                          <button type="button" (mousedown)="selectProvincia(p.codigo)" class="block w-full px-3 py-1.5 text-left text-[12px] hover:bg-[#F6F1F5]" [class.bg-[#F6F1F5]]="prov===p.codigo" [class.text-[#714B67]]="prov===p.codigo" [class.font-medium]="prov===p.codigo">{{ p.nombre }}</button>
                        }
                        @if (provinciasFiltradas().length === 0) { <div class="px-3 py-2 text-[12px] text-slate-400">Sin resultados</div> }
                      </div>
                    </div>
                  }
                </div>
                <div class="relative block text-[12px] font-medium text-slate-600">
                  <span>Distrito</span>
                  <button type="button" (click)="toggleDistDD()" [disabled]="!prov" class="mt-1 flex h-9 w-full items-center justify-between rounded border border-slate-300 bg-white px-3 text-[13px] font-normal text-slate-700 disabled:bg-slate-50 disabled:text-slate-400">
                    <span class="truncate">{{ distNombre() || (prov ? 'Seleccionar...' : 'Elige provincia') }}</span>
                    <i class="pi" [class.pi-chevron-up]="distOpen()" [class.pi-chevron-down]="!distOpen()" style="font-size:10px;color:#94a3b8"></i>
                  </button>
                  @if (distOpen()) {
                    <div class="absolute left-0 right-0 top-full z-50 mt-1 rounded border border-slate-200 bg-white shadow-lg">
                      <div class="border-b border-slate-100 p-1.5"><input [ngModel]="distQuery()" (ngModelChange)="distQuery.set($event)" placeholder="Buscar distrito..." class="h-8 w-full rounded border border-slate-200 px-2 text-[12px] outline-none focus:border-[#714B67]" /></div>
                      <div class="max-h-36 overflow-y-auto py-1">
                        <button type="button" (mousedown)="selectDistrito('')" class="block w-full px-3 py-1.5 text-left text-[12px] text-slate-500 hover:bg-slate-50">Seleccionar...</button>
                        @for (d of distritosFiltrados(); track d.codigo) {
                          <button type="button" (mousedown)="selectDistrito(d.codigo)" class="block w-full px-3 py-1.5 text-left text-[12px] hover:bg-[#F6F1F5]" [class.bg-[#F6F1F5]]="dist===d.codigo" [class.text-[#714B67]]="dist===d.codigo" [class.font-medium]="dist===d.codigo">{{ d.nombre }}</button>
                        }
                        @if (distritosFiltrados().length === 0) { <div class="px-3 py-2 text-[12px] text-slate-400">Sin resultados</div> }
                      </div>
                    </div>
                  }
                </div>
                <label class="block text-[12px] font-medium text-slate-600">Ubigeo
                  <input [ngModel]="sucursalForm.ubigeo" readonly class="mt-1 h-9 w-full rounded border border-slate-200 bg-slate-50 px-3 text-[13px] text-slate-700 outline-none" />
                </label>
              </div>
            </div>
            <div class="flex shrink-0 items-center justify-end gap-2 rounded-b-xl border-t border-slate-200 bg-white px-5 py-4">
              <button type="button" (click)="closeSucursalModal()" class="h-9 rounded border border-slate-300 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Cancelar</button>
              <button type="button" (click)="saveSucursal()" [disabled]="savingSucursal()" class="inline-flex h-9 items-center gap-2 rounded bg-[#714B67] px-4 text-[13px] font-medium text-white hover:bg-[#5f3f56] disabled:opacity-60">{{ savingSucursal() ? 'Guardando...' : (editingSucursalId() ? 'Guardar sucursal' : 'Crear sucursal') }}</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class EmpresaPage {
  private readonly auth = inject(AuthService);
  private readonly ciaApi = inject(CiaApi);
  private readonly sucursalApi = inject(SucursalApi);
  private readonly ubigeoApi = inject(UbigeoApi);
  private readonly consultaApi = inject(ConsultaApi);

  readonly activeCiaId = computed(() => this.auth.user()?.tenantId ?? null);
  readonly cias = signal<Cia[]>([]);
  readonly loadingCias = signal(false);
  readonly pageError = signal('');
  readonly pageMsg = signal('');

  readonly sucursales = signal<Sucursal[]>([]);
  readonly loadingSucursales = signal(false);

  readonly activeTab = signal<'empresas' | 'sucursales'>('empresas');

  readonly showCiaModal = signal(false);
  readonly showSucursalModal = signal(false);
  readonly modalError = signal('');
  readonly modalMsg = signal('');
  readonly savingCia = signal(false);
  readonly savingSucursal = signal(false);
  readonly uploadingLogo = signal(false);
  readonly editingSucursalId = signal<string | null>(null);
  readonly modalCiaId = signal<string>('');
  readonly consultandoRuc = signal(false);
  readonly rucError = signal('');
  readonly rucMsg = signal('');

  ciaForm: CiaForm = { ruc: '', razon_social: '', nombre_comercial: '', direccion: '', emite_igv: true, usuario_sol: '', clave_sol_encriptada: '', sunat_client_id: '', sunat_client_secret_enc: '', cuenta_detraccion: '', limite_retencion: 700, logo_url: '' };
  sucursalForm: SucursalPayload & { nro_serie?: number | null } = { nombre: '', codigo: '', direccion: '', ubigeo: '', cod_local: '0000', nro_serie: null, activa: true };

  dep = ''; prov = ''; dist = '';
  readonly departamentos = signal<Departamento[]>([]);
  readonly provincias = signal<Provincia[]>([]);
  readonly distritos = signal<Distrito[]>([]);
  readonly depOpen = signal(false); readonly provOpen = signal(false); readonly distOpen = signal(false);
  readonly depQuery = signal(''); readonly provQuery = signal(''); readonly distQuery = signal('');
  depNombre() { return this.departamentos().find((x) => x.codigo === this.dep)?.nombre ?? ''; }
  provNombre() { return this.provincias().find((x) => x.codigo === this.prov)?.nombre ?? ''; }
  distNombre() { return this.distritos().find((x) => x.codigo === this.dist)?.nombre ?? ''; }
  readonly departamentosFiltrados = computed(() => { const q=this.depQuery().trim().toLowerCase(); const rows=this.departamentos(); return q?rows.filter(r=>r.nombre.toLowerCase().includes(q)):rows; });
  readonly provinciasFiltradas = computed(() => { const q=this.provQuery().trim().toLowerCase(); const rows=this.provincias(); return q?rows.filter(r=>r.nombre.toLowerCase().includes(q)):rows; });
  readonly distritosFiltrados = computed(() => { const q=this.distQuery().trim().toLowerCase(); const rows=this.distritos(); return q?rows.filter(r=>r.nombre.toLowerCase().includes(q)):rows; });

  constructor() {
    this.ubigeoApi.departamentos().subscribe({ next: (rows) => this.departamentos.set(rows ?? []), error: () => this.departamentos.set([]) });
    this.loadCias();
    this.loadSucursales();
  }

  isActiveCia(id: string) { return !!id && this.activeCiaId() === id; }
  logoSrc(url?: string | null): string {
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    const base = environment.apiUrl.replace(/\/api\/?$/, '');
    return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  loadCias(): void {
    this.loadingCias.set(true); this.pageError.set('');
    this.ciaApi.list().subscribe({
      next: (rows) => {
        this.cias.set(rows ?? []);
        this.loadingCias.set(false);
      },
      error: (err) => { this.loadingCias.set(false); this.pageError.set(err?.error?.message || err?.error?.error || 'No se pudieron cargar las empresas.'); },
    });
  }

  loadSucursales(): void {
    this.loadingSucursales.set(true);
    this.sucursalApi.list().subscribe({
      next: (rows) => { this.sucursales.set(rows ?? []); this.loadingSucursales.set(false); },
      error: () => { this.sucursales.set([]); this.loadingSucursales.set(false); },
    });
  }

  private syncUbigeoParts(u?: string | null): void { const v=(u||'').replace(/\D/g,''); this.dep=v.slice(0,2); this.prov=v.slice(2,4); this.dist=v.slice(4,6); this.sucursalForm.ubigeo=(this.dep&&this.prov&&this.dist)?`${this.dep}${this.prov}${this.dist}`:v; }
  private loadUbigeoFromValue(u?: string | null): void {
    this.syncUbigeoParts(u); this.provincias.set([]); this.distritos.set([]);
    if (this.dep) this.ubigeoApi.provincias(this.dep).subscribe({ next:(provs)=>{ this.provincias.set(provs??[]); if(this.dep&&this.prov) this.ubigeoApi.distritos(this.dep,this.prov).subscribe({ next:(d)=>this.distritos.set(d??[]), error:()=>this.distritos.set([]) }); }, error:()=>this.provincias.set([]) });
  }
  toggleDepDD(): void { const v=!this.depOpen(); this.depOpen.set(v); this.provOpen.set(false); this.distOpen.set(false); if(v) this.depQuery.set(''); }
  toggleProvDD(): void { if(!this.dep) return; const v=!this.provOpen(); this.provOpen.set(v); this.depOpen.set(false); this.distOpen.set(false); if(v) this.provQuery.set(''); }
  toggleDistDD(): void { if(!this.prov) return; const v=!this.distOpen(); this.distOpen.set(v); this.depOpen.set(false); this.provOpen.set(false); if(v) this.distQuery.set(''); }
  selectDepartamento(codigo: string): void { this.onDepartamentoChange(codigo); this.depOpen.set(false); this.depQuery.set(''); }
  selectProvincia(codigo: string): void { this.onProvinciaChange(codigo); this.provOpen.set(false); this.provQuery.set(''); }
  selectDistrito(codigo: string): void { this.onDistritoChange(codigo); this.distOpen.set(false); this.distQuery.set(''); }
  onDepartamentoChange(codigo: string): void { this.dep=codigo||''; this.prov=''; this.dist=''; this.provincias.set([]); this.distritos.set([]); this.sucursalForm.ubigeo=''; this.sucursalForm = { ...this.sucursalForm }; if(this.dep) this.ubigeoApi.provincias(this.dep).subscribe({ next:(r)=>this.provincias.set(r??[]), error:()=>this.provincias.set([]) }); }
  onProvinciaChange(codigo: string): void { this.prov=codigo||''; this.dist=''; this.distritos.set([]); this.sucursalForm.ubigeo=''; this.sucursalForm = { ...this.sucursalForm }; if(this.dep&&this.prov) this.ubigeoApi.distritos(this.dep,this.prov).subscribe({ next:(r)=>this.distritos.set(r??[]), error:()=>this.distritos.set([]) }); }
  onDistritoChange(codigo: string): void { this.dist=codigo||''; this.sucursalForm.ubigeo=(this.dep&&this.prov&&this.dist)?`${this.dep}${this.prov}${this.dist}`:''; this.sucursalForm = { ...this.sucursalForm }; }

  onRucInput(value: string): void {
    this.ciaForm.ruc = (value || '').replace(/\D/g, '').slice(0, 11);
    this.rucError.set(''); this.rucMsg.set('');
  }

  consultarRuc(): void {
    const ruc = (this.ciaForm.ruc || '').trim();
    if (!/^\d{11}$/.test(ruc)) { this.rucError.set('Ingresa un RUC de 11 digitos.'); this.rucMsg.set(''); return; }
    this.consultandoRuc.set(true); this.rucError.set(''); this.rucMsg.set('');
    this.consultaApi.consultarRuc(ruc).subscribe({
      next: (res) => {
        this.ciaForm.ruc = res.ruc || ruc;
        this.ciaForm.razon_social = res.razon_social || this.ciaForm.razon_social;
        this.ciaForm.direccion = res.direccion || this.ciaForm.direccion;
        this.consultandoRuc.set(false);
        this.rucMsg.set(res.es_baja ? `Encontrado (estado: ${res.estado || 'BAJA'})` : `Encontrado: ${res.condicion || res.estado || 'ACTIVO'}`);
      },
      error: (err) => {
        this.consultandoRuc.set(false);
        const msg = (typeof err?.error?.message === 'string' ? err.error.message : '') || (typeof err?.error?.error === 'string' ? err.error.error : '');
        const safe = msg && !msg.toLowerCase().includes('json.parse') && !msg.toLowerCase().includes('unexpected token') ? msg : '';
        const parseErr = err?.status === 200;
        this.rucError.set(safe || (err?.status === 401 ? 'El servicio de consulta RUC requiere sesion iniciada.' : err?.status === 404 ? 'Servicio de consulta RUC no disponible en el backend.' : err?.status === 0 ? 'No se pudo conectar con el servidor (reinicia ng serve).' : parseErr ? 'La API no respondio JSON (reinicia ng serve para aplicar el proxy / verifica backend).' : 'No se pudo consultar el RUC.' + (err?.status ? ' (HTTP ' + err.status + ')' : '')));
      },
    });
  }

  openCreateEmpresa(): void {
    this.modalCiaId.set('');
    this.modalError.set(''); this.modalMsg.set('');
    this.ciaForm = { ruc: '', razon_social: '', nombre_comercial: '', direccion: '', emite_igv: true, usuario_sol: '', clave_sol_encriptada: '', sunat_client_id: '', sunat_client_secret_enc: '', cuenta_detraccion: '', limite_retencion: 700, logo_url: '' };
    this.showCiaModal.set(true);
  }

  openEdit(c: Cia): void {
    this.modalCiaId.set(c.id);
    this.modalError.set(''); this.modalMsg.set('');
    this.showCiaModal.set(true);
    this.ciaApi.getOne(c.id).subscribe({
      next: (row) => {
        this.ciaForm = { ruc: row.ruc ?? '', razon_social: row.razon_social ?? '', nombre_comercial: row.nombre_comercial ?? '', direccion: row.direccion ?? '', emite_igv: row.emite_igv ?? true, usuario_sol: row.usuario_sol ?? '', clave_sol_encriptada: '', sunat_client_id: row.sunat_client_id ?? '', sunat_client_secret_enc: '', cuenta_detraccion: row.cuenta_detraccion ?? '', limite_retencion: Number(row.limite_retencion ?? 700), logo_url: row.logo_url ?? '' };
      },
      error: (err) => { this.modalError.set(err?.error?.message || err?.error?.error || 'No se pudo cargar la empresa.'); },
    });
  }

  closeCiaModal(): void { if (!this.savingCia()) { this.showCiaModal.set(false); this.modalError.set(''); this.modalMsg.set(''); this.rucError.set(''); this.rucMsg.set(''); } }
  closeSucursalModal(): void { if (!this.savingSucursal()) { this.showSucursalModal.set(false); this.depOpen.set(false); this.provOpen.set(false); this.distOpen.set(false); this.modalError.set(''); } }
  openCreateSucursal(): void {
    if (!this.activeCiaId()) { this.pageError.set('No hay empresa activa en sesiÃ³n.'); return; }
    this.editingSucursalId.set(null);
    this.sucursalForm = { nombre: '', codigo: '', direccion: '', ubigeo: '', cod_local: '0000', nro_serie: null, activa: true };
    this.dep=''; this.prov=''; this.dist=''; this.provincias.set([]); this.distritos.set([]); this.depOpen.set(false); this.provOpen.set(false); this.distOpen.set(false);
    this.modalError.set(''); this.modalMsg.set('');
    this.showSucursalModal.set(true);
  }

  newSucursal(): void { this.openCreateSucursal(); }

  cancelSucursalEdit(): void { this.closeSucursalModal(); }

  editSucursal(s: Sucursal): void {
    this.editingSucursalId.set(s.id);
    this.sucursalForm = { nombre: s.nombre ?? '', codigo: s.codigo ?? '', direccion: s.direccion ?? '', ubigeo: s.ubigeo ?? '', cod_local: s.cod_local ?? '0000', nro_serie: (s as any).nro_serie ?? null, activa: !!s.activa };
    this.loadUbigeoFromValue(s.ubigeo);
    this.modalError.set(''); this.modalMsg.set('');
    this.showSucursalModal.set(true);
  }

  saveEmpresa(): void {
    const id = this.modalCiaId(); const c = this.ciaForm;
    if (!c.razon_social.trim() || !c.direccion.trim()) { this.modalError.set('RazÃ³n social y direcciÃ³n son obligatorios.'); return; }
    if (!id && !c.ruc.trim()) { this.modalError.set('El RUC es obligatorio.'); return; }
    this.savingCia.set(true); this.modalError.set(''); this.modalMsg.set('');
    if (!id) {
      this.ciaApi.create({ ruc: c.ruc.trim(), razon_social: c.razon_social.trim(), nombre_comercial: c.nombre_comercial?.trim() || undefined, direccion: c.direccion.trim(), emite_igv: !!c.emite_igv, usuario_sol: c.usuario_sol?.trim() || undefined, clave_sol_encriptada: c.clave_sol_encriptada?.trim() || undefined, sunat_client_id: c.sunat_client_id?.trim() || undefined, sunat_client_secret_enc: c.sunat_client_secret_enc?.trim() || undefined, cuenta_detraccion: c.cuenta_detraccion?.trim() || undefined, limite_retencion: Number(c.limite_retencion ?? 700), logo_url: c.logo_url?.trim() || undefined } as any).subscribe({
        next: (res: any) => { this.savingCia.set(false); this.modalMsg.set('Empresa creada.'); this.pageMsg.set('Empresa creada.'); this.showCiaModal.set(false); this.loadCias(); if (res?.user) this.auth.handleAuthSuccess(res); },
        error: (err) => { this.savingCia.set(false); this.modalError.set(err?.error?.message || err?.error?.error || 'No se pudo crear la empresa.'); },
      });
      return;
    }
    const payload: UpdateCiaPayload = { razon_social: c.razon_social.trim(), nombre_comercial: c.nombre_comercial?.trim() || undefined, direccion: c.direccion.trim(), emite_igv: !!c.emite_igv, usuario_sol: c.usuario_sol?.trim() || undefined, sunat_client_id: c.sunat_client_id?.trim() || undefined, cuenta_detraccion: c.cuenta_detraccion?.trim() || undefined, limite_retencion: Number(c.limite_retencion ?? 700), logo_url: c.logo_url?.trim() || undefined };
    if (c.clave_sol_encriptada?.trim()) payload.clave_sol_encriptada = c.clave_sol_encriptada.trim();
    if (c.sunat_client_secret_enc?.trim()) payload.sunat_client_secret_enc = c.sunat_client_secret_enc.trim();
    this.ciaApi.update(id, payload).subscribe({
      next: () => { this.savingCia.set(false); this.modalMsg.set('Empresa guardada.'); this.pageMsg.set('Empresa actualizada.'); this.loadCias(); },
      error: (err) => { this.savingCia.set(false); this.modalError.set(err?.error?.message || err?.error?.error || 'No se pudo guardar la empresa.'); },
    });
  }

  saveSucursal(): void {
    const s = this.sucursalForm as any;
    if (!s.nombre?.trim()) { this.modalError.set('El nombre de la sucursal es obligatorio.'); return; }
    const nroSerie = s.nro_serie === '' || s.nro_serie === null || s.nro_serie === undefined ? undefined : Number(s.nro_serie);
    const payload: SucursalPayload & { nro_serie?: number } = { nombre: s.nombre.trim(), codigo: s.codigo?.trim() || undefined, direccion: s.direccion?.trim() || undefined, ubigeo: s.ubigeo?.trim() || undefined, cod_local: s.cod_local?.trim() || undefined, nro_serie: Number.isFinite(nroSerie as number) ? (nroSerie as number) : undefined, activa: !!s.activa };
    const id = this.editingSucursalId();
    this.savingSucursal.set(true); this.modalError.set(''); this.modalMsg.set('');
    const req = id ? this.sucursalApi.update(id, payload) : this.sucursalApi.create(payload);
    req.subscribe({
      next: () => { this.savingSucursal.set(false); this.pageMsg.set(id ? 'Sucursal actualizada.' : 'Sucursal creada.'); this.showSucursalModal.set(false); this.editingSucursalId.set(null); this.loadSucursales(); },
      error: (err) => { this.savingSucursal.set(false); this.modalError.set(err?.error?.message || err?.error?.error || 'No se pudo guardar la sucursal.'); },
    });
  }
}
