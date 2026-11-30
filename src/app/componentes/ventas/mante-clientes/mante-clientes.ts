import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Cliente, ClienteGuardar, nombreCliente, TipoDocumento } from '../../../modelos/cliente';
import { ClienteService } from '../../../servicios/cliente-service';
import { mensajeError } from '../../../servicios/errores';
import { campoInvalido, enfocarPrimerError } from '../../../servicios/formularios';
import { Aviso, AvisoComponent } from '../../aviso/aviso';

// Mantenedor de Clientes: /api/clientes
@Component({
  selector: 'app-mante-clientes',
  imports: [ReactiveFormsModule, AvisoComponent],
  templateUrl: './mante-clientes.html',
  styleUrl: './mante-clientes.css',
})
export class ManteClientes {
  private clienteService = inject(ClienteService);
  private host: ElementRef<HTMLElement> = inject(ElementRef);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  // Si se llega desde Facturación (?documento=...&volver=facturacion), al guardar se regresa a la venta
  private params = inject(ActivatedRoute).snapshot.queryParamMap;
  protected volverAFacturacion = this.params.get('volver') === 'facturacion';

  protected readonly nombre = nombreCliente;
  protected clientes = signal<Cliente[]>([]);
  protected cargando = signal(true);
  protected errorCarga = signal('');
  protected busqueda = signal('');
  protected aviso = signal<Aviso | null>(null);
  protected guardando = signal(false);
  protected editando = signal<Cliente | null>(null);
  protected formVisible = signal(false);

