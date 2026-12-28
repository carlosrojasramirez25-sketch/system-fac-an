import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { catchError, map, of, tap, timeout } from 'rxjs';
import { AuthService } from './auth.service';
import { MenuApi, MenuItem } from '../layout/menu.api';

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly auth = inject(AuthService);
  private readonly menuApi = inject(MenuApi);
  private readonly menuItems = signal<MenuItem[]>([]);
  private loaded = false;
  private menuSig = '';

  constructor() {
    effect(() => {
      if (!this.auth.isAuthenticated()) {
        this.menuItems.set([]);
        this.loaded = false;
        this.menuSig = '';
      }
    });
  }

  readonly permissions = computed(() => {
    const u = this.auth.user() as any;
    const list = Array.isArray(u?.permissions) ? u.permissions : null;
    if (list) return new Set(list.map((p: any) => String(p)));
    // Fallback: derive from menu permissions when backend doesn't return explicit permissions.
    const menu = this.menuItems();
    const derived = this.collectMenuPermissions(menu);
    return derived.size > 0 ? derived : null;
  });

  setMenu(items: MenuItem[]): void {
    const next = items ?? [];
    const sig = JSON.stringify(next.map((i) => [i.code, i.route, i.permissions, (i.children ?? []).map((c) => [c.code, c.route, c.permissions])]));
    if (sig === this.menuSig) return;
    this.menuSig = sig;
    this.menuItems.set(next);
    this.loaded = true;
  }

  ensureLoaded() {
    if (this.loaded) return of(this.menuItems());
    return this.menuApi.getMenu().pipe(
      timeout(5000),
      tap((items) => { this.menuItems.set(items ?? []); this.loaded = true; }),
      catchError(() => { this.loaded = true; return of([] as MenuItem[]); }),
    );
  }

  has(code: string): boolean {
    const perms = this.permissions();
    if (!perms) return true;
    if (perms.has('*') || perms.has('ALL')) return true;
    return perms.has(code);
  }

  hasAny(codes: string[] | undefined | null): boolean {
    if (!codes || codes.length === 0) return true;
    const perms = this.permissions();
    if (!perms) return true;
    if (perms.has('*') || perms.has('ALL')) return true;
    return codes.some((c) => this.has(c));
  }

  canAccessRoute(url: string): boolean {
    const path = this.normalize(url);
    if (path === '/dashboard' || path === '/' || path === '/mi-plan' || path.startsWith('/auth')) return true;
    if (path.startsWith('/admin/pagos') && this.auth.user()?.role === 'ADMIN_PLATAFORMA') return true;
    const menu = this.menuItems();
    if (menu && menu.length > 0) {
      const item = this.findMenuItem(menu, path);
      if (item) {
        if (item.permissions && item.permissions.length > 0) return this.hasAny(item.permissions);
        return true; // present in backend-filtered menu
      }
      const aliases: Record<string, string> = { '/proformas': '/proforma', '/guia-remision': '/guias-remision', '/sucursales': '/empresa',
        '/categorias': '/mantenimiento', '/marcas': '/mantenimiento', '/unidades': '/mantenimiento', '/metodos-pago': '/mantenimiento',
        '/bancos': '/mantenimiento', '/billeteras-digitales': '/mantenimiento', '/tipos-cambio': '/mantenimiento' };
      const mapped = aliases[path];
      if (mapped) return this.canAccessRoute(mapped);
      return false;
    }
    return true;
  }

  canAccessRoute$(url: string) {
    return this.ensureLoaded().pipe(map(() => this.canAccessRoute(url)));
  }

  private findMenuItem(items: MenuItem[], path: string): MenuItem | null {
    for (const item of items) {
      const route = this.normalizeRoute(item.route || '', item.code || '');
      if (route && (path === route || path.startsWith(route + '/'))) return item;
      if (item.children?.length) {
        const found = this.findMenuItem(item.children, path);
        if (found) return found;
      }
    }
    return null;
  }

  private normalizeRoute(route: string, code: string): string {
    const r = (route || '').trim();
    const path = r.startsWith('/') ? r : `/${r}`;
    const c = (code || '').toLowerCase();
    if (c === 'guias-remision' || c === 'guias_remision' || path === '/guia-remision' || path === '/guias_remision') return '/guias-remision';
    if (c === 'proforma' || c === 'proformas' || c === 'cotizacion' || c === 'cotizaciones' || path === '/proformas' || path === '/cotizacion' || path === '/cotizaciones') return '/proforma';
    if (c === 'mantenimiento') return '/mantenimiento';
    return this.normalize(path);
  }

  private collectMenuPermissions(items: MenuItem[]): Set<string> {
    const out = new Set<string>();
    for (const it of items ?? []) {
      for (const p of it.permissions ?? []) out.add(String(p));
      for (const p of this.collectMenuPermissions(it.children ?? [])) out.add(p);
    }
    return out;
  }

  private normalize(url: string): string {
    const clean = (url || '/').split('?')[0].split('#')[0];
    if (!clean.startsWith('/')) return '/' + clean;
    return clean || '/';
  }
}
