import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet],
  template: `
    <div class="auth-shell">
      <div class="bg-orb orb-a"></div>
      <div class="bg-orb orb-b"></div>
      <main class="auth-main">
        <section class="brand-panel">
          <div class="brand-mark">FS</div>
          <p class="eyebrow">Facturación Inteligente</p>
          <h1>Controla tu facturación con claridad.</h1>
          <p class="lead">
            Plataforma moderna para gestionar clientes, comprobantes y cobros en un solo lugar.
          </p>
          <ul class="highlights">
            <li><span></span>Acceso seguro para tu equipo</li>
            <li><span></span>Flujos rápidos de emisión y seguimiento</li>
            <li><span></span>Arquitectura lista para escalar</li>
          </ul>
        </section>
        <section class="form-panel">
          <router-outlet />
        </section>
      </main>
    </div>
  `,
  styles: `
    :host { display: block; min-height: 100dvh; }
    .auth-shell {
      position: relative;
      min-height: 100dvh;
      overflow: hidden;
      background:
        radial-gradient(1200px 600px at 10% -10%, #dbeafe 0%, transparent 60%),
        radial-gradient(900px 500px at 110% 110%, #fde68a55 0%, transparent 55%),
        linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%);
      color: #0f172a;
    }
    .bg-orb { position: absolute; border-radius: 50%; filter: blur(2px); opacity: .5; }
    .orb-a { width: 420px; height: 420px; top: -120px; right: -80px; background: #bfdbfe66; }
    .orb-b { width: 320px; height: 320px; bottom: -120px; left: -60px; background: #fde68a66; }
    .auth-main {
      position: relative;
      z-index: 1;
      width: min(1120px, calc(100% - 2rem));
      margin: 0 auto;
      min-height: 100dvh;
      display: grid;
      grid-template-columns: 1.1fr .9fr;
      gap: 2rem;
      align-items: center;
      padding: 2rem 0;
    }
    .brand-panel { padding: 1rem 0; }
    .brand-mark {
      width: 52px; height: 52px; border-radius: 14px;
      display: grid; place-items: center;
      font-weight: 700; letter-spacing: .02em;
      color: #fff; background: linear-gradient(135deg, #1d4ed8, #0ea5e9);
      box-shadow: 0 10px 30px #1d4ed840;
      margin-bottom: 1.25rem;
    }
    .eyebrow {
      font-size: .78rem; font-weight: 700; letter-spacing: .14em;
      text-transform: uppercase; color: #2563eb; margin: 0 0 .75rem;
    }
    h1 {
      font-size: clamp(2rem, 5vw, 3.5rem);
      line-height: 1.05; letter-spacing: -0.03em;
      margin: 0 0 1rem; max-width: 12ch;
    }
    .lead { color: #475569; font-size: 1.02rem; line-height: 1.7; max-width: 52ch; margin: 0 0 1.5rem; }
    .highlights { list-style: none; padding: 0; margin: 0; display: grid; gap: .75rem; }
    .highlights li { display: flex; align-items: center; gap: .65rem; color: #334155; font-size: .95rem; }
    .highlights span { width: 8px; height: 8px; border-radius: 50%; background: #2563eb; box-shadow: 0 0 0 4px #2563eb1a; }
    .form-panel { display: flex; justify-content: center; }
    @media (max-width: 900px) {
      .auth-main { grid-template-columns: 1fr; gap: 1rem; padding: 1.25rem 0 2rem; }
      .brand-panel { padding: .5rem 0 0; }
      h1 { max-width: 16ch; }
      .form-panel { justify-content: stretch; }
    }
  `,
})
export class AuthLayoutComponent {}