  protected filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    return this.clientes().filter((c) => !q || `${c.numeroDocumento} ${nombreCliente(c)} ${c.correo ?? ''}`.toLowerCase().includes(q));
  });

  // Mismas reglas que ClienteRequestDTO: DNI = 8 dígitos + nombres y apellidos; RUC = 11 dígitos + razón social
  protected form = this.fb.nonNullable.group({
    tipoDocumento: ['DNI' as TipoDocumento, Validators.required],
    numeroDocumento: [''],
    nombres: ['', Validators.maxLength(50)],
    apellidos: ['', Validators.maxLength(50)],
    razonSocial: ['', Validators.maxLength(150)],
    direccion: ['', Validators.maxLength(200)],
    celular: ['', Validators.pattern(/^\d{7,9}$/)],
    correo: ['', [Validators.email, Validators.maxLength(70)]],
  }, { validators: (g) => this.validarSegunTipo(g) });

  private tipo = toSignal(this.form.controls.tipoDocumento.valueChanges, { initialValue: this.form.controls.tipoDocumento.value });
  protected esRuc = computed(() => this.tipo() === 'RUC');
  protected largoDocumento = computed(() => (this.esRuc() ? 11 : 8));

  constructor() {
    this.cargar();
    const documento = this.params.get('documento');
    if (documento) {
      this.nuevo();
      this.form.patchValue({ tipoDocumento: documento.length === 11 ? 'RUC' : 'DNI', numeroDocumento: documento });
    }
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.clienteService.listar().subscribe({
      next: (lista) => {
        this.clientes.set(lista);
        this.cargando.set(false);
      },
      error: (e) => {
        this.errorCarga.set(mensajeError(e));
        this.cargando.set(false);
      },
    });
  }

  // Validación en tiempo real según el tipo de documento
  private validarSegunTipo(g: AbstractControl): ValidationErrors | null {
    const ruc = g.get('tipoDocumento')?.value === 'RUC';
    const doc = g.get('numeroDocumento')!;
    const numero = String(doc.value ?? '').trim();
    if (!numero) doc.setErrors({ required: true });
    else if (!new RegExp(`^\\d{${ruc ? 11 : 8}}$`).test(numero)) doc.setErrors({ digitos: true });
    else if (this.clientes?.().some((c) => c.numeroDocumento === numero && c.tipoDocumento === g.get('tipoDocumento')?.value && c.id !== this.editando?.()?.id)) doc.setErrors({ duplicado: true });
    else doc.setErrors(null);

    const requerido = (campo: string, exigir: boolean) => {
      const c = g.get(campo)!;
      const vacio = !String(c.value ?? '').trim();
      const otros = { ...(c.errors ?? {}) };
      delete otros['required'];
      if (exigir && vacio) otros['required'] = true;
      c.setErrors(Object.keys(otros).length ? otros : null);
    };
    requerido('nombres', !ruc);
    requerido('apellidos', !ruc);
    requerido('razonSocial', ruc);
    return null;
  }

  protected invalido(campo: string): boolean {
    return campoInvalido(this.form, campo);
  }

  protected errorDocumento(): string {
    const e = this.form.controls.numeroDocumento.errors;
    if (!e) return '';
    if (e['required']) return 'Ingrese el número de documento.';
    if (e['digitos']) return `El ${this.tipo()} debe tener ${this.largoDocumento()} dígitos.`;
    if (e['duplicado']) return 'Este documento ya está registrado. Búsquelo en la lista.';
    return '';
  }

  protected nuevo(): void {
    this.editando.set(null);
    this.form.reset({ tipoDocumento: 'DNI' });
    this.abrir();
  }

  protected editar(c: Cliente): void {
    this.editando.set(c);
    this.form.reset({
      tipoDocumento: c.tipoDocumento,
      numeroDocumento: c.numeroDocumento,
      nombres: c.nombres ?? '',
      apellidos: c.apellidos ?? '',
      razonSocial: c.razonSocial ?? '',
      direccion: c.direccion ?? '',
      celular: c.celular ?? '',
      correo: c.correo ?? '',
    });
    this.abrir();
  }

  protected cancelar(): void {
    this.formVisible.set(false);
    this.editando.set(null);
  }

  protected guardar(): void {
    this.form.updateValueAndValidity();
    if (this.form.invalid) {
      enfocarPrimerError(this.form, this.host.nativeElement);
      return;
    }
    const v = this.form.getRawValue();
    const ruc = v.tipoDocumento === 'RUC';
    const texto = (s: string) => s.trim() || null;
    const datos: ClienteGuardar = {
      tipoDocumento: v.tipoDocumento,
      numeroDocumento: v.numeroDocumento.trim(),
      nombres: ruc ? null : texto(v.nombres),
      apellidos: ruc ? null : texto(v.apellidos),
      razonSocial: ruc ? texto(v.razonSocial) : null,
      direccion: texto(v.direccion),
      celular: texto(v.celular),
      correo: texto(v.correo),
    };
    const actual = this.editando();
    this.guardando.set(true);
    const peticion = actual ? this.clienteService.actualizar(actual.id, datos) : this.clienteService.crear(datos);
    peticion.subscribe({
      next: (c) => {
        this.guardando.set(false);
        this.formVisible.set(false);
        this.editando.set(null);
        if (this.volverAFacturacion && !actual) {
          this.router.navigate(['/ventas/facturacion'], { queryParams: { documento: c.numeroDocumento } });
          return;
        }
        this.aviso.set({ tipo: 'ok', texto: `Cliente ${nombreCliente(c)} ${actual ? 'actualizado' : 'registrado'} correctamente.` });
        this.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
      },
    });
  }

  // Los clientes no se eliminan: se desactivan y dejan de aparecer en la lista
  protected desactivar(c: Cliente): void {
    if (!confirm(`¿Desactivar al cliente ${nombreCliente(c)}?`)) return;
    this.clienteService.desactivar(c.id).subscribe({
      next: () => {
        this.aviso.set({ tipo: 'ok', texto: `Cliente ${nombreCliente(c)} desactivado.` });
        this.cargar();
      },
      error: (e) => this.aviso.set({ tipo: 'error', texto: mensajeError(e) }),
    });
  }

  private abrir(): void {
    this.aviso.set(null);
    this.formVisible.set(true);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('#c-documento')?.focus());
  }
}
