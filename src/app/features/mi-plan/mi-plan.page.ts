import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { PlanApi, PlanResponse } from '../../core/auth/plan.api';
import {
  PagoSuscripcion,
  SuscripcionApi,
} from '../../core/suscripcion/suscripcion.api';
import { SuscripcionStateService } from '../../core/suscripcion/suscripcion-state.service';

@Component({
  selector: 'app-mi-plan-page',
  imports: [DatePipe, DecimalPipe],
  template: `
    <div class="space-y-5">
      <section class="overflow-hidden rounded-3xl bg-slate-950 px-6 py-7 text-white shadow-[0_20px_50px_-20px_rgba(15,23,42,.6)] sm:px-8">
        <p class="m-0 text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">Suscripción</p>
        <h1 class="mt-2 m-0 text-3xl font-extrabold tracking-[-0.03em]">Mi plan</h1>
        <p class="mt-2 m-0 max-w-2xl text-sm leading-relaxed text-slate-300">
          Consulta tu estado actual, sube tu comprobante de pago y revisa el historial. El plan se activa cuando el administrador confirma el pago.
        </p>
      </section>

      <section class="grid gap-4 lg:grid-cols-3">
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-2">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="m-0 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Estado actual</p>
              <h2 class="mt-1 m-0 text-xl font-bold text-slate-900">{{ currentPlanName() }}</h2>
            </div>
            <span class="rounded-full px-3 py-1 text-xs font-bold uppercase" [class]="estadoClass()">{{ estadoLabel() }}</span>
          </div>

          @if (state()?.sin_suscripcion) {
            <p class="mt-4 m-0 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Tu cuenta todavía no tiene una suscripción activa.
            </p>
          } @else if (state()?.suscripcion; as sub) {
            <div class="mt-4 grid gap-3 sm:grid-cols-3">
              <div class="rounded-xl bg-slate-50 p-4">
                <p class="m-0 text-xs text-slate-500">Inicio</p>
                <p class="m-0 mt-1 text-sm font-semibold text-slate-800">{{ sub.inicia_en | date:'dd/MM/yyyy' }}</p>
              </div>
              <div class="rounded-xl bg-slate-50 p-4">
                <p class="m-0 text-xs text-slate-500">{{ sub.es_prueba ? 'Fin de prueba' : 'Vencimiento' }}</p>
                <p class="m-0 mt-1 text-sm font-semibold text-slate-800">{{ sub.vence_en ? (sub.vence_en | date:'dd/MM/yyyy') : '—' }}</p>
              </div>
              <div class="rounded-xl bg-slate-50 p-4">
                <p class="m-0 text-xs text-slate-500">Días restantes</p>
                <p class="m-0 mt-1 text-sm font-semibold text-slate-800">{{ sub.dias_restantes ?? '—' }}</p>
              </div>
            </div>

            @if (sub.es_prueba && sub.estado === 'PRUEBA') {
              <p class="mt-4 m-0 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                Estás en la prueba gratuita de 7 días. Para continuar, elige un plan, registra tu pago y espera la confirmación.
              </p>
            }
            @if (!sub.es_prueba && sub.estado === 'ACTIVA') {
              <p class="mt-4 m-0 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                Plan <span class="font-semibold">{{ sub.plan.nombre }}</span> activo. Se renovará manualmente al registrar y confirmar un nuevo pago.
              </p>
            }
            @if (sub.en_gracia) {
              <p class="mt-4 m-0 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Tu plan venció el <span class="font-semibold">{{ sub.vence_en | date:'dd/MM/yyyy' }}</span>. Estás en <span class="font-semibold">período de gracia</span> hasta
                <span class="font-semibold">{{ sub.acceso_hasta | date:'dd/MM/yyyy' }}</span>{{ sub.dias_restantes !== null ? ' (' + sub.dias_restantes + ' día(s) restante(s))' : '' }}.
                Registra y confirma tu pago para evitar la suspensión.
              </p>
            }
            @if (state()?.solo_lectura) {
              <p class="mt-4 m-0 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Tu cuenta está en solo lectura. Puedes consultar tu información y registrar un pago, pero no crear nuevas operaciones hasta que se active el plan.
              </p>
            }
          }
        </article>

        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="m-0 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Pago en revisión</p>
          @if (state()?.pago_pendiente; as pago) {
            <p class="mt-3 m-0 text-lg font-bold text-slate-900">{{ pago.plan?.nombre }} · S/ {{ pago.monto | number:'1.2-2' }}</p>
            <p class="mt-1 m-0 text-sm text-slate-500">Registrado el {{ pago.created_at | date:'dd/MM/yyyy HH:mm' }}</p>
            <span class="mt-3 inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Pendiente de confirmación</span>
          } @else {
            <p class="mt-3 m-0 text-sm text-slate-500">No tienes pagos pendientes de revisión.</p>
          }
        </article>
      </section>

      @if (error()) {
        <div class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error() }}</div>
      }
      @if (success()) {
        <div class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{{ success() }}</div>
      }

      <section class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div class="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 class="m-0 text-base font-bold text-slate-900">Elegir plan</h2>
            <p class="mt-1 m-0 text-sm text-slate-500">El pago se valida manualmente. Al confirmarse, tu suscripción cambia al plan elegido.</p>
          </div>
        </div>

        @if (planesLoading()) {
          <p class="mt-5 m-0 text-sm text-slate-500">Cargando planes...</p>
        } @else {
          <div class="mt-5 grid gap-3 md:grid-cols-3">
            @for (plan of planes(); track plan.id) {
              <button type="button" (click)="selectPlan(plan.codigo)"
                class="rounded-2xl border p-4 text-left transition"
                [class]="selectedPlan() === plan.codigo ? 'border-slate-900 bg-slate-900 text-white shadow-lg' : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'">
                <div class="flex items-start justify-between gap-2">
                  <p class="m-0 text-base font-bold" [class]="selectedPlan() === plan.codigo ? 'text-white' : 'text-slate-900'">{{ plan.nombre }}</p>
                  <div class="flex items-center gap-1.5">
                    @if (currentPlanCodigo() === plan.codigo) {
                      <span class="rounded-full px-2 py-0.5 text-[10px] font-bold" [class]="selectedPlan() === plan.codigo ? 'bg-emerald-400 text-slate-900' : 'bg-emerald-100 text-emerald-800'">Tu plan</span>
                    }
                    @if (plan.codigo === 'INTERMEDIO') {
                      <span class="rounded-full px-2 py-0.5 text-[10px] font-bold" [class]="selectedPlan() === plan.codigo ? 'bg-blue-500 text-white' : 'bg-slate-900 text-white'">Recomendado</span>
                    }
                  </div>
                </div>
                <p class="mt-2 m-0 text-2xl font-extrabold" [class]="selectedPlan() === plan.codigo ? 'text-white' : 'text-slate-900'">S/ {{ plan.precio | number:'1.2-2' }}<span class="text-xs font-medium text-slate-400">/mes</span></p>
                <p class="mt-1 m-0 text-xs" [class]="selectedPlan() === plan.codigo ? 'text-slate-400' : 'text-slate-500'">{{ plan.descripcion || 'Plan disponible' }}</p>
              </button>
            }
          </div>
        }

        <div class="mt-6 grid gap-4 lg:grid-cols-2">
          <div>
            <label class="grid gap-1">
              <span class="text-sm font-medium text-slate-700">Método de pago</span>
              <select [value]="medioPago()" (change)="onMedioChange($event)"
                class="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10">
                <option value="YAPE">Yape</option>
                <option value="PLIN">Plin</option>
                <option value="TRANSFERENCIA">Transferencia bancaria</option>
                <option value="DEPOSITO">Depósito</option>
              </select>
            </label>
            <label class="mt-3 grid gap-1">
              <span class="text-sm font-medium text-slate-700">Número de operación o referencia <span class="text-slate-400">(opcional)</span></span>
              <input type="text" [value]="referencia()" (input)="onReferenciaInput($event)" maxlength="100"
                class="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
            </label>
            <label class="mt-3 grid gap-1">
              <span class="text-sm font-medium text-slate-700">Notas <span class="text-slate-400">(opcional)</span></span>
              <textarea [value]="notas()" (input)="onNotasInput($event)" rows="2" maxlength="500"
                class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"></textarea>
            </label>
          </div>

          <div class="flex flex-col">
            <span class="text-sm font-medium text-slate-700">Comprobante de pago</span>
            <label class="mt-1 flex min-h-[132px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center transition hover:border-blue-300 hover:bg-blue-50/40">
              <input type="file" class="hidden" accept="image/jpeg,image/png,image/webp,application/pdf" (change)="onFileSelected($event)" />
              @if (archivoPreview()) {
                <img [src]="archivoPreview()!" alt="Vista previa del comprobante" class="max-h-44 w-auto max-w-full rounded-lg border border-slate-200 bg-white object-contain" />
                <span class="text-xs font-semibold text-slate-700 break-all">{{ archivo()?.name }}</span>
                <span class="text-[11px] text-slate-500">Haz clic para cambiar la imagen</span>
              } @else if (archivo()) {
                <span class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-xs font-bold text-red-700">PDF</span>
                <span class="text-sm font-semibold text-slate-700 break-all">{{ archivo()?.name }}</span>
                <span class="text-[11px] text-slate-500">Haz clic para cambiar el archivo</span>
              } @else {
                <span class="text-sm font-semibold text-slate-700">Seleccionar imagen o PDF</span>
                <span class="text-xs text-slate-500">JPG, PNG, WEBP o PDF. Máximo 5 MB.</span>
              }
            </label>
            @if (archivoError()) {
              <p class="mt-2 m-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{{ archivoError() }}</p>
            }
            <button type="button" (click)="enviarPago()" [disabled]="submitting() || !!state()?.pago_pendiente"
              class="mt-auto inline-flex h-11 items-center justify-center rounded-xl bg-brand-600 px-6 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60">
              {{ submitting() ? 'Enviando...' : (state()?.pago_pendiente ? 'Ya tienes un pago pendiente' : 'Enviar comprobante') }}
            </button>
          </div>
        </div>
      </section>

      <section class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <h2 class="m-0 text-base font-bold text-slate-900">Historial de pagos</h2>
        @if (!pagos().length) {
          <p class="mt-3 m-0 text-sm text-slate-500">Aún no has registrado pagos.</p>
        } @else {
          <div class="mt-4 divide-y divide-slate-100">
            @for (pago of pagos(); track pago.id) {
              <div class="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p class="m-0 text-sm font-semibold text-slate-900">#{{ pago.id }} · {{ pago.plan?.nombre }} · S/ {{ pago.monto | number:'1.2-2' }}</p>
                  <p class="m-0 mt-0.5 text-xs text-slate-500">{{ pago.medio_pago }} · {{ pago.created_at | date:'dd/MM/yyyy HH:mm' }}{{ pago.referencia_externa ? ' · Ref. ' + pago.referencia_externa : '' }}</p>
                  @if (pago.notas) { <p class="m-0 mt-0.5 text-xs text-slate-500">{{ pago.notas }}</p> }
                </div>
                <span class="rounded-full px-2.5 py-1 text-xs font-semibold" [class]="pagoClass(pago.estado)">{{ pagoEstadoLabel(pago.estado) }}</span>
              </div>
            }
          </div>
        }
      </section>
    </div>
  `,
})
export class MiPlanPage {
  private readonly planApi = inject(PlanApi);
  private readonly suscripcionApi = inject(SuscripcionApi);
  private readonly suscripcionState = inject(SuscripcionStateService);

