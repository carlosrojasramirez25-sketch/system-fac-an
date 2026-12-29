import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, filter, map, of } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { MenuApi, MenuItem } from './menu.api';
import { PermissionService } from '../auth/permission.service';
import { ContextBadgeComponent } from './context-badge.component';
import { SuscripcionStateService } from '../suscripcion/suscripcion-state.service';
import { NetworkService } from '../offline/network.service';
import { OfflineQueueService } from '../offline/offline-queue.service';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ContextBadgeComponent, DatePipe],
  template: `
    <div class="flex min-h-dvh bg-[#f5f7fb] text-slate-900">
      @if (mobileOpen()) {
        <div class="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-[2px] lg:hidden" (click)="mobileOpen.set(false)"></div>
      }

      <aside
        class="fixed inset-y-0 left-0 z-50 flex flex-col border-r border-blue-900/60 bg-blue-950 text-slate-200 shadow-[0_20px_50px_-20px_rgba(15,23,42,.45)] transition-[width,transform] duration-300 ease-out lg:translate-x-0"
        [class]="sidebarClass()">

        <div class="flex h-[72px] items-center border-b border-white/10 px-4" [class.justify-between]="!collapsed()" [class.justify-center]="collapsed()">
          <div class="flex items-center gap-3 overflow-hidden">
            <div class="relative grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-extrabold text-white shadow-[0_10px_24px_-10px_rgba(59,130,246,.9)]">
              FS
              <span class="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-blue-950 bg-emerald-400"></span>
            </div>
            @if (!collapsed()) {
              <div class="min-w-0">
                <p class="m-0 truncate text-[15px] font-bold tracking-[-0.01em] text-white">Facturación</p>
                <p class="m-0 truncate text-[11px] font-medium uppercase tracking-[0.16em] text-blue-200/70">System</p>
              </div>
            }
          </div>
          @if (!collapsed()) {
            <button type="button" (click)="toggleCollapse()" class="hidden h-8 w-8 place-items-center rounded-lg text-blue-200/70 transition hover:bg-white/10 hover:text-white lg:grid" aria-label="Ocultar menú">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5"/></svg>
            </button>
          }
        </div>

        @if (collapsed()) {
          <button type="button" (click)="toggleCollapse()" class="mx-auto mt-3 hidden h-9 w-9 place-items-center rounded-xl text-blue-200/70 transition hover:bg-white/10 hover:text-white lg:grid" aria-label="Mostrar menú">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5"/></svg>
          </button>
        }

        <nav class="flex-1 overflow-y-auto px-3 py-5">
          @if (!collapsed()) {
            <p class="m-0 mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Menú principal</p>
          }
          <div class="space-y-1">
            @for (item of menu(); track item.code) {
              <a [routerLink]="routeOf(item)"
                routerLinkActive="!bg-white/12 !text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.16)]"
                [routerLinkActiveOptions]="{ exact: routeOf(item) === '/dashboard' }"
                #rla="routerLinkActive"
                (click)="mobileOpen.set(false)"
                class="group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium text-blue-100/75 transition hover:bg-white/8 hover:text-white"
                [class.justify-center]="collapsed()" [attr.title]="collapsed() ? item.label : null">
                <span class="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-sky-300 opacity-0 transition" [class.opacity-100]="rla.isActive"></span>
                <svg class="h-[19px] w-[19px] shrink-0 transition" [class.text-sky-300]="rla.isActive" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" [attr.d]="icon(item)"/></svg>
                @if (!collapsed()) { <span class="truncate">{{ item.label }}</span> }
              </a>
              @if (!collapsed() && item.children?.length && rla.isActive) {
                <div class="ml-4 space-y-1 border-l border-white/15 pl-3">
                  @for (child of item.children; track child.code) {
                    <a [routerLink]="routeOf(child)" routerLinkActive="!text-white !bg-white/8" (click)="mobileOpen.set(false)"
                      class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-blue-100/65 transition hover:bg-white/8 hover:text-white">
                      <span class="h-1.5 w-1.5 rounded-full bg-current opacity-60"></span>
                      <span class="truncate">{{ child.label }}</span>
                    </a>
                  }
                </div>
              }
            }
          </div>
          @if (isPlatformAdmin()) {
            <div class="mt-4 border-t border-white/10 pt-4">
              @if (!collapsed()) {
                <p class="m-0 mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Administración</p>
              }
              <a routerLink="/admin/pagos" routerLinkActive="!bg-white/12 !text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.16)]" (click)="mobileOpen.set(false)"
                class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium text-blue-100/75 transition hover:bg-white/8 hover:text-white"
                [class.justify-center]="collapsed()" [attr.title]="collapsed() ? 'Pagos' : null">
                <svg class="h-[19px] w-[19px] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg>
                @if (!collapsed()) { <span>Pagos</span> }
              </a>
            </div>
          }
        </nav>

        <div class="border-t border-white/10 p-3">
          <div class="flex items-center gap-3 rounded-2xl px-2 py-2 transition hover:bg-white/6" [class.justify-center]="collapsed()">
            <div class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 text-xs font-bold text-white ring-2 ring-white/15">{{ initials() }}</div>
            @if (!collapsed()) {
              <div class="min-w-0 flex-1">
                <p class="m-0 truncate text-sm font-semibold text-slate-100">{{ displayName() }}</p>
                                <div class="mt-1 flex items-center gap-2">
                  <a routerLink="/mi-plan" (click)="mobileOpen.set(false)" class="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] transition hover:brightness-110" [class]="planBadgeClass()" title="Ver mi plan">{{ planLabel() }}</a>
                </div>
              </div>
              <button type="button" (click)="logout()" class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-blue-200/60 transition hover:bg-red-500/10 hover:text-red-300" title="Cerrar sesión">
                <svg class="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3.25h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21.25h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"/></svg>
              </button>
            }
          </div>
        </div>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col transition-[margin] duration-300 ease-out" [class]="contentMargin()">
        <div class="sticky top-0 z-30 flex items-center px-3 pt-3 sm:px-4 lg:hidden">
          <button type="button" (click)="toggleMobile()" class="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-900" aria-label="Abrir menú">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"/></svg>
          </button>
        </div>
        <main class="flex-1 p-3 sm:p-4 lg:p-5"><div class="mx-auto w-full max-w-[1720px]">
          @if (!online()) {
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 py-3 text-[13px] text-slate-800">
              <span><span class="font-semibold">Sin conexión.</span> Puedes seguir trabajando; los cambios se guardarán en cola y se enviarán al volver el internet.</span>
              @if (offlineQueue.pendingCount() > 0) { <span class="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white">{{ offlineQueue.pendingCount() }} pendiente(s)</span> }
            </div>
          } @else if (offlineQueue.pendingCount() > 0 || offlineQueue.syncing()) {
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-[13px] text-blue-900">
              <span>{{ offlineQueue.syncing() ? 'Sincronizando cambios pendientes...' : 'Hay cambios pendientes por sincronizar.' }}</span>
              <div class="flex items-center gap-2">
                <span class="rounded-full bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white">{{ offlineQueue.pendingCount() }} pendiente(s)</span>
                <button type="button" (click)="offlineQueue.sync()" class="font-semibold underline underline-offset-2">Sincronizar ahora</button>
              </div>
            </div>
          }
          @if (accessDenied()) {
            <div class="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800">No tienes permisos para acceder a esa sección.</div>
          }
          @if (graceInfo(); as g) {
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-100/90 px-4 py-3 text-[13px] text-amber-950">
              <div class="flex items-start gap-2.5">
                <span class="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-500 text-white">
                  <svg viewBox="0 0 24 24" fill="none" class="h-3 w-3" aria-hidden="true"><path d="M12 9v3.75m0 3h.008v.008H12v-.008ZM10.29 3.86 1.82 18a2.25 2.25 0 0 0 1.93 3.375h16.5A2.25 2.25 0 0 0 22.18 18L13.71 3.86a2.25 2.25 0 0 0-3.42 0Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </span>
                <span>
                  <span class="font-semibold">Tu plan venció{{ g.vence_en ? ' el ' + (g.vence_en | date:'dd/MM/yyyy') : '' }}.</span>
                  Estás en <span class="font-semibold">período de gracia</span>{{ g.acceso_hasta ? ' hasta el ' + (g.acceso_hasta | date:'dd/MM/yyyy') : '' }}{{ g.dias_restantes !== null ? ' (' + g.dias_restantes + ' día(s) restante(s))' : '' }}.
                  Regulariza tu pago para evitar la suspensión del servicio.
                </span>
              </div>
              <a routerLink="/mi-plan" class="inline-flex items-center rounded-lg bg-amber-600 px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-amber-700">Ver mi plan</a>
            </div>
          } @else if (suscripcion()?.solo_lectura) {
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
              <span>Tu suscripción está en solo lectura. Puedes consultar tu información, pero no registrar nuevas operaciones.</span>
              <a routerLink="/mi-plan" class="font-semibold text-amber-900 underline underline-offset-2">Ver mi plan</a>
            </div>
          }
          <router-outlet />
        </div></main>
      </div>
    </div>
    <app-context-badge />
  `,
})
export class MainLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly menuApi = inject(MenuApi);
  private readonly perms = inject(PermissionService);
  private readonly router = inject(Router);
  readonly collapsed = signal(false);
  readonly mobileOpen = signal(false);
  readonly user = this.auth.user;
  private readonly rawMenu = toSignal(this.menuApi.getMenu(true).pipe(catchError(() => of([] as MenuItem[]))));
  readonly menu = computed(() => this.filterMenu(this.rawMenu() ?? []));
  readonly accessDenied = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(() => this.router.url.includes('denied=1')),
    ),
    { initialValue: typeof window !== 'undefined' && window.location.search.includes('denied=1') },
  );

  private readonly suscripcionState = inject(SuscripcionStateService);
  private readonly network = inject(NetworkService);
  readonly offlineQueue = inject(OfflineQueueService);
  readonly isPlatformAdmin = computed(() => this.user()?.role === 'ADMIN_PLATAFORMA');
  readonly suscripcion = this.suscripcionState.state;
  readonly online = this.network.online;
  readonly graceInfo = computed(() => {
    const sub = this.suscripcion()?.suscripcion;
    if (!sub?.en_gracia) return null;
    return {
      vence_en: sub.vence_en,
      acceso_hasta: sub.acceso_hasta ?? sub.gracia_hasta ?? sub.cortesia_hasta ?? null,
      dias_restantes: sub.dias_restantes ?? null,
    };
  });
  readonly planLabel = computed(() => {
    const s = this.suscripcion();
    if (!s) return '...';
    if (s.sin_suscripcion || !s.suscripcion) return 'Sin plan';
    if (s.suscripcion.es_prueba) return 'Trial';
    const code = s.suscripcion.plan.codigo;
    if (code === 'BASICO') return 'Básico';
    if (code === 'INTERMEDIO') return 'Intermedio';
    if (code === 'CORPORATIVO') return 'Corporativo';
    return s.suscripcion.plan.nombre;
  });
  readonly planBadgeClass = computed(() => {
    const s = this.suscripcion();
    const estado = s?.suscripcion?.estado;
    if (estado === 'VENCIDA' || estado === 'SUSPENDIDA' || estado === 'CANCELADA') return 'bg-red-400/15 text-red-200 ring-1 ring-red-300/25';
    if (estado === 'PENDIENTE_PAGO') return 'bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/25';
    if (!s || s.sin_suscripcion || !s.suscripcion) return 'bg-slate-400/15 text-slate-200 ring-1 ring-slate-300/25';
    if (s.suscripcion.es_prueba) return 'bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/25';
    switch (s.suscripcion.plan.codigo) {
      case 'BASICO': return 'bg-sky-400/15 text-sky-200 ring-1 ring-sky-300/25';
      case 'INTERMEDIO': return 'bg-violet-400/15 text-violet-200 ring-1 ring-violet-300/25';
      case 'CORPORATIVO': return 'bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-300/25';
      default: return 'bg-slate-400/15 text-slate-200 ring-1 ring-slate-300/25';
    }
  });

  constructor() {
    effect(() => {
      const items = this.rawMenu();
      if (items !== undefined) untracked(() => this.perms.setMenu(this.filterMenu(items)));
    });
    this.suscripcionState.load(true);
  }

  private readonly icons: Record<string, string> = {
    dashboard: 'm2.25 12 8.954-8.955a1.126 1.126 0 0 1 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25',
    'pi pi-chart-line': 'm2.25 12 8.954-8.955a1.126 1.126 0 0 1 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25',
    'punto-venta': 'M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0H3',
    'pi pi-calculator': 'M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0H3',
    ventas: 'M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z',
    'pi pi-shopping-cart': 'M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z',
    compras: 'M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z',
    'pi pi-shopping-bag': 'M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z',
    'guias-remision': 'M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12',
    guias_remision: 'M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12',
    truck: 'M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12',
    'pi pi-truck': 'M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12',
    clientes: 'M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z',
    'pi pi-users': 'M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z',
    productos: 'm20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z',
    'pi pi-box': 'm20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z',
    inventario: 'M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z',
    'caja-chica': 'M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z',
    caja: 'M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z',
    'pagos-proveedor': 'M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z',
    pagos_proveedor: 'M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z',
    'pi pi-warehouse': 'M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z',
    kardex: 'M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z',
    mantenimiento: 'M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437 1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008Z',
    'pi pi-cog': 'M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437 1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008Z',
    empresa: 'M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 0h.008v.008h-.008V7.5Zm0 3h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Z',
    'pi pi-building': 'M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 0h.008v.008h-.008V7.5Zm0 3h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Z',
    default: 'M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5',
  };

  readonly sidebarClass = computed(() => {
    const base = this.collapsed() ? 'lg:w-[72px]' : 'lg:w-[216px]';
    const mobile = this.mobileOpen() ? 'translate-x-0 w-[216px]' : '-translate-x-full w-[216px]';
    return `${base} ${mobile}`;
  });
  readonly contentMargin = computed(() => this.collapsed() ? 'lg:ml-[72px]' : 'lg:ml-[216px]');
  readonly displayName = computed(() => {
    const u = this.user(); if (!u) return '';
    return [u.nombre, u.apellido_paterno].filter(Boolean).join(' ').trim() || u.email;
  });
  readonly initials = computed(() => {
    const n = this.displayName().trim(); if (!n) return 'U';
    const p = n.split(/\s+/); return ((p[0]?.[0] || '') + (p[1]?.[0] || p[0]?.[1] || '')).toUpperCase();
  });

  private filterMenu(items: MenuItem[]): MenuItem[] {
    const hidden = new Set(['sucursales', 'sucursal', 'empresa-sucursales', 'categorias', 'marcas', 'unidades', 'metodos-pago', 'bancos', 'billeteras', 'billeteras-digitales', 'tipos-cambio']);
    const canShow = (i: MenuItem) => !hidden.has((i.code || '').toLowerCase()) && this.perms.hasAny(i.permissions);
    return (items ?? [])
      .filter(canShow)
      .map((i) => {
        const code = (i.code || '').toLowerCase();
        if (code === 'mantenimiento') return { ...i, route: '/mantenimiento', children: [] as MenuItem[] };
        return { ...i, children: (i.children ?? []).filter(canShow) };
      })
      .filter((i) => (i.children?.length ?? 0) > 0 || !!(i.route || '').trim());
  }

  icon(item: MenuItem): string {
    const raw = (item.icon ?? '').trim();
    if (raw && this.icons[raw]) return this.icons[raw];
    if (raw.includes('pi-truck')) return this.icons['truck'];
    return this.icons[item.code] ?? this.icons['default'];
  }
  routeOf(item: MenuItem): string {
    const r = (item.route || '').trim();
    const path = r.startsWith('/') ? r : `/${r}`;
    const code = (item.code || '').toLowerCase();
    if (code === 'guias-remision' || code === 'guias_remision') return '/guias-remision';
    if (path === '/guia-remision' || path === '/guias_remision') return '/guias-remision';
    if (code === 'proforma' || code === 'proformas' || code === 'cotizacion' || code === 'cotizaciones') return '/proforma';
    if (code === 'caja-chica' || code === 'caja') return '/caja-chica';
    if (code === 'pagos-proveedor' || code === 'pagos_proveedor') return '/pagos-proveedor';
    if (path === '/proformas' || path === '/cotizacion' || path === '/cotizaciones') return '/proforma';
    return path;
  }
  toggleCollapse(): void { this.collapsed.update((v) => !v); }
  toggleMobile(): void { this.mobileOpen.update((v) => !v); }
  logout(): void { this.auth.logout(); }


}
