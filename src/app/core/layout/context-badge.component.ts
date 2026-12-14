import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { CiaApi, Cia } from '../auth/cia.api';
import { SucursalApi, Sucursal } from '../auth/sucursal.api';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-context-badge',
  standalone: true,
  template: `
    <div class="fixed top-0 right-0 z-[60]" (mouseenter)="open.set(true)" (mouseleave)="onLeave()">
      <div
        class="absolute top-[68px] right-2 w-[290px] origin-top-right rounded-2xl border border-slate-200/80 bg-white/95 p-3 shadow-[0_20px_50px_-15px_rgba(15,23,42,.35)] backdrop-blur transition-all duration-200"
        [class.opacity-100]="open()"
        [class.scale-100]="open()"
        [class.opacity-0]="!open()"
        [class.scale-95]="!open()"
        [class.pointer-events-none]="!open()"
        [class.pointer-events-auto]="open()">
        <div class="flex items-center justify-between gap-2">
          <p class="m-0 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Contexto</p>
          <span class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>Activo
          </span>
        </div>
        <div class="mt-2.5 space-y-3">
          <div class="flex items-start gap-2.5">
            <div class="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600">
              <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21"/></svg>
            </div>
            <div class="min-w-0 flex-1">
              <p class="m-0 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">Compañía</p>
              @if (cias().length > 0) {
                <select
                  class="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-[12px] font-medium text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                  [disabled]="switching()"
                  (change)="onCiaChange($event)">
                  @for (c of cias(); track c.id) {
                    <option [value]="c.id" [selected]="c.id === selectedCiaId()">{{ c.nombre_comercial || c.razon_social }}</option>
                  }
                </select>
                @if (companyRuc()) { <p class="m-0 mt-1 text-[10px] font-medium tracking-wide text-slate-500">RUC {{ companyRuc() }}</p> }
              } @else {
                <p class="m-0 truncate text-[13px] font-bold tracking-tight text-slate-900" [title]="companyName()">{{ companyName() }}</p>
                @if (companyRuc()) { <p class="m-0 text-[10px] font-medium tracking-wide text-slate-500">RUC {{ companyRuc() }}</p> }
              }
            </div>
          </div>
          <div class="flex items-start gap-2.5">
            <div class="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-600">
              <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 21v-7.5a.75.75 0 0 1 .75-.75h3a.75.75 0 0 1 .75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349M3.75 21V9.349m0 0a3.001 3.001 0 0 0 3.75-.615A2.993 2.993 0 0 0 9.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 0 0 2.25 1.016c.896 0 1.7-.393 2.25-1.015a3.001 3.001 0 0 0 3.75.614m-16.5 0a3.004 3.004 0 0 1-.621-4.72l1.189-1.19A1.5 1.5 0 0 1 5.378 3h13.243a1.5 1.5 0 0 1 1.06.44l1.19 1.189a3 3 0 0 1-.621 4.72M6.75 18h3.75a.75.75 0 0 0 .75-.75V13.5a.75.75 0 0 0-.75-.75H6.75a.75.75 0 0 0-.75.75v3.75c0 .414.336.75.75.75Z"/></svg>
            </div>
            <div class="min-w-0 flex-1">
              <p class="m-0 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">Sucursal</p>
              @if (sucursales().length > 0) {
                <select
                  class="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-[12px] font-medium text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:opacity-60"
                  [disabled]="switching()"
                  (change)="onSucursalChange($event)">
                  @for (s of sucursales(); track s.id) {
                    <option [value]="s.id" [selected]="s.id === selectedSucursalId()">{{ s.nombre }}{{ s.activa ? '' : ' (inactiva)' }}</option>
                  }
                </select>
              } @else {
                <p class="m-0 truncate text-[13px] font-bold tracking-tight text-slate-900">{{ sucursalName() }}</p>
              }
              @if (switchError()) { <p class="m-0 mt-1 text-[10px] text-red-600">{{ switchError() }}</p> }
            </div>
          </div>
        </div>
      </div>

      <button type="button" (click)="togglePinned()"
        class="group relative flex h-[58px] w-[58px] items-start justify-end rounded-bl-full bg-gradient-to-br from-blue-600 to-indigo-600 pr-2.5 pt-2.5 text-white shadow-[-6px_8px_24px_-10px_rgba(37,99,235,.85)] transition-all duration-200 hover:h-[64px] hover:w-[64px] hover:shadow-[-8px_10px_28px_-8px_rgba(37,99,235,.95)]"
        [attr.aria-label]="open() ? 'Ocultar contexto' : 'Mostrar contexto'" [attr.aria-expanded]="open()">
        <span class="pointer-events-none absolute right-3 top-3 h-7 w-7 rounded-full bg-white/10 blur-[2px]"></span>
        <span class="absolute right-[40px] top-[40px] h-2 w-2 rounded-full border-2 border-indigo-500 bg-emerald-400"></span>
        <svg class="relative h-6 w-6 drop-shadow-sm transition-transform duration-200 group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="4" y="7" width="16" height="11" rx="3"/>
          <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/>
          <circle cx="9" cy="12" r="1" fill="currentColor" stroke="none"/>
          <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none"/>
          <path d="M9 16h6"/>
          <path d="M12 2v1.5"/>
        </svg>
      </button>
    </div>
  `,
})
export class ContextBadgeComponent {
  private readonly auth = inject(AuthService);
  private readonly ciaApi = inject(CiaApi);
  private readonly sucursalApi = inject(SucursalApi);

