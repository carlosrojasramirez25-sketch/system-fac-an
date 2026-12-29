import { Routes } from '@angular/router';
import { companyGuard, guestGuard, onboardingGuard, permissionGuard } from './core/auth/auth.guard';
import { AuthLayoutComponent } from './core/layout/auth-layout.component';
import { MainLayoutComponent } from './core/layout/main-layout.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'auth',
    component: AuthLayoutComponent,
    children: [
      { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./features/auth/login/login.page').then((m) => m.LoginPage) },
      { path: 'register', canActivate: [onboardingGuard], loadComponent: () => import('./features/auth/register/register.page').then((m) => m.RegisterPage) },
      { path: '', pathMatch: 'full', redirectTo: 'login' },
    ],
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [companyGuard],
    canActivateChild: [permissionGuard],
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage) },
      { path: 'punto-venta', loadComponent: () => import('./features/punto-venta/punto-venta.page').then((m) => m.PuntoVentaPage) },
      { path: 'ventas', loadComponent: () => import('./features/ventas/ventas.page').then((m) => m.VentasPage) },
      { path: 'proforma', loadComponent: () => import('./features/proformas/proformas.page').then((m) => m.ProformasPage) },
      { path: 'proformas', redirectTo: 'proforma', pathMatch: 'full' },
      { path: 'compras', loadComponent: () => import('./features/compras/compras.page').then((m) => m.ComprasPage) },
      { path: 'guias-remision', loadComponent: () => import('./features/guias-remision/guias-remision.page').then((m) => m.GuiasRemisionPage) },
      { path: 'guia-remision', redirectTo: 'guias-remision', pathMatch: 'full' },
      { path: 'clientes', loadComponent: () => import('./features/clientes/clientes.page').then((m) => m.ClientesPage) },
      { path: 'productos', loadComponent: () => import('./features/productos/productos.page').then((m) => m.ProductosPage) },
      { path: 'inventario', loadComponent: () => import('./features/kardex/kardex.page').then((m) => m.KardexPage) },
      { path: 'kardex', redirectTo: 'inventario', pathMatch: 'full' },
      { path: 'caja-chica', loadComponent: () => import('./features/caja-chica/caja-chica.page').then((m) => m.CajaChicaPage) },
      { path: 'caja', redirectTo: 'caja-chica', pathMatch: 'full' },
      { path: 'pagos-proveedor', loadComponent: () => import('./features/pagos-proveedor/pagos-proveedor.page').then((m) => m.PagosProveedorPage) },
      { path: 'mantenimiento', loadComponent: () => import('./features/mantenimiento/mantenimiento.page').then((m) => m.MantenimientoPage) },
      { path: 'categorias', redirectTo: 'mantenimiento', pathMatch: 'full' },
      { path: 'marcas', redirectTo: 'mantenimiento', pathMatch: 'full' },
      { path: 'unidades', redirectTo: 'mantenimiento', pathMatch: 'full' },
      { path: 'metodos-pago', redirectTo: 'mantenimiento', pathMatch: 'full' },
      { path: 'bancos', redirectTo: 'mantenimiento', pathMatch: 'full' },
      { path: 'billeteras-digitales', redirectTo: 'mantenimiento', pathMatch: 'full' },
      { path: 'tipos-cambio', redirectTo: 'mantenimiento', pathMatch: 'full' },
      { path: 'empresa', loadComponent: () => import('./features/empresa/empresa.page').then((m) => m.EmpresaPage) },
      { path: 'sucursales', redirectTo: 'empresa', pathMatch: 'full' },
      { path: 'usuarios', loadComponent: () => import('./features/usuarios/usuarios.page').then((m) => m.UsuariosPage) },
      { path: 'mi-plan', loadComponent: () => import('./features/mi-plan/mi-plan.page').then((m) => m.MiPlanPage) },
      { path: 'admin/pagos', loadComponent: () => import('./features/admin/pagos/admin-pagos.page').then((m) => m.AdminPagosPage) },
      { path: 'rbac', loadComponent: () => import('./features/rbac/rbac.page').then((m) => m.RbacPage) },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
