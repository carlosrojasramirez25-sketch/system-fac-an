import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-dashboard-page',
  template: `
    <div class="dash">
      <header class="topbar">
        <div>
          <p class="eyebrow">Panel</p>
          <h1>Bienvenido{{ user()?.name ? ', ' + user()!.name : '' }}</h1>
          <p class="sub">Sesión iniciada correctamente en Facturación System.</p>
        </div>
        <button class="logout" type="button" (click)="logout()">Cerrar sesión</button>
      </header>
      <section class="card">
        <h2>Estado</h2>
        <p>La autenticación está integrada. Conecta este front con tu API Nest en <code>/api/auth</code>.</p>
      </section>
    </div>
  `,
  styles: `
    :host { display: block; min-height: 100dvh; background: #f8fafc; color: #0f172a; }
    .dash { width: min(1100px, calc(100% - 2rem)); margin: 0 auto; padding: 2rem 0; }
    .topbar { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; margin-bottom: 1.5rem; }
    .eyebrow { margin: 0 0 .4rem; font-size: .75rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #2563eb; }
    h1 { margin: 0; font-size: clamp(1.8rem, 4vw, 2.6rem); letter-spacing: -.02em; }
    .sub { margin: .5rem 0 0; color: #475569; }
    .logout {
      border: 1px solid #cbd5e1; background: #fff; color: #0f172a;
      padding: .7rem 1rem; border-radius: 10px; font-weight: 600; cursor: pointer;
    }
    .logout:hover { background: #f1f5f9; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 1.25rem; box-shadow: 0 1px 2px #0f172a0a; }
    .card h2 { margin: 0 0 .5rem; font-size: 1rem; }
    .card p { margin: 0; color: #475569; line-height: 1.6; }
    code { background: #eff6ff; color: #1d4ed8; padding: .15rem .35rem; border-radius: 6px; font-size: .92em; }
    @media (max-width: 640px) { .topbar { flex-direction: column; } }
  `,
})
export class DashboardPage {
  private readonly auth = inject(AuthService);
  readonly user = this.auth.user;
  logout(): void { this.auth.logout(); }
}
