import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RbacApi, type Permission, type Role } from '../../core/rbac/rbac.api';

type PermGroup = { module: string; items: Permission[] };

@Component({
  selector: 'app-rbac-page',
  imports: [FormsModule],
  template: `
    <div class="space-y-4">
      <section class="rounded-lg border border-slate-300 bg-white shadow-sm">
        <div class="space-y-4 p-4 sm:p-5">
          @if (error()) { <div class="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ error() }}</div> }
          @if (msg()) { <div class="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] text-emerald-700">{{ msg() }}</div> }

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Roles</p>
                  <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ roles().length }}</p>
                  <p class="m-0 mt-1 text-xs text-slate-500">Configurados en el sistema</p>
                </div>
                <div class="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200">
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"/></svg>
                </div>
              </div>
            </div>
            <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Permisos</p>
                  <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ permissions().length }}</p>
                  <p class="m-0 mt-1 text-xs text-slate-500">Disponibles para asignar</p>
                </div>
                <div class="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z"/></svg>
                </div>
              </div>
            </div>
            <div class="rounded-2xl border border-[#714B67]/20 bg-[#fbf8fa] px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#714B67]/80">Seleccionados</p>
                  <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-[#714B67]">{{ selectedPermissionIds().length }}</p>
                  <p class="m-0 mt-1 text-xs text-slate-500">Permisos del rol actual</p>
                </div>
                <div class="grid h-10 w-10 place-items-center rounded-xl bg-[#f3ebf1] text-[#714B67] ring-1 ring-inset ring-[#714B67]/15">
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
                </div>
              </div>
            </div>
          </div>

          <div class="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
            <div class="flex min-h-[520px] flex-col rounded-xl border border-slate-200 bg-white">
              <div class="border-b border-slate-100 px-4 py-3">
                <div class="flex items-center justify-between gap-2">
                  <div>
                    <p class="m-0 text-[13px] font-semibold text-slate-800">Lista de roles</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">Selecciona uno para editarlo</p>
                  </div>
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{{ filteredRoles().length }}</span>
                </div>
                <label class="relative mt-3 block">
                  <i class="pi pi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-slate-400"></i>
                  <input [ngModel]="roleQuery()" (ngModelChange)="roleQuery.set($event)" class="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-[13px] text-slate-700 outline-none transition focus:border-[#714B67] focus:bg-white" placeholder="Buscar rol..." />
                </label>
              </div>
              <div class="flex-1 overflow-y-auto p-2">
                @for (r of filteredRoles(); track r.id) {
                  <button type="button" (click)="selectRole(r)" class="group flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition" [class]="selectedRoleId()===String(r.id) ? 'bg-[#f7f3f6] ring-1 ring-[#714B67]/20' : 'hover:bg-slate-50'">
                    <div class="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[12px] font-semibold" [class]="selectedRoleId()===String(r.id) ? 'bg-[#714B67] text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'">
                      {{ roleInitial(r) }}
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between gap-2">
                        <p class="m-0 truncate text-[13px] font-medium" [class]="selectedRoleId()===String(r.id) ? 'text-[#714B67]' : 'text-slate-800'">{{ r.name }}</p>
                        <span class="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium" [class]="selectedRoleId()===String(r.id) ? 'bg-white text-[#714B67]' : 'bg-slate-100 text-slate-500'">{{ rolePermCount(r) }}</span>
                      </div>
                      <p class="m-0 mt-0.5 truncate text-[12px] text-slate-500">{{ r.description || 'Sin descripción' }}</p>
                    </div>
                  </button>
                } @empty {
                  <div class="flex flex-col items-center justify-center px-4 py-12 text-center">
                    <div class="grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-400">
                      <i class="pi pi-shield text-[18px]"></i>
                    </div>
                    <p class="m-0 mt-3 text-[13px] font-medium text-slate-700">{{ loading() ? 'Cargando roles...' : 'No se encontraron roles' }}</p>
                    <p class="m-0 mt-1 text-[12px] text-slate-500">{{ loading() ? 'Espera un momento.' : 'Crea un rol nuevo o ajusta la búsqueda.' }}</p>
                  </div>
                }
              </div>
            </div>

            <div class="flex min-h-[520px] flex-col rounded-xl border border-slate-200 bg-white">
              <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
                <div class="flex items-start gap-3">
                  <div class="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg" [class]="selectedRoleId() ? 'bg-[#f7f3f6] text-[#714B67]' : 'bg-slate-100 text-slate-500'">
                    @if (selectedRoleId()) {
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125"/></svg>
                    } @else {
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
                    }
                  </div>
                  <div>
                    <p class="m-0 text-[14px] font-semibold text-slate-800">{{ selectedRoleId() ? 'Editar rol' : 'Nuevo rol' }}</p>
                    <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ selectedRoleId() ? 'Actualiza la información y permisos del rol.' : 'Completa los datos y selecciona permisos.' }}</p>
                  </div>
                </div>
                @if (selectedRoleId()) {
                  <button type="button" (click)="removeRole()" [disabled]="saving()" class="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60">
                    <i class="pi pi-trash text-[11px]"></i> Eliminar
                  </button>
                }
              </div>

              <div class="flex flex-1 flex-col gap-4 p-4">
                <div class="grid gap-3 sm:grid-cols-2">
                  <label class="block text-[12px] font-medium text-slate-600">
                    Nombre del rol <span class="text-red-500">*</span>
                    <input [(ngModel)]="form.name" class="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" placeholder="Ej. Administrador" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">
                    Descripción
                    <input [(ngModel)]="form.description" class="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-[13px] text-slate-800 outline-none transition focus:border-[#714B67] focus:ring-2 focus:ring-[#714B67]/10" placeholder="Opcional" />
                  </label>
                </div>

                <div class="flex min-h-0 flex-1 flex-col">
                  <div class="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p class="m-0 text-[13px] font-semibold text-slate-800">Permisos del rol</p>
                      <p class="m-0 mt-0.5 text-[12px] text-slate-500">Marca los permisos que tendrá este rol.</p>
                    </div>
                    <div class="flex items-center gap-2">
                      <button type="button" (click)="selectAllFiltered()" class="text-[12px] font-medium text-[#714B67] hover:underline">Seleccionar visibles</button>
                      <span class="text-slate-300">|</span>
                      <button type="button" (click)="clearAll()" class="text-[12px] font-medium text-slate-500 hover:text-slate-700 hover:underline">Limpiar</button>
                    </div>
                  </div>

                  <label class="relative mt-3 block">
                    <i class="pi pi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-slate-400"></i>
                    <input [ngModel]="permissionQuery()" (ngModelChange)="permissionQuery.set($event)" class="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-[13px] text-slate-700 outline-none transition focus:border-[#714B67] focus:bg-white" placeholder="Buscar permiso por nombre o código..." />
                  </label>

                  <div class="mt-3 max-h-[420px] min-h-0 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/40 p-3">
                    <div class="space-y-3">
                      @for (group of groupedPermissions(); track group.module) {
                        <div class="rounded-lg border border-slate-200 bg-white">
                          <div class="flex items-center justify-between gap-3 border-b border-slate-100 px-3 py-2.5">
                            <label class="flex cursor-pointer items-center gap-2">
                              <input type="checkbox" [checked]="isModuleAllSelected(group.items)" [indeterminate]="isModuleSomeSelected(group.items)" (change)="toggleModule(group.items)" class="h-4 w-4 rounded border-slate-300 accent-[#714B67]" />
                              <span class="text-[12px] font-semibold uppercase tracking-[0.04em] text-slate-700">{{ formatModule(group.module) }}</span>
                            </label>
                            <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">{{ selectedInGroup(group.items) }}/{{ group.items.length }}</span>
                          </div>
                          <div class="grid gap-1 p-2 sm:grid-cols-2 2xl:grid-cols-3">
                            @for (p of group.items; track p.id) {
                              <label class="flex cursor-pointer items-start gap-2.5 rounded-md px-2 py-2 transition hover:bg-slate-50" [class.bg-[#faf7f9]]="isSelected(p.id)">
                                <input type="checkbox" [checked]="isSelected(p.id)" (change)="togglePermission(+p.id)" class="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#714B67]" />
                                <span class="min-w-0">
                                  <span class="block text-[13px] font-medium leading-5 text-slate-700">{{ p.name || p.code }}</span>
                                  <span class="block truncate font-mono text-[11px] text-slate-400">{{ p.code }}</span>
                                </span>
                              </label>
                            }
                          </div>
                        </div>
                      } @empty {
                        <div class="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white px-4 py-10 text-center">
                          <p class="m-0 text-[13px] font-medium text-slate-700">No hay permisos para mostrar</p>
                          <p class="m-0 mt-1 text-[12px] text-slate-500">Prueba con otro término de búsqueda.</p>
                        </div>
                      }
                    </div>
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <p class="m-0 text-[12px] text-slate-500">
                    <span class="font-medium text-slate-700">{{ selectedPermissionIds().length }}</span> permiso(s) seleccionados
                  </p>
                  <div class="flex items-center gap-2">
                    <button type="button" (click)="openCreate()" class="h-9 rounded-lg border border-slate-300 px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50">Nuevo</button>
                    <button type="button" (click)="save()" [disabled]="saving() || !form.name.trim()" class="inline-flex h-9 items-center gap-2 rounded-lg bg-[#714B67] px-4 text-[13px] font-medium text-white transition hover:bg-[#5f3f56] disabled:cursor-not-allowed disabled:opacity-60">
                      <i class="pi" [class]="saving() ? 'pi-spinner pi-spin' : 'pi-save'"></i>
                      {{ saving() ? 'Guardando...' : (selectedRoleId() ? 'Guardar cambios' : 'Crear rol') }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class RbacPage {
  private readonly api = inject(RbacApi);

  readonly roles = signal<Role[]>([]);
  readonly permissions = signal<Permission[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly msg = signal('');
  readonly selectedRoleId = signal<string>('');
  readonly selectedPermissionIds = signal<number[]>([]);
  readonly roleQuery = signal('');
  readonly permissionQuery = signal('');
  form = { name: '', description: '' };

  readonly filteredRoles = computed(() => {
    const q = this.roleQuery().trim().toLowerCase();
    const items = this.roles();
    if (!q) return items;
    return items.filter((r) => `${r.name ?? ''} ${r.description ?? ''}`.toLowerCase().includes(q));
  });

  readonly groupedPermissions = computed<PermGroup[]>(() => {
    const q = this.permissionQuery().trim().toLowerCase();
    const list = this.permissions().filter((p) => {
      if (!q) return true;
      return `${p.name ?? ''} ${p.code ?? ''} ${p.module_code ?? ''}`.toLowerCase().includes(q);
    });
    const map = new Map<string, Permission[]>();
    for (const p of list) {
      const key = (p.module_code || 'general').trim() || 'general';
      const arr = map.get(key) ?? [];
      arr.push(p);
      map.set(key, arr);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([module, items]) => ({
        module,
        items: items.sort((a, b) => (a.name || a.code || '').localeCompare(b.name || b.code || '')),
      }));
  });

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.listRoles().subscribe({
      next: (r) => { this.roles.set(r ?? []); this.loading.set(false); this.syncSelectedRole(); },
      error: (err) => { this.roles.set([]); this.loading.set(false); this.error.set(err?.error?.message || err?.error?.error || 'No se pudieron cargar los roles.'); },
    });
    this.api.listPermissions().subscribe({ next: (p) => this.permissions.set(p ?? []), error: () => this.permissions.set([]) });
  }

  openCreate(): void {
    this.selectedRoleId.set('');
    this.form = { name: '', description: '' };
    this.selectedPermissionIds.set([]);
    this.msg.set('');
    this.error.set('');
  }

  selectRole(r: Role): void {
    this.selectedRoleId.set(String(r.id));
    this.form = { name: r.name ?? '', description: r.description ?? '' };
    const ids = (r.permissions ?? []).map((p: any) => Number(p.id)).filter((n: number) => Number.isFinite(n));
    this.selectedPermissionIds.set(ids);
    this.msg.set('');
    this.error.set('');
  }

  togglePermission(id: number): void {
    const s = this.selectedPermissionIds();
    this.selectedPermissionIds.set(s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);
  }

  isSelected(id: number | string): boolean {
    return this.selectedPermissionIds().includes(Number(id));
  }

  isModuleAllSelected(items: Permission[]): boolean {
    return items.length > 0 && items.every((p) => this.isSelected(p.id));
  }

  isModuleSomeSelected(items: Permission[]): boolean {
    const count = items.filter((p) => this.isSelected(p.id)).length;
    return count > 0 && count < items.length;
  }

  toggleModule(items: Permission[]): void {
    const allSelected = this.isModuleAllSelected(items);
    const ids = items.map((p) => Number(p.id));
    const current = new Set(this.selectedPermissionIds());
    if (allSelected) ids.forEach((id) => current.delete(id));
    else ids.forEach((id) => current.add(id));
    this.selectedPermissionIds.set([...current]);
  }

  selectedInGroup(items: Permission[]): number {
    return items.filter((p) => this.isSelected(p.id)).length;
  }

  selectAllFiltered(): void {
    const visible = this.groupedPermissions().flatMap((g) => g.items.map((p) => Number(p.id)));
    const current = new Set(this.selectedPermissionIds());
    visible.forEach((id) => current.add(id));
    this.selectedPermissionIds.set([...current]);
  }

  clearAll(): void {
    this.selectedPermissionIds.set([]);
  }

  save(): void {
    const name = this.form.name.trim();
    if (!name) { this.error.set('El nombre del rol es obligatorio.'); return; }
    const payload = { name, description: this.form.description.trim() || undefined, permissionIds: this.selectedPermissionIds() };
    const id = this.selectedRoleId();
    this.saving.set(true);
    this.error.set('');
    this.msg.set('');
    const req = id ? this.api.updateRole(id, payload) : this.api.createRole(payload);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.msg.set(id ? 'Rol actualizado correctamente.' : 'Rol creado correctamente.');
        this.load();
        if (!id) this.openCreate();
      },
      error: (err) => { this.saving.set(false); this.error.set(err?.error?.message || err?.error?.error || 'No se pudo guardar el rol.'); },
    });
  }

  removeRole(): void {
    const id = this.selectedRoleId();
    if (!id) return;
    if (!confirm('¿Eliminar este rol? Esta acción no se puede deshacer.')) return;
    this.saving.set(true);
    this.error.set('');
    this.msg.set('');
    this.api.deleteRole(id).subscribe({
      next: () => { this.saving.set(false); this.msg.set('Rol eliminado correctamente.'); this.openCreate(); this.load(); },
      error: (err) => { this.saving.set(false); this.error.set(err?.error?.message || err?.error?.error || 'No se pudo eliminar el rol.'); },
    });
  }

  rolePermCount(r: Role): number {
    return (r.permissions ?? []).length;
  }

  roleInitial(r: Role): string {
    return (r.name || 'R').trim().charAt(0).toUpperCase() || 'R';
  }

  formatModule(module: string): string {
    return (module || 'general').replace(/[_-]+/g, ' ').trim();
  }

  private syncSelectedRole(): void {
    const id = this.selectedRoleId();
    if (!id) return;
    const found = this.roles().find((r) => String(r.id) === id);
    if (found) {
      const ids = (found.permissions ?? []).map((p: any) => Number(p.id)).filter((n: number) => Number.isFinite(n));
      this.selectedPermissionIds.set(ids);
    }
  }

  String = String;
}
