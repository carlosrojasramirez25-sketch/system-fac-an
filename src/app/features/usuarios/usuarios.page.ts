import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { UserApi, type Usuario, type CreateUsuarioPayload } from '../../core/users/user.api';
import { SucursalApi, type Sucursal } from '../../core/auth/sucursal.api';
import { RbacApi, type Role } from '../../core/rbac/rbac.api';

@Component({
  selector: 'app-usuarios-page',
  imports: [FormsModule],
  template: `
    <div class="space-y-4">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Total</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ usuarios().length }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Usuarios registrados</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Activos</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-emerald-700">{{ activos() }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Con acceso habilitado</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Inactivos</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-700">{{ usuarios().length - activos() }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Sin acceso actual</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"/></svg>
            </div>
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">Roles</p>
              <p class="m-0 mt-2 text-2xl font-semibold tracking-tight text-slate-900">{{ roles().length }}</p>
              <p class="m-0 mt-1 text-xs text-slate-500">Roles disponibles</p>
            </div>
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"/></svg>
            </div>
          </div>
        </div>
      </div>

      <section class="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
        <div class="flex flex-col gap-3 border-b border-slate-300 bg-[#f8f9fa] px-4 py-3 sm:flex-row sm:items-center sm:justify-end">
          <button type="button" (click)="openCreate()" class="inline-flex h-9 shrink-0 items-center gap-2 self-start rounded bg-blue-600 px-3.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
            Nuevo usuario
          </button>
        </div>

        @if (error()) { <div class="mx-4 mt-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ error() }}</div> }
        @if (msg()) { <div class="mx-4 mt-3 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] text-emerald-700">{{ msg() }}</div> }

        <div class="overflow-x-auto">
          <table class="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr class="border-b border-slate-300 bg-[#f8f9fa]">
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Usuario</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Correo</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Teléfono</th>
                <th class="border-r border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700">Estado</th>
                <th class="px-4 py-2.5 text-right text-[13px] font-semibold text-slate-700">Acción</th>
              </tr>
            </thead>
            <tbody>
              @for (u of usuarios(); track u.id) {
                <tr class="group border-b border-slate-200 bg-white transition-colors duration-100 hover:bg-[#eef5ff]">
                  <td class="border-r border-slate-100 px-4 py-2.5">
                    <div class="flex items-center gap-3">
                      <div class="grid h-8 w-8 shrink-0 place-items-center rounded bg-slate-100 text-[10px] font-bold tracking-wide text-slate-600 ring-1 ring-inset ring-slate-200">{{ initials(u) }}</div>
                      <div class="min-w-0 leading-tight">
                        <p class="m-0 truncate text-[13px] font-medium text-slate-900">{{ fullName(u) }}</p>
                        <p class="m-0 mt-0.5 truncate text-[12px] text-slate-500">ID {{ u.id }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="border-r border-slate-100 px-4 py-2.5 text-[13px] text-slate-700">{{ u.email }}</td>
                  <td class="border-r border-slate-100 px-4 py-2.5 text-[13px] text-slate-700">{{ u.telefono || '-' }}</td>
                  <td class="border-r border-slate-100 px-4 py-2.5">
                    <span class="inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium" [class]="u.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'">
                      {{ u.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td class="px-4 py-2.5 text-right">
                    <button type="button" (click)="openEdit(u)" class="inline-flex h-8 items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50">
                      <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125"/></svg>
                      Editar
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="px-5 py-14">
                    <div class="mx-auto flex max-w-sm flex-col items-center text-center">
                      <p class="m-0 text-[13px] font-medium text-slate-800">{{ loading() ? 'Cargando usuarios...' : 'No se encontraron usuarios' }}</p>
                      <p class="m-0 mt-1 text-[13px] text-slate-500">{{ loading() ? 'Espere un momento.' : 'Cree un nuevo usuario para comenzar.' }}</p>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="flex items-center justify-between gap-2 border-t border-slate-300 bg-[#f8f9fa] px-4 py-2.5">
          <p class="m-0 text-[13px] text-slate-600">{{ usuarios().length }} / {{ usuarios().length }}</p>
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

  async save(): Promise<void> {
    const f = this.form;
    if (!f.nombre.trim() || !f.apellido_paterno.trim() || !f.apellido_materno.trim() || !f.email.trim()) { this.modalError.set('Nombre, apellidos y correo son obligatorios.'); return; }
    const id = this.editingId();
    if (!id && !f.password.trim()) { this.modalError.set('La contraseña es obligatoria para un usuario nuevo.'); return; }
    if (this.selectedSucursalIds().length === 0) { this.modalError.set('Selecciona al menos una sucursal.'); return; }
    if (this.selectedRoleIds().length === 0) { this.modalError.set('Selecciona al menos un rol.'); return; }

    const sucursalIds = this.selectedSucursalIds();
    const roleIds = this.selectedRoleIds();
    const basePayload: any = {
      nombre: f.nombre.trim(),
      apellido_paterno: f.apellido_paterno.trim(),
      apellido_materno: f.apellido_materno.trim(),
      email: f.email.trim(),
      telefono: f.telefono?.trim() || undefined,
      sucursalIds,
      activo: !!f.activo,
    };
    if (f.password) basePayload.password = f.password;

    this.saving.set(true); this.modalError.set(''); this.msg.set('');
    try {
      if (id) {
        // No enviar roleIds a /user: el backend actual los guardaría con sucursal_id=null (global).
        // Los roles por sucursal se asignan vía POST /rbac/users/:id/roles (endpoint real).
        await firstValueFrom(this.api.update(id, basePayload));
        await this.syncUserRoles(id, roleIds, sucursalIds);
        this.saving.set(false);
        this.showModal.set(false);
        this.msg.set('Usuario actualizado.');
        this.load();
        return;
      }

      // No enviar roleIds a /user para evitar filas rbac_user_role con sucursal_id=null.
      const saved: any = await firstValueFrom(this.api.create(basePayload));
      const userId = String(saved?.id ?? '');
      if (!userId) throw new Error('No se pudo obtener el ID del usuario creado.');
      try {
        await this.syncUserRoles(userId, roleIds, sucursalIds);
      } catch (roleErr: any) {
        try { await firstValueFrom(this.api.remove(userId)); } catch {}
        throw new Error(this.apiError(roleErr, 'No se pudo asignar el rol/sucursal al usuario.'));
      }
      this.saving.set(false);
      this.showModal.set(false);
      this.msg.set('Usuario creado.');
      this.load();
    } catch (err: any) {
      this.saving.set(false);
      this.modalError.set(this.apiError(err, 'No se pudo guardar el usuario.'));
    }
  }

  private async syncUserRoles(userId: string, roleIds: number[], sucursalIds: number[]): Promise<void> {
    // Backend real (system-fac): POST /rbac/users/:id/roles reemplaza roles por scope (cia,user,sucursal).
    // No existe DELETE; para quitar una sucursal se envía roleIds: [] en ese scope.
    const selected = [...new Set(sucursalIds.map((n) => Number(n)))];
    const selectedRoles = [...new Set(roleIds.map((n) => Number(n)))];
    let previousSucursalIds: number[] = [];
    try {
      const res: any = await firstValueFrom(this.rbacApi.getUserRoles(userId));
      const current = Array.isArray(res) ? res : [];
      previousSucursalIds = [...new Set(current
        .map((a: any) => Number(a?.sucursal?.id ?? a?.sucursalId ?? a?.sucursal_id))
        .filter((n) => Number.isFinite(n)))];
    } catch {
      // Si no se puede leer, al menos aplicamos las sucursales seleccionadas.
    }

    const targetSucursalIds = [...new Set([...selected, ...previousSucursalIds])];
    for (const sucursalId of targetSucursalIds) {
      const desiredRoleIds = selected.includes(sucursalId) ? selectedRoles : [];
      try {
        await firstValueFrom(this.rbacApi.assignUserRoles(userId, { roleIds: desiredRoleIds, sucursalId }));
      } catch (err) {
        throw new Error(`No se pudo asignar roles en la sucursal ${sucursalId}: ${this.apiError(err)}`);
      }
    }
  }

  private apiError(err: any, fallback = 'Error inesperado.'): string {
    return err?.error?.message || err?.error?.error || err?.message || fallback;
  }

  fullName(u: Usuario): string { return [u.nombre, u.apellido_paterno, u.apellido_materno].filter(Boolean).join(' '); }
  initials(u: Usuario): string { const n=this.fullName(u).trim(); return ((n.split(/\s+/)[0]?.[0]||'') + (n.split(/\s+/)[1]?.[0]||'')).toUpperCase() || 'U'; }
}