  readonly state = this.suscripcionState.state;
  readonly planes = signal<PlanResponse[]>([]);
  readonly planesLoading = signal(true);
  readonly pagos = signal<PagoSuscripcion[]>([]);
  readonly selectedPlan = signal<string | null>(null);
  readonly medioPago = signal('YAPE');
  readonly referencia = signal('');
  readonly notas = signal('');
  readonly archivo = signal<File | null>(null);
  readonly archivoPreview = signal<string | null>(null);
  readonly archivoError = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  private readonly userPickedPlan = signal(false);
  private readonly maxComprobanteBytes = 5 * 1024 * 1024;
  private readonly allowedComprobanteTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

  readonly currentPlanName = computed(() => {
    const s = this.state();
    if (!s || s.sin_suscripcion || !s.suscripcion) return 'Sin suscripción';
    if (s.suscripcion.es_prueba) return 'Prueba gratuita';
    return s.suscripcion.plan.nombre;
  });

  readonly currentPlanCodigo = computed(() => {
    const s = this.state();
    if (!s?.suscripcion || s.suscripcion.es_prueba) return null;
    return s.suscripcion.plan.codigo;
  });

  readonly estadoLabel = computed(() => {
    const estado = this.state()?.suscripcion?.estado;
    const labels: Record<string, string> = {
      PRUEBA: 'Trial',
      ACTIVA: 'Activa',
      PENDIENTE_PAGO: 'Pago pendiente',
      SUSPENDIDA: 'Suspendida',
      VENCIDA: 'Vencida',
      CANCELADA: 'Cancelada',
    };
    return estado ? labels[estado] ?? estado : 'Sin plan';
  });

