import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../servicios/auth-service';
import { campoInvalido, enfocarPrimerError } from '../../servicios/formularios';
import { Aviso, AvisoComponent } from '../aviso/aviso';

const CLAVE_RECORDAR = 'modepsa.correo';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, AvisoComponent],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private host: ElementRef<HTMLElement> = inject(ElementRef);

  protected form = inject(FormBuilder).nonNullable.group({
    correo: [leerCorreo(), [Validators.required, Validators.email]],
    password: ['', Validators.required],
    recordar: [leerCorreo() !== ''],
  });

  protected cargando = signal(false);
  protected verPassword = signal(false);
  protected aviso = signal<Aviso | null>(avisoInicial(inject(ActivatedRoute).snapshot.queryParamMap.get('motivo')));

  protected invalido(campo: string): boolean {
    return campoInvalido(this.form, campo);
  }

  protected ingresar(): void {
    if (this.form.invalid) {
      enfocarPrimerError(this.form, this.host.nativeElement);
      return;
    }
    const { correo, password, recordar } = this.form.getRawValue();
    this.cargando.set(true);
    this.aviso.set(null);
    this.auth.login(correo, password).subscribe({
      next: (sesion) => {
        guardarCorreo(recordar ? correo : '');
        this.router.navigateByUrl(this.auth.rutaInicio(sesion.rol));
      },
      error: (e: Error) => {
        this.cargando.set(false);
        this.aviso.set({ tipo: 'error', texto: e.message });
        this.form.controls.password.reset();
        setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('#password')?.focus());
      },
    });
  }
}

function avisoInicial(motivo: string | null): Aviso | null {
  if (motivo === 'inactividad') return { tipo: 'info', texto: 'Su sesión se cerró tras 15 minutos de inactividad. Ingrese nuevamente.' };
  if (motivo === 'expirada') return { tipo: 'info', texto: 'Su sesión expiró. Ingrese nuevamente.' };
  return null;
}

function leerCorreo(): string {
  try {
    return localStorage.getItem(CLAVE_RECORDAR) ?? '';
  } catch {
    return '';
  }
}

function guardarCorreo(correo: string): void {
  try {
    if (correo) localStorage.setItem(CLAVE_RECORDAR, correo);
    else localStorage.removeItem(CLAVE_RECORDAR);
  } catch {
    // sin almacenamiento disponible
  }
}
