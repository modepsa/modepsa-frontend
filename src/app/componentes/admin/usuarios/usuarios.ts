import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { ESTADOS, Estado, Rol, ROLES, Usuario, UsuarioGuardar } from '../../../modelos/usuario';
import { Sucursal } from '../../../modelos/sucursal';
import { UsuarioService } from '../../../servicios/usuario-service';
import { SucursalService } from '../../../servicios/sucursal-service';
import { AuthService } from '../../../servicios/auth-service';
import { mensajeError } from '../../../servicios/errores';
import { campoInvalido, enfocarPrimerError } from '../../../servicios/formularios';
import { Aviso, AvisoComponent } from '../../aviso/aviso';

@Component({
  selector: 'app-usuarios',
  imports: [ReactiveFormsModule, AvisoComponent],
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.css',
})
export class Usuarios {
  private usuarioService = inject(UsuarioService);
  private sucursalService = inject(SucursalService);
  private auth = inject(AuthService);
  private host: ElementRef<HTMLElement> = inject(ElementRef);
  private fb = inject(FormBuilder);

  protected readonly roles = ROLES;
  protected readonly estados = ESTADOS;

  protected usuarios = signal<Usuario[]>([]);
  protected sucursales = signal<Sucursal[]>([]);
  protected cargando = signal(false);
  protected errorCarga = signal('');
  protected guardando = signal(false);
  protected aviso = signal<Aviso | null>(null);

  protected formVisible = signal(false);
  protected editando = signal<Usuario | null>(null);
  protected verPassword = signal(false);

  protected busqueda = signal('');
  protected filtroRol = signal<Rol | ''>('');

  protected filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const rol = this.filtroRol();
    return this.usuarios().filter(
      (u) =>
        (!rol || u.rol === rol) &&
        (!q || `${u.nombres} ${u.apellidos} ${u.correo} ${u.dni ?? ''}`.toLowerCase().includes(q)),
    );
  });

  protected form = this.fb.group({
    nombres: ['', [Validators.required, Validators.maxLength(100)]],
    apellidos: ['', [Validators.required, Validators.maxLength(100)]],
    edad: [null as number | null, [Validators.required, Validators.min(18), Validators.max(100)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    celular: ['', [Validators.pattern(/^9\d{8}$/)]],
    dni: ['', [Validators.required, Validators.pattern(/^(\d{8}|\d{11})$/)]],
    sucursalId: [null as number | null, Validators.required],
    rol: ['VENDEDOR' as Rol, Validators.required],
    estado: ['ACTIVO' as Estado, Validators.required],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  constructor() {
    this.cargar();
    this.sucursalService.listar().subscribe({
      next: (lista) => this.sucursales.set(lista),
      error: () => this.sucursales.set([]),
    });
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.usuarioService.listar().subscribe({
      next: (lista) => {
        this.usuarios.set(lista);
        this.cargando.set(false);
      },
      error: (e) => {
        this.errorCarga.set(mensajeError(e));
        this.cargando.set(false);
      },
    });
  }

  protected invalido(campo: string): boolean {
    return campoInvalido(this.form, campo);
  }

  protected esCuentaPropia(u: Usuario): boolean {
    return this.auth.sesion()?.id === u.id;
  }

  protected nuevo(): void {
    this.editando.set(null);
    this.form.reset({ rol: 'VENDEDOR', estado: 'ACTIVO', edad: null, sucursalId: this.sucursales()[0]?.id ?? null });
    this.form.controls.password.setValidators([Validators.required, Validators.minLength(8), Validators.maxLength(72)]);
    this.form.controls.password.updateValueAndValidity();
    this.abrirFormulario();
  }

  protected editar(u: Usuario): void {
    this.editando.set(u);
    this.form.reset({
      nombres: u.nombres,
      apellidos: u.apellidos,
      edad: u.edad,
      correo: u.correo,
      celular: u.celular ?? '',
      dni: u.dni ?? '',
      sucursalId: u.sucursalId,
      rol: u.rol,
      estado: u.estado,
      password: '',
    });
    // Al editar, la contraseña es opcional: si se deja vacía se conserva la actual
    this.form.controls.password.setValidators([Validators.minLength(8), Validators.maxLength(72)]);
    this.form.controls.password.updateValueAndValidity();
    this.abrirFormulario();
  }

  protected cancelar(): void {
    this.formVisible.set(false);
    this.editando.set(null);
  }

  protected guardar(): void {
    if (this.form.invalid) {
      enfocarPrimerError(this.form, this.host.nativeElement);
      return;
    }
    const v = this.form.getRawValue();
    const actual = this.editando();
    const usuario: UsuarioGuardar = {
      nombres: v.nombres!.trim(),
      apellidos: v.apellidos!.trim(),
      edad: v.edad,
      correo: v.correo!.trim().toLowerCase(),
      celular: v.celular?.trim() || null,
      dni: v.dni!.trim(),
      sucursalId: Number(v.sucursalId),
      rol: v.rol!,
      estado: v.estado!,
      password: v.password || null,
    };

    this.guardando.set(true);
    const peticion = actual ? this.usuarioService.actualizar(actual.id, usuario) : this.usuarioService.crear(usuario);

    peticion.subscribe({
      next: (guardado) => {
        this.guardando.set(false);
        this.formVisible.set(false);
        this.editando.set(null);
        this.aviso.set({ tipo: 'ok', texto: actual ? `Se actualizó el usuario ${guardado.correo}.` : `Se registró el usuario ${guardado.correo} con el rol ${guardado.rol}.` });
        this.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
      },
    });
  }

  // Desactivar conserva el historial: una cuenta INACTIVO no puede iniciar sesión.
  // Desactivar = DELETE en el backend; activar = PUT con estado ACTIVO (sin cambiar la contraseña).
  protected cambiarEstado(u: Usuario): void {
    const activar = u.estado === 'INACTIVO';
    const peticion: Observable<unknown> = activar
      ? this.usuarioService.actualizar(u.id, { ...u, estado: 'ACTIVO', password: null })
      : this.usuarioService.desactivar(u.id);
    peticion.subscribe({
      next: () => {
        this.aviso.set({ tipo: 'ok', texto: `La cuenta ${u.correo} quedó ${activar ? 'activa' : 'desactivada'}.` });
        this.cargar();
      },
      error: (e) => this.aviso.set({ tipo: 'error', texto: mensajeError(e) }),
    });
  }

  private abrirFormulario(): void {
    this.aviso.set(null);
    this.verPassword.set(false);
    this.formVisible.set(true);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('#u-nombres')?.focus());
  }
}
