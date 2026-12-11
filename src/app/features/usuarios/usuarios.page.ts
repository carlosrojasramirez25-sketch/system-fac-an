import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UserApi, type Usuario, type CreateUsuarioPayload } from '../../core/users/user.api';
import { SucursalApi, type Sucursal } from '../../core/auth/sucursal.api';
import { RbacApi, type Role } from '../../core/rbac/rbac.api';

@Component({
  selector: 'app-usuarios-page',
  imports: [FormsModule],
  template: `
    <div class="space-y-4">
      <section class="rounded-lg border border-slate-300 bg-white shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5">
          <div>
            <h1 class="m-0 text-lg font-semibold text-slate-900">Usuarios</h1>
            <p class="mt-1 m-0 text-[13px] text-slate-500">Gestiona los usuarios con acceso a la empresa.</p>
          </div>
          <button type="button" (click)="openCreate()" class="inline-flex h-9 items-center gap-2 rounded bg-[#714B67] px-4 text-[13px] font-medium text-white hover:bg-[#5f3f56]">
            <i class="pi pi-plus text-[12px]"></i> Nuevo usuario
          </button>
        </div>

        <div class="p-4 sm:p-5 space-y-4">
          @if (error()) { <div class="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ error() }}</div> }
          @if (msg()) { <div class="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] text-emerald-700">{{ msg() }}</div> }

          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div class="rounded-xl border border-slate-200 bg-white px-4 py-3">
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Total</p>
              <p class="m-0 mt-1 text-2xl font-semibold text-slate-900">{{ usuarios().length }}</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white px-4 py-3">
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Activos</p>
              <p class="m-0 mt-1 text-2xl font-semibold text-emerald-700">{{ activos() }}</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white px-4 py-3">
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Inactivos</p>
              <p class="m-0 mt-1 text-2xl font-semibold text-slate-700">{{ usuarios().length - activos() }}</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white px-4 py-3">
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Roles</p>
              <p class="m-0 mt-1 text-2xl font-semibold text-slate-900">{{ roles().length }}</p>
            </div>
          </div>

          <div class="overflow-auto rounded-xl border border-slate-200">
            <table class="w-full min-w-[760px] border-collapse text-[13px]">
              <thead class="bg-slate-50 text-slate-600">
                <tr>
                  <th class="px-4 py-3 text-left font-semibold">Usuario</th>
                  <th class="px-4 py-3 text-left font-semibold">Correo</th>
                  <th class="px-4 py-3 text-left font-semibold">Teléfono</th>
                  <th class="px-4 py-3 text-left font-semibold">Estado</th>
                  <th class="px-4 py-3 text-right font-semibold">Acción</th>
                </tr>
              </thead>
              <tbody>
                @for (u of usuarios(); track u.id) {
                  <tr class="border-t border-slate-100 hover:bg-slate-50/60">
                    <td class="px-4 py-3">
                      <div class="flex items-center gap-3">
                        <div class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f7f3f6] text-[12px] font-semibold text-[#714B67]">{{ initials(u) }}</div>
                        <div class="min-w-0">
                          <p class="m-0 truncate font-medium text-slate-800">{{ fullName(u) }}</p>
                          <p class="m-0 mt-0.5 text-[12px] text-slate-500">ID {{ u.id }}</p>
                        </div>
                      </div>
                    </td>
                    <td class="px-4 py-3 text-slate-600">{{ u.email }}</td>
                    <td class="px-4 py-3 text-slate-600">{{ u.telefono || '-' }}</td>
                    <td class="px-4 py-3">
                      <span class="inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold" [class]="u.activo ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'">{{ u.activo ? 'Activo' : 'Inactivo' }}</span>
                    </td>
                    <td class="px-4 py-3 text-right">
                      <button type="button" (click)="openEdit(u)" class="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50">
                        <i class="pi pi-pencil text-[11px]"></i> Editar
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="5" class="px-4 py-10 text-center text-slate-500">{{ loading() ? 'Cargando usuarios...' : 'No hay usuarios registrados.' }}</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </section>

      @if (showModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4" (click)="closeModal()">
          <div class="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl" (click)="$event.stopPropagation()">
            <div class="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <h3 class="m-0 text-base font-semibold text-slate-900">{{ editingId() ? 'Editar usuario' : 'Nuevo usuario' }}</h3>
                <p class="mt-1 m-0 text-[12px] text-slate-500">Datos de acceso y asignación.</p>
              </div>
              <button type="button" (click)="closeModal()" class="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-[16px] font-bold text-slate-700 hover:bg-slate-100">✕</button>
            </div>
            <div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
              @if (modalError()) { <div class="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ modalError() }}</div> }
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block text-[12px] font-medium text-slate-600">Nombre
                  <input [(ngModel)]="form.nombre" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Apellido paterno
                  <input [(ngModel)]="form.apellido_paterno" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Apellido materno
                  <input [(ngModel)]="form.apellido_materno" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600">Teléfono
                  <input [(ngModel)]="form.telefono" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600 sm:col-span-2">Correo
                  <input [(ngModel)]="form.email" type="email" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
                <label class="block text-[12px] font-medium text-slate-600 sm:col-span-2">Contraseña {{ editingId() ? '(dejar en blanco para no cambiar)' : '' }}
                  <input [(ngModel)]="form.password" type="password" class="mt-1 h-9 w-full rounded border border-slate-300 px-3 text-[13px] outline-none focus:border-[#714B67]" />
                </label>
              </div>

              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <p class="m-0 text-[12px] font-medium text-slate-600">Sucursales</p>
                  <div class="mt-2 max-h-40 space-y-1 overflow-y-auto rounded border border-slate-200 p-2">
                    @for (s of sucursales(); track s.id) {
                      <label class="flex items-center gap-2 rounded px-2 py-1.5 text-[13px] text-slate-700 hover:bg-slate-50">
                        <input type="checkbox" [checked]="selectedSucursalIds().includes(+s.id)" (change)="toggleSucursal(+s.id)" class="h-4 w-4 rounded border-slate-300 accent-[#714B67]" />
                        <span class="truncate">{{ s.nombre }}</span>
                      </label>
                    } @empty {
                      <p class="m-0 px-2 py-2 text-[12px] text-slate-400">No hay sucursales disponibles.</p>
                    }
                  </div>
                </div>
                <div>
                  <p class="m-0 text-[12px] font-medium text-slate-600">Roles</p>
                  <div class="mt-2 max-h-40 space-y-1 overflow-y-auto rounded border border-slate-200 p-2">
                    @for (r of roles(); track r.id) {
                      <label class="flex items-center gap-2 rounded px-2 py-1.5 text-[13px] text-slate-700 hover:bg-slate-50">
                        <input type="checkbox" [checked]="selectedRoleIds().includes(+r.id)" (change)="toggleRole(+r.id)" class="h-4 w-4 rounded border-slate-300 accent-[#714B67]" />
                        <span class="truncate">{{ r.name }}</span>
                      </label>
                    } @empty {
                      <p class="m-0 px-2 py-2 text-[12px] text-slate-400">No hay roles disponibles.</p>
                    }
                  </div>
                </div>
              </div>

              <label class="flex items-center gap-2 text-[13px] text-slate-700">
                <input type="checkbox" [(ngModel)]="form.activo" class="h-4 w-4 rounded border-slate-300 accent-[#714B67]" /> Usuario activo
              </label>
            </div>
            <div class="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button type="button" (click)="closeModal()" class="h-9 rounded border border-slate-300 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Cancelar</button>
              <button type="button" (click)="save()" [disabled]="saving()" class="inline-flex h-9 items-center gap-2 rounded bg-[#714B67] px-4 text-[13px] font-medium text-white hover:bg-[#5f3f56] disabled:opacity-60">{{ saving() ? 'Guardando...' : 'Guardar' }}</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class UsuariosPage {
  private readonly api = inject(UserApi);
  private readonly sucursalApi = inject(SucursalApi);
  private readonly rbacApi = inject(RbacApi);

  readonly usuarios = signal<Usuario[]>([]);
  readonly sucursales = signal<Sucursal[]>([]);
  readonly roles = signal<Role[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly msg = signal('');
  readonly modalError = signal('');
  readonly showModal = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly selectedSucursalIds = signal<number[]>([]);
  readonly selectedRoleIds = signal<number[]>([]);
  readonly activos = computed(() => this.usuarios().filter(u => u.activo).length);

  form: CreateUsuarioPayload = this.empty();

  constructor() { this.load(); this.loadRefs(); }

  private empty(): CreateUsuarioPayload { return { nombre: '', apellido_paterno: '', apellido_materno: '', email: '', password: '', telefono: '', sucursalIds: [], roleIds: [], activo: true }; }

  load(): void {
    this.loading.set(true); this.error.set('');
    this.api.list().subscribe({
      next: (rows) => { this.usuarios.set(rows ?? []); this.loading.set(false); },
      error: (err) => { this.usuarios.set([]); this.loading.set(false); this.error.set(err?.error?.message || err?.error?.error || 'No se pudieron cargar usuarios.'); },
    });
  }
  loadRefs(): void {
    this.sucursalApi.list().subscribe({ next: (r) => this.sucursales.set(r ?? []), error: () => this.sucursales.set([]) });
    this.rbacApi.listRoles().subscribe({ next: (r) => this.roles.set(r ?? []), error: () => this.roles.set([]) });
  }

  openCreate(): void { this.editingId.set(null); this.form = this.empty(); this.selectedSucursalIds.set([]); this.selectedRoleIds.set([]); this.modalError.set(''); this.showModal.set(true); }
  openEdit(u: Usuario): void {
    this.editingId.set(u.id);
    this.modalError.set(''); this.showModal.set(true);
    this.api.getOne(u.id).subscribe({
      next: (full) => {
        const src = full ?? u;
        this.form = { nombre: src.nombre ?? '', apellido_paterno: src.apellido_paterno ?? '', apellido_materno: src.apellido_materno ?? '', email: src.email ?? '', password: '', telefono: src.telefono ?? '', sucursalIds: [], roleIds: [], activo: !!src.activo };
        const sucIds = (src.sucursales ?? []).map((s) => Number(s.id)).filter((n) => Number.isFinite(n));
        const roleIds = (src.roles ?? []).map((r) => Number(r.id)).filter((n) => Number.isFinite(n));
        this.selectedSucursalIds.set([...new Set(sucIds)]);
        this.selectedRoleIds.set([...new Set(roleIds)]);
      },
      error: () => {
        this.form = { nombre: u.nombre ?? '', apellido_paterno: u.apellido_paterno ?? '', apellido_materno: u.apellido_materno ?? '', email: u.email ?? '', password: '', telefono: u.telefono ?? '', sucursalIds: [], roleIds: [], activo: !!u.activo };
        const sucIds = (u.sucursales ?? []).map((s) => Number(s.id)).filter((n) => Number.isFinite(n));
        const roleIds = (u.roles ?? []).map((r) => Number(r.id)).filter((n) => Number.isFinite(n));
        this.selectedSucursalIds.set([...new Set(sucIds)]);
        this.selectedRoleIds.set([...new Set(roleIds)]);
      },
    });
  }
  closeModal(): void { if (!this.saving()) this.showModal.set(false); }

  toggleSucursal(id: number): void { const s=this.selectedSucursalIds(); this.selectedSucursalIds.set(s.includes(id)?s.filter(x=>x!==id):[...s,id]); }
  toggleRole(id: number): void { const s=this.selectedRoleIds(); this.selectedRoleIds.set(s.includes(id)?s.filter(x=>x!==id):[...s,id]); }

  save(): void {
    const f = this.form;
    if (!f.nombre.trim() || !f.apellido_paterno.trim() || !f.apellido_materno.trim() || !f.email.trim()) { this.modalError.set('Nombre, apellidos y correo son obligatorios.'); return; }
    const id = this.editingId();
    if (!id && !f.password.trim()) { this.modalError.set('La contraseña es obligatoria para un usuario nuevo.'); return; }
    if (this.selectedSucursalIds().length === 0) { this.modalError.set('Selecciona al menos una sucursal.'); return; }
    const payload: any = { ...f, nombre:f.nombre.trim(), apellido_paterno:f.apellido_paterno.trim(), apellido_materno:f.apellido_materno.trim(), email:f.email.trim(), telefono:f.telefono?.trim()||undefined, sucursalIds:this.selectedSucursalIds(), roleIds:this.selectedRoleIds(), activo:!!f.activo };
    if (!payload.password) delete payload.password;
    this.saving.set(true); this.modalError.set(''); this.msg.set('');
    const req = id ? this.api.update(id, payload) : this.api.create(payload);
    req.subscribe({
      next: () => { this.saving.set(false); this.showModal.set(false); this.msg.set(id ? 'Usuario actualizado.' : 'Usuario creado.'); this.load(); },
      error: (err) => { this.saving.set(false); this.modalError.set(err?.error?.message || err?.error?.error || 'No se pudo guardar el usuario.'); },
    });
  }

  fullName(u: Usuario): string { return [u.nombre, u.apellido_paterno, u.apellido_materno].filter(Boolean).join(' '); }
  initials(u: Usuario): string { const n=this.fullName(u).trim(); return ((n.split(/\s+/)[0]?.[0]||'') + (n.split(/\s+/)[1]?.[0]||'')).toUpperCase() || 'U'; }
}
