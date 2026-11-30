import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';

// Validador: exactamente N dígitos (DNI = 8, RUC = 11)
export function digitos(cantidad: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = String(control.value ?? '').trim();
    if (!valor) return null; // "required" se valida aparte
    return new RegExp(`^\\d{${cantidad}}$`).test(valor) ? null : { digitos: { cantidad } };
  };
}

// Marca los campos y mueve el foco al primer campo con error 
export function enfocarPrimerError(form: FormGroup, host: HTMLElement): void {
  form.markAllAsTouched();
  setTimeout(() => {
    const campo = host.querySelector<HTMLElement>('.ng-invalid[formControlName], .ng-invalid [formControlName].ng-invalid');
    campo?.focus();
  });
}

export function campoInvalido(form: FormGroup, nombre: string): boolean {
  const c = form.get(nombre);
  return !!c && c.invalid && (c.touched || c.dirty);
}
