import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { CiaApi } from '../../../core/auth/cia.api';
import { PlanApi, PlanResponse } from '../../../core/auth/plan.api';
import { ConsultaApi } from '../../../core/consulta/consulta.api';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
}

type Step = 1 | 2 | 3 | 4;



@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.page.html',
  host: { class: 'block w-full max-w-[780px]' },
})
export class RegisterPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly ciaApi = inject(CiaApi);
  private readonly planApi = inject(PlanApi);
  private readonly consultaApi = inject(ConsultaApi);
  private readonly router = inject(Router);

  readonly onboarding = this.auth.needsOnboarding();
  readonly step = signal<Step>(this.onboarding ? 2 : 1);
  readonly companyStep = signal<1 | 2>(1);
  readonly submitting = signal(false);
  readonly showPassword = signal(false);
  readonly error = signal<string | null>(this.onboarding ? 'Debes registrar tu empresa para continuar.' : null);
  readonly selectedPlan = signal<string | null>(null);
  readonly logoPreview = signal<string | null>(null);
  readonly logoFile = signal<File | null>(null);
  readonly planes = signal<PlanResponse[]>([]);
  readonly planesLoading = signal(true);
  readonly consultandoRuc = signal(false);
  readonly rucError = signal('');
  readonly rucMsg = signal('');

  constructor() {
    this.planApi.list().pipe(finalize(() => this.planesLoading.set(false))).subscribe({
      next: (planes) => {
        const visibles = planes.filter((p) => p.codigo !== 'TRIAL');
        this.planes.set(visibles);
        const recomendado = visibles.find((p) => p.codigo === 'INTERMEDIO') ?? visibles[0];
        if (recomendado) this.selectedPlan.set(recomendado.id);
      },
      error: () => this.planes.set([]),
    });
  }

  readonly accountForm = this.fb.nonNullable.group(
    {
      nombre: ['', [Validators.required, Validators.maxLength(150)]],
      apellido_paterno: ['', [Validators.required, Validators.maxLength(150)]],
      apellido_materno: ['', [Validators.required, Validators.maxLength(150)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
      acepta_terminos: [false, [Validators.requiredTrue]],
    },
    { validators: passwordsMatch },
  );

  readonly companyForm = this.fb.nonNullable.group({
    ruc: ['', [Validators.required, Validators.pattern(/^\d{11}$/)]],
    razon_social: ['', [Validators.required, Validators.maxLength(250)]],
    nombre_comercial: ['', [Validators.maxLength(250)]],
    logo_url: ['', [Validators.maxLength(255)]],
    ubigeo: ['', [Validators.pattern(/^\d{6}$/)]],
    direccion: ['', [Validators.required, Validators.maxLength(255)]],
    usuario_sol: ['', [Validators.required, Validators.maxLength(100)]],
    clave_sol_encriptada: ['', [Validators.required]],
    sunat_client_id: ['', [Validators.required, Validators.maxLength(250)]],
    sunat_client_secret_enc: ['', [Validators.required]],
    emite_igv: [true],
    cuenta_detraccion: ['', [Validators.required, Validators.maxLength(100)]],
    limite_retencion: [700, [Validators.required, Validators.min(0)]],
  });

  readonly branchForm = this.fb.nonNullable.group({
    nombre: ['Sucursal principal', [Validators.required, Validators.maxLength(150)]],
    codigo: ['0001', [Validators.maxLength(20)]],
    direccion: ['', [Validators.required, Validators.maxLength(255)]],
    ubigeo: ['', [Validators.pattern(/^\d{6}$/)]],
    cod_local: ['0000', [Validators.pattern(/^\d{4}$/)]],
  });

  onLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { this.error.set('El logo debe ser una imagen.'); return; }
    if (file.size > 2 * 1024 * 1024) { this.error.set('El logo no debe superar 2MB.'); return; }
    this.error.set(null);
    this.logoFile.set(file);
    const reader = new FileReader();
    reader.onload = () => this.logoPreview.set(reader.result as string);
    reader.readAsDataURL(file);
    input.value = '';
  }

  removeLogo(): void {
    this.logoFile.set(null);
    this.logoPreview.set(null);
    this.companyForm.controls.logo_url.setValue('');
  }

  onRucInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const clean = (input.value || '').replace(/\D/g, '').slice(0, 11);
    this.companyForm.controls.ruc.setValue(clean);
    this.rucError.set('');
    this.rucMsg.set('');
  }

  consultarRuc(): void {
    const ruc = (this.companyForm.controls.ruc.value || '').trim();
    if (!/^\d{11}$/.test(ruc)) { this.rucError.set('Ingresa un RUC de 11 dígitos.'); this.rucMsg.set(''); return; }
    this.consultandoRuc.set(true); this.rucError.set(''); this.rucMsg.set('');
    this.consultaApi.consultarRuc(ruc).subscribe({
      next: (res) => {
        this.companyForm.patchValue({
          ruc: res.ruc || ruc,
          razon_social: res.razon_social || this.companyForm.controls.razon_social.value,
          direccion: res.direccion || this.companyForm.controls.direccion.value,
          ubigeo: res.ubigeo || this.companyForm.controls.ubigeo.value,
        });
        this.consultandoRuc.set(false);
        this.rucMsg.set(res.es_baja ? `Encontrado (estado: ${res.estado || 'BAJA'})` : `Encontrado: ${res.condicion || res.estado || 'ACTIVO'}`);
      },
      error: (err) => {
        this.consultandoRuc.set(false);
        this.rucError.set(this.apiError(err, 'No se pudo consultar el RUC.'));
      },
    });
  }

  next(): void {
    const current = this.step();
    if (current === 1 && this.accountForm.invalid) {
      this.accountForm.markAllAsTouched();
      this.error.set('Completa los campos obligatorios de la cuenta.');
      return;
    }
    if (current === 2) {
      if (this.companyStep() === 1) {
        const fields = ['ruc', 'razon_social', 'nombre_comercial', 'logo_url', 'ubigeo', 'direccion'] as const;
        fields.forEach((f) => this.companyForm.controls[f].markAsTouched());
        if (fields.some((f) => this.companyForm.controls[f].invalid)) {
          this.error.set('Completa los campos obligatorios de la empresa.');
          return;
        }
        this.error.set(null);
        this.companyStep.set(2);
        return;
      }
      if (this.companyForm.invalid) {
        this.companyForm.markAllAsTouched();
        this.error.set('Completa los campos obligatorios de configuración SUNAT.');
        return;
      }
    }
    if (current === 3 && this.branchForm.invalid) {
      this.branchForm.markAllAsTouched();
      this.error.set('Completa los campos obligatorios de la sucursal.');
      return;
    }
    this.error.set(null);
    if (current < 4) this.step.set((current + 1) as Step);
  }

  prev(): void {
    const current = this.step();
    if (current === 2 && this.companyStep() === 2) { this.companyStep.set(1); return; }
    if (this.onboarding && current <= 2) return;
    if (current > 1) this.step.set((current - 1) as Step);
  }

  logout(): void {
    this.auth.logout();
  }

  goTo(step: Step): void {
    if (this.onboarding && step === 1) return;
    if (step < this.step()) this.step.set(step);
  }

  submit(): void {
    this.error.set(null);
    if (!this.onboarding && this.accountForm.invalid) {
      this.accountForm.markAllAsTouched();
      this.step.set(1);
      this.error.set('Completa los campos obligatorios de la cuenta.');
      return;
    }
    if (this.companyForm.invalid) {
      this.companyForm.markAllAsTouched();
      this.step.set(2);
      const fiscal = ['ruc', 'razon_social', 'nombre_comercial', 'logo_url', 'ubigeo', 'direccion'] as const;
      this.companyStep.set(fiscal.some((f) => this.companyForm.controls[f].invalid) ? 1 : 2);
      this.error.set('Completa los campos obligatorios de la empresa.');
      return;
    }
    if (this.branchForm.invalid) {
      this.branchForm.markAllAsTouched();
      this.step.set(3);
      this.error.set('Completa los campos obligatorios de la sucursal.');
      return;
    }

    const company = this.companyForm.getRawValue();
    if (this.onboarding) {
      this.uploadLogoThenCreateCompany(company);
      return;
    }

    const account = this.accountForm.getRawValue();
    this.submitting.set(true);

    this.auth.register({
      nombre: account.nombre,
      apellido_paterno: account.apellido_paterno,
      apellido_materno: account.apellido_materno,
      email: account.email,
      password: account.password,
      acepta_terminos: account.acepta_terminos,
    }).pipe(
      finalize(() => this.submitting.set(false)),
    ).subscribe({
      next: () => this.uploadLogoThenCreateCompany(company),
      error: (err) => this.error.set(this.apiError(err, 'No se pudo crear la cuenta.')),
    });
  }

  private uploadLogoThenCreateCompany(company: ReturnType<typeof this.companyForm.getRawValue>): void {
    const file = this.logoFile();
    if (!file) { this.createCompany(company); return; }
    this.submitting.set(true);
    this.ciaApi.uploadLogo(file).pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: (res) => {
        this.companyForm.controls.logo_url.setValue(res.url);
        this.createCompany({ ...company, logo_url: res.url });
      },
      error: (err) => this.error.set(this.apiError(err, 'No se pudo subir el logo.')),
    });
  }

  private createCompany(company: ReturnType<typeof this.companyForm.getRawValue>): void {
    const branch = this.branchForm.getRawValue();
    this.submitting.set(true);
    this.ciaApi.create({
      ruc: company.ruc,
      razon_social: company.razon_social,
      nombre_comercial: company.nombre_comercial || undefined,
      logo_url: company.logo_url || undefined,
      ubigeo: company.ubigeo || undefined,
      direccion: company.direccion,
      usuario_sol: company.usuario_sol || undefined,
      clave_sol_encriptada: company.clave_sol_encriptada || undefined,
      sunat_client_id: company.sunat_client_id || undefined,
      sunat_client_secret_enc: company.sunat_client_secret_enc || undefined,
      emite_igv: company.emite_igv,
      cuenta_detraccion: company.cuenta_detraccion || undefined,
      limite_retencion: company.limite_retencion,
      sucursal: {
        nombre: branch.nombre,
        codigo: branch.codigo || undefined,
        direccion: branch.direccion,
        ubigeo: branch.ubigeo || undefined,
        cod_local: branch.cod_local || undefined,
      },
    }).pipe(
      finalize(() => this.submitting.set(false)),
    ).subscribe({
      next: (res) => {
        this.auth.handleAuthSuccess(res);
        void this.router.navigate(['/dashboard']);
      },
      error: (err) => this.error.set(this.apiError(err, this.onboarding ? 'No se pudo crear la empresa.' : 'Cuenta creada, pero no se pudo crear la empresa. Inicia sesión para completar el registro.')),
    });
  }

  private apiError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const msg = err.error?.message;
      if (Array.isArray(msg)) return msg.join(', ');
      if (typeof msg === 'string' && msg && !msg.toLowerCase().includes('json.parse') && !msg.toLowerCase().includes('unexpected token')) return msg;
      if (err.status === 401) return 'El servicio de consulta RUC requiere sesión iniciada.';
      if (err.status === 404) return 'Servicio de consulta RUC no disponible en el backend.';
      if (err.status === 0) return 'No se pudo conectar con el servidor (reinicia ng serve).';
      if (typeof err.error === 'string' && err.error.trim() && !err.error.trim().startsWith('{') && !err.error.trim().startsWith('<')) return err.error.slice(0, 120);
      if (err.status) return fallback + ' (HTTP ' + err.status + ')';
    }
    return fallback;
  }

  accountError(name: keyof typeof this.accountForm.controls, error: string): boolean {
    const c = this.accountForm.controls[name];
    return c.touched && c.hasError(error);
  }
  companyError(name: keyof typeof this.companyForm.controls, error: string): boolean {
    const c = this.companyForm.controls[name];
    return c.touched && c.hasError(error);
  }
  branchError(name: keyof typeof this.branchForm.controls, error: string): boolean {
    const c = this.branchForm.controls[name];
    return c.touched && c.hasError(error);
  }
  get passwordMismatch(): boolean {
    return this.accountForm.touched && this.accountForm.hasError('passwordMismatch');
  }

  planPrice(plan: PlanResponse): string {
    const n = Number(plan.precio);
    return `S/ ${Number.isFinite(n) ? n.toFixed(0) : plan.precio}`;
  }

  planFeatures(plan: PlanResponse): string[] {
    const features: string[] = [];
    features.push(plan.max_usuarios ? `${plan.max_usuarios} usuarios` : 'Usuarios ilimitados');
    features.push(plan.max_cias ? `${plan.max_cias} empresa${plan.max_cias > 1 ? 's' : ''}` : 'Empresas ilimitadas');
    features.push(plan.max_sucursales ? `${plan.max_sucursales} sucursal${plan.max_sucursales > 1 ? 'es' : ''}` : 'Sucursales ilimitadas');
    features.push(plan.max_docs_ilimitado ? 'Comprobantes ilimitados' : `${plan.max_docs_mes ?? 0} comprobantes/mes`);
    if (plan.incluye_busquedas) features.push('Búsquedas incluidas');
    return features;
  }
}
