import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
}

type Step = 1 | 2 | 3 | 4;

interface Plan {
  id: string;
  nombre: string;
  precio: string;
  descripcion: string;
  features: string[];
  destacado?: boolean;
}

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.page.html',
  host: { class: 'block w-full max-w-[760px]' },
})
export class RegisterPage {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly step = signal<Step>(1);
  readonly submitting = signal(false);
  readonly showPassword = signal(false);
  readonly selectedPlan = signal<string>('profesional');

  readonly planes: Plan[] = [
    { id: 'basico', nombre: 'Básico', precio: 'S/ 29', descripcion: 'Para empezar', features: ['1 usuario', '100 comprobantes', 'Soporte email'] },
    { id: 'profesional', nombre: 'Profesional', precio: 'S/ 59', descripcion: 'Más vendido', features: ['5 usuarios', 'Comprobantes ilimitados', 'Reportes'], destacado: true },
    { id: 'empresa', nombre: 'Empresa', precio: 'S/ 99', descripcion: 'A medida', features: ['Usuarios ilimitados', 'Multi-sucursal', 'Soporte prioritario'] },
  ];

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
    nombre_comercial: [''],
    direccion: ['', [Validators.required, Validators.maxLength(255)]],
  });

  readonly branchForm = this.fb.nonNullable.group({
    nombre: ['Sucursal principal', [Validators.required, Validators.maxLength(150)]],
    codigo: ['0001', [Validators.required, Validators.maxLength(20)]],
    direccion: ['', [Validators.required, Validators.maxLength(255)]],
    ubigeo: ['', [Validators.pattern(/^\d{6}$/)]],
  });

  next(): void {
    const current = this.step();
    if (current === 1 && this.accountForm.invalid) { this.accountForm.markAllAsTouched(); return; }
    if (current === 2 && this.companyForm.invalid) { this.companyForm.markAllAsTouched(); return; }
    if (current === 3 && this.branchForm.invalid) { this.branchForm.markAllAsTouched(); return; }
    if (current < 4) this.step.set((current + 1) as Step);
  }

  prev(): void {
    const current = this.step();
    if (current > 1) this.step.set((current - 1) as Step);
  }

  goTo(step: Step): void {
    if (step < this.step()) this.step.set(step);
  }

  submit(): void {
    if (!this.selectedPlan()) return;
    this.submitting.set(true);
    setTimeout(() => {
      this.submitting.set(false);
      void this.router.navigate(['/auth/login']);
    }, 700);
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
}
