import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RbacApi, type Permission, type Role } from '../../core/rbac/rbac.api';

@Component({
  selector: 'app-rbac-page',
  imports: [FormsModule],
  template: `
    <div class="space-y-4">
      <section class="rounded-lg border border-slate-300 bg-white shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5">
          <div>
            <h1 class="m-0 text-lg font-semibold text-slate-900">Roles y permisos</h1>
            <p class="mt-1 m-0 text-[13px] text-slate-500">Define roles y los permisos que tendrá cada uno.</p>
          </div>
          <button type="button" (click)="openCreate()" class="inline-flex h-9 items-center gap-2 rounded bg-[#714B67] px-4 text-[13px] font-medium text-white hover:bg-[#5f3f56]">
            <i class="pi pi-plus text-[12px]"></i> Nuevo rol
          </button>
        </div>

        <div class="p-4 sm:p-5 space-y-4">
          @if (error()) { <div class="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ error() }}</div> }
          @if (msg()) { <div class="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] text-emerald-700">{{ msg() }}</div> }

          <div class="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
            <div class="rounded-xl border border-slate-200 bg-white">
              <div class="border-b border-slate-100 px-4 py-3">
                <p class="m-0 text-[13px] font-semibold text-slate-800">Roles</p>
                <p class="m-0 mt-0.5 text-[12px] text-slate-500">{{ roles().length }} registrados</p>
              </div>
              <div class="max-h-[60vh] overflow-y-auto p-2">
                @for (r of roles(); track r.id) {
                  <button type="button" (click)="selectRole(r)" class="flex w-full items-start justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition" [class]="selectedRoleId()===String(r.id) ? 'bg-[#f7f3f6] ring-1 ring-[#714B67]/20' : 'hover:bg-slate-50'">
                    <div class="min-w-0">
                      <p class="m-0 truncate text-[13px] font-medium" [class]="selectedRoleId()===String(r.id) ? 'text-[#714B67]' : 'text-slate-800'">{{ r.name }}</p>
                      <p class="m-0 mt-0.5 truncate text-[12px] text-slate-500">{{ r.description || 'Sin descripción' }}</p>
                    </div>
                    <i class="pi pi-angle-right mt-1 text-[12px] text-slate-400"></i>
                  </button>
                } @empty {
                  <div class="px-3 py-8 text-center text-[13px] text-slate-500">{{ loading() ? 'Cargando roles...' : 'No hay roles.' }}</div>
                }
              </div>
            </div>

            <div class="rounded-xl border border-slate-200 bg-white">
              <div class="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
                <div>
                  <p class="m-0 text-[13px] font-semibold text-slate-800">{{ selectedRoleId() ? 'Editar rol' : 'Nuevo rol' }}</p>
                  <p class="m-0 mt-0.5 text-[12px] text-slate-500">Selecciona los permisos del rol.</p>
                </div>
                @if (selectedRoleId()) {
                  <button type="button" (click)="removeRole()" class="text-[12px] font-medium text-red-600 hover:underline">Eliminar</button>
                }
              </div>
              <div class="space-y-4 p-4">
                <div class="grid gap-3 sm:grid-cols-2">
                  <label class="block text-[12px] font-medium text-slate-600">Nombre del rol
                    <input [(ngModel)]="form.name" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Ej. Administrador" />
                  </label>
                  <label class="block text-[12px] font-medium text-slate-600">Descripción
                    <input [(ngModel)]="form.description" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" placeholder="Opcional" />
                  </label>
                </div>

                <div>
                  <div class="flex items-center justify-between gap-2">
                    <p class="m-0 text-[12px] font-medium text-slate-600">Permisos</p>
                    <p class="m-0 text-[12px] text-slate-500">{{ selectedPermissionIds().length }} seleccionados</p>
                  </div>
                  <div class="mt-2 grid max-h-[42vh] gap-2 overflow-y-auto rounded border border-slate-200 p-3 sm:grid-cols-2 xl:grid-cols-3">
                    @for (p of permissions(); track p.id) {
                      <label class="flex items-start gap-2 rounded px-2 py-1.5 text-[13px] text-slate-700 hover:bg-slate-50">
                        <input type="checkbox" [checked]="selectedPermissionIds().includes(+p.id)" (change)="togglePermission(+p.id)" class="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#714B67]" />
                        <span>
                          <span class="block font-medium text-slate-700">{{ p.name || p.code }}</span>
                          <span class="block text-[11px] text-slate-400">{{ p.code }}</span>
                        </span>
                      </label>
                    } @empty {
                      <p class="m-0 text-[13px] text-slate-500">No hay permisos disponibles.</p>
                    }
                  </div>
                </div>

                <div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
                  <button type="button" (click)="openCreate()" class="h-9 rounded border border-slate-300 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Nuevo</button>
                  <button type="button" (click)="save()" [disabled]="saving()" class="inline-flex h-9 items-center gap-2 rounded bg-[#714B67] px-4 text-[13px] font-medium text-white hover:bg-[#5f3f56] disabled:opacity-60">{{ saving() ? 'Guardando...' : 'Guardar rol' }}</button>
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
  form = { name: '', description: '' };

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true); this.error.set('');
    this.api.listRoles().subscribe({ next: (r) => { this.roles.set(r ?? []); this.loading.set(false); }, error: (err) => { this.roles.set([]); this.loading.set(false); this.error.set(err?.error?.message || err?.error?.error || 'No se pudieron cargar roles.'); } });
    this.api.listPermissions().subscribe({ next: (p) => this.permissions.set(p ?? []), error: () => this.permissions.set([]) });
  }

  openCreate(): void { this.selectedRoleId.set(''); this.form = { name: '', description: '' }; this.selectedPermissionIds.set([]); this.msg.set(''); this.error.set(''); }

  selectRole(r: Role): void {
    this.selectedRoleId.set(String(r.id));
    this.form = { name: r.name ?? '', description: r.description ?? '' };
    const ids = (r.permissions ?? []).map((p: any) => Number(p.id)).filter((n: number) => Number.isFinite(n));
    this.selectedPermissionIds.set(ids);
    this.msg.set(''); this.error.set('');
  }

  togglePermission(id: number): void { const s=this.selectedPermissionIds(); this.selectedPermissionIds.set(s.includes(id)?s.filter(x=>x!==id):[...s,id]); }

  save(): void {
    const name = this.form.name.trim();
    if (!name) { this.error.set('El nombre del rol es obligatorio.'); return; }
    const payload = { name, description: this.form.description.trim() || undefined, permissionIds: this.selectedPermissionIds() };
    const id = this.selectedRoleId();
    this.saving.set(true); this.error.set(''); this.msg.set('');
    const req = id ? this.api.updateRole(id, payload) : this.api.createRole(payload);
    req.subscribe({
      next: () => { this.saving.set(false); this.msg.set(id ? 'Rol actualizado.' : 'Rol creado.'); this.load(); if (!id) this.openCreate(); },
      error: (err) => { this.saving.set(false); this.error.set(err?.error?.message || err?.error?.error || 'No se pudo guardar el rol.'); },
    });
  }

  removeRole(): void {
    const id = this.selectedRoleId(); if (!id) return;
    this.saving.set(true); this.error.set(''); this.msg.set('');
    this.api.deleteRole(id).subscribe({
      next: () => { this.saving.set(false); this.msg.set('Rol eliminado.'); this.openCreate(); this.load(); },
      error: (err) => { this.saving.set(false); this.error.set(err?.error?.message || err?.error?.error || 'No se pudo eliminar el rol.'); },
    });
  }

  String = String;
}