  readonly open = signal(false);
  readonly pinned = signal(false);
  readonly switching = signal(false);
  readonly switchError = signal('');

  onLeave(): void {
    if (!this.pinned()) this.open.set(false);
  }

  togglePinned(): void {
    this.pinned.update((v) => !v);
    this.open.set(this.pinned());
  }

  readonly cias = toSignal(this.ciaApi.list().pipe(catchError(() => of([] as Cia[]))), { initialValue: [] as Cia[] });
  readonly sucursales = toSignal(this.sucursalApi.list().pipe(catchError(() => of([] as Sucursal[]))), { initialValue: [] as Sucursal[] });

  private readonly currentCia = computed(() => {
    const u = this.auth.user();
    const list = this.cias();
    const tenantId = u?.tenantId != null ? String(u.tenantId) : '';
    if (!tenantId || !list.length) return null;
    return list.find((c) => c.id === tenantId) ?? null;
  });

  private readonly currentSucursal = computed(() => {
    const u = this.auth.user();
    const list = this.sucursales();
    if (!list.length) return null;
    return list.find((s) => s.id === String(u?.sucursalId ?? '')) ?? list.find((s) => s.activa) ?? list[0];
  });

  readonly selectedSucursalId = computed(() => String(this.auth.user()?.sucursalId ?? this.currentSucursal()?.id ?? ''));
  readonly selectedCiaId = computed(() => String(this.auth.user()?.tenantId ?? this.currentCia()?.id ?? ''));

  readonly companyName = computed(() => {
    const c = this.currentCia();
    if (c) return c.nombre_comercial || c.razon_social || 'Empresa';
    const tid = this.auth.user()?.tenantId;
    return tid != null ? `Empresa #${tid}` : 'Empresa';
  });
  readonly companyRuc = computed(() => this.currentCia()?.ruc ?? '');
  readonly sucursalName = computed(() => this.currentSucursal()?.nombre ?? 'Sucursal');

  onSucursalChange(event: Event): void {
    const value = (event.target as HTMLSelectElement | null)?.value ?? '';
    const tenantId = this.auth.user()?.tenantId ?? null;
    if (!value || !tenantId || value === String(this.auth.user()?.sucursalId ?? '')) return;
    this.switching.set(true);
    this.switchError.set('');
    this.auth.switchSucursal(value, tenantId).pipe(finalize(() => this.switching.set(false))).subscribe({
      next: () => { window.location.reload(); },
      error: (err) => { this.switchError.set(err?.error?.message || err?.error?.error || 'No se pudo cambiar de sucursal.'); },
    });
  }

  onCiaChange(event: Event): void {
    const ciaId = (event.target as HTMLSelectElement | null)?.value ?? '';
    const currentCia = String(this.auth.user()?.tenantId ?? '');
    if (!ciaId || ciaId === currentCia) return;
    this.switching.set(true);
    this.switchError.set('');
    this.sucursalApi.listByCia(ciaId).pipe(finalize(() => this.switching.set(false))).subscribe({
      next: (rows) => {
        const suc = (rows ?? []).find((s) => s.activa) ?? (rows ?? [])[0];
        if (!suc?.id) { this.switchError.set('La empresa no tiene sucursales.'); return; }
        this.switching.set(true);
        this.auth.switchSucursal(String(suc.id), ciaId).pipe(finalize(() => this.switching.set(false))).subscribe({
          next: () => { window.location.reload(); },
          error: (err) => { this.switchError.set(err?.error?.message || err?.error?.error || 'No se pudo cambiar de empresa.'); },
        });
      },
      error: (err) => { this.switchError.set(err?.error?.message || err?.error?.error || 'No se pudieron cargar sucursales de la empresa.'); },
    });
  }
}