  readonly estadoClass = computed(() => {
    const estado = this.state()?.suscripcion?.estado;
    if (estado === 'ACTIVA') return 'bg-emerald-100 text-emerald-800';
    if (estado === 'PRUEBA') return 'bg-blue-100 text-blue-800';
    if (estado === 'VENCIDA' || estado === 'SUSPENDIDA' || estado === 'CANCELADA') return 'bg-red-100 text-red-800';
    return 'bg-amber-100 text-amber-800';
  });

  constructor() {
    this.suscripcionState.load(true);
    this.planApi.list().pipe(finalize(() => this.planesLoading.set(false))).subscribe({
      next: (planes) => {
        const visibles = planes.filter((p) => p.codigo !== 'TRIAL');
        this.planes.set(visibles);
        this.syncSelectedPlan();
      },
      error: () => this.error.set('No se pudieron cargar los planes.'),
    });
    effect(() => {
      this.currentPlanCodigo();
      this.planes();
      this.syncSelectedPlan();
    });
    this.cargarPagos();
  }

  private syncSelectedPlan(): void {
    if (this.userPickedPlan()) return;
    const planes = this.planes();
    if (!planes.length) return;
    const actual = this.currentPlanCodigo();
    const target = (actual && planes.find((p) => p.codigo === actual))
      ?? planes.find((p) => p.codigo === 'INTERMEDIO')
      ?? planes[0];
    if (target && this.selectedPlan() !== target.codigo) this.selectedPlan.set(target.codigo);
  }

  selectPlan(codigo: string): void {
    this.userPickedPlan.set(true);
    this.selectedPlan.set(codigo);
  }

  private cargarPagos(): void {
    this.suscripcionApi.misPagos().subscribe({
      next: (pagos) => this.pagos.set(pagos),
      error: () => undefined,
    });
  }

  onMedioChange(event: Event): void {
    this.medioPago.set((event.target as HTMLSelectElement).value);
  }

  onReferenciaInput(event: Event): void {
    this.referencia.set((event.target as HTMLInputElement).value);
  }

  onNotasInput(event: Event): void {
    this.notas.set((event.target as HTMLTextAreaElement).value);
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.archivoError.set(null);

    if (!file) {
      this.clearArchivo();
      return;
    }

    const validationError = await this.validateComprobante(file);
    if (validationError) {
      this.clearArchivo();
      input.value = '';
      this.archivoError.set(validationError);
      return;
    }

    this.setArchivo(file);
  }

  enviarPago(): void {
    this.error.set(null);
    this.success.set(null);
    const plan = this.selectedPlan();
    const file = this.archivo();
    if (!plan) {
      this.error.set('Selecciona un plan.');
      return;
    }
    if (!file) {
      this.error.set('Adjunta tu comprobante de pago.');
      return;
    }
    if (this.archivoError()) {
      this.error.set(this.archivoError());
      return;
    }

    const form = new FormData();
    form.append('plan_codigo', plan);
    form.append('medio_pago', this.medioPago());
    if (this.referencia().trim()) form.append('referencia_externa', this.referencia().trim());
    if (this.notas().trim()) form.append('notas', this.notas().trim());
    form.append('voucher', file);

    this.submitting.set(true);
    this.suscripcionApi.pagar(form).pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: () => {
        this.success.set('Comprobante registrado. Te avisaremos cuando el administrador confirme el pago.');
        this.clearArchivo();
        this.referencia.set('');
        this.notas.set('');
        this.suscripcionState.refresh();
        this.cargarPagos();
      },
      error: (err) => this.error.set(this.apiError(err)),
    });
  }

  private clearArchivo(): void {
    this.archivo.set(null);
    this.archivoPreview.set(null);
  }

  private setArchivo(file: File): void {
    this.archivo.set(file);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => this.archivoPreview.set(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => this.archivoPreview.set(null);
      reader.readAsDataURL(file);
    } else {
      this.archivoPreview.set(null);
    }
  }

  private async validateComprobante(file: File): Promise<string | null> {
    if (file.size <= 0) return 'El archivo está vacío.';
    if (file.size > this.maxComprobanteBytes) return 'El comprobante no debe superar 5 MB.';

    const ext = this.fileExtension(file.name);
    const type = (file.type || '').toLowerCase();
    const allowedExt = new Set(['jpg', 'jpeg', 'png', 'webp', 'pdf']);
    if (!allowedExt.has(ext)) return 'Formato no permitido. Usa JPG, PNG, WEBP o PDF.';
    if (type && !this.allowedComprobanteTypes.has(type)) return 'Tipo de archivo no permitido.';

    const header = new Uint8Array(await file.slice(0, 8192).arrayBuffer());
    if (this.looksLikeZip(header)) return 'No se permiten archivos comprimidos o empaquetados.';

    const isPdf = ext === 'pdf' || type === 'application/pdf';
    if (isPdf) {
      if (!this.isPdfHeader(header)) return 'El PDF no es válido o está dañado.';
      const tail = new Uint8Array(await file.slice(Math.max(0, file.size - 65536)).arrayBuffer());
      const content = this.bytesToLatin1(header) + this.bytesToLatin1(tail);
      if (content.includes('/Encrypt')) return 'No se permiten PDFs cifrados o protegidos.';
      if (type && type !== 'application/pdf') return 'El archivo PDF no coincide con su tipo real.';
      return null;
    }

    const imageType = this.detectImageType(header);
    if (!imageType) return 'La imagen no es válida o está dañada.';
    const expectedByExt: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
    if (expectedByExt[ext] !== imageType) return 'La extensión no coincide con el contenido real de la imagen.';
    if (type && type !== imageType) return 'El tipo del archivo no coincide con su contenido real.';
    if (!(await this.canDecodeImage(file))) return 'No se pudo leer la imagen. Sube una imagen válida.';

    return null;
  }

  private fileExtension(name: string): string {
    const i = name.lastIndexOf('.');
    return i >= 0 ? name.slice(i + 1).toLowerCase() : '';
  }

  private bytesToLatin1(bytes: Uint8Array): string {
    let out = '';
    for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    return out;
  }

  private isPdfHeader(bytes: Uint8Array): boolean {
    return bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d;
  }

  private looksLikeZip(bytes: Uint8Array): boolean {
    return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07) && (bytes[3] === 0x04 || bytes[3] === 0x06 || bytes[3] === 0x08);
  }

  private detectImageType(bytes: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png';
    if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
    return null;
  }

  private canDecodeImage(file: File): Promise<boolean> {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img.naturalWidth > 0 && img.naturalHeight > 0); };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(false); };
      img.src = url;
    });
  }

  pagoEstadoLabel(estado: string): string {
    const labels: Record<string, string> = {
      PENDIENTE: 'Pendiente',
      CONFIRMADO: 'Confirmado',
      RECHAZADO: 'Rechazado',
      ANULADO: 'Anulado',
    };
    return labels[estado] ?? estado;
  }

  pagoClass(estado: string): string {
    if (estado === 'CONFIRMADO') return 'bg-emerald-100 text-emerald-800';
    if (estado === 'RECHAZADO' || estado === 'ANULADO') return 'bg-red-100 text-red-800';
    return 'bg-amber-100 text-amber-800';
  }

  private apiError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const msg = err.error?.message;
      if (Array.isArray(msg)) return msg.join(', ');
      if (typeof msg === 'string' && msg) return msg;
      if (err.status === 0) return 'No se pudo conectar con el servidor.';
    }
    return 'No se pudo registrar el pago.';
  }
}
