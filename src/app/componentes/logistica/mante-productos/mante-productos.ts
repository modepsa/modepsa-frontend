import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Producto, ProductoGuardar } from '../../../modelos/producto';
import { ProductoService } from '../../../servicios/producto-service';
import { mensajeError } from '../../../servicios/errores';
import { campoInvalido, enfocarPrimerError } from '../../../servicios/formularios';
import { Aviso, AvisoComponent } from '../../aviso/aviso';

// Mantenedor de Productos terminados: /api/productos
// El stock y el stock mínimo se registran en Gestionar Inventario (por sucursal).
@Component({
  selector: 'app-mante-productos',
  imports: [ReactiveFormsModule, CurrencyPipe, AvisoComponent],
  templateUrl: './mante-productos.html',
  styleUrl: './mante-productos.css',
})
export class ManteProductos {
  private productoService = inject(ProductoService);
  private host: ElementRef<HTMLElement> = inject(ElementRef);
  private fb = inject(FormBuilder);

  protected productos = signal<Producto[]>([]);
  protected cargando = signal(true);
  protected errorCarga = signal('');
  protected busqueda = signal('');
  protected aviso = signal<Aviso | null>(null);
  protected guardando = signal(false);
  protected editando = signal<Producto | null>(null);
  protected formVisible = signal(false);

  protected registros = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    return this.productos().filter((p) => !q || `${p.codigo} ${p.nombre}`.toLowerCase().includes(q));
  });

  // Mismas reglas que ArticuloRequestDTO del backend
  protected form = this.fb.nonNullable.group({
    codigo: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9._-]{1,30}$/)]],
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    descripcion: ['', Validators.maxLength(500)],
    unidadMedida: ['UND', Validators.required],
    precioUnitario: [0, [Validators.required, Validators.min(0.01)]],
  });

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.productoService.listar().subscribe({
      next: (lista) => {
        this.productos.set(lista);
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

  protected nuevo(): void {
    this.editando.set(null);
    this.form.reset({ unidadMedida: 'UND', precioUnitario: 0 });
    this.abrir();
  }

  protected editar(p: Producto): void {
    this.editando.set(p);
    this.form.reset({ codigo: p.codigo, nombre: p.nombre, descripcion: p.descripcion ?? '', unidadMedida: p.unidadMedida, precioUnitario: Number(p.precioUnitario) });
    this.abrir();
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
    const datos: ProductoGuardar = {
      codigo: v.codigo.trim().toUpperCase(),
      nombre: v.nombre.trim(),
      descripcion: v.descripcion.trim() || null,
      unidadMedida: v.unidadMedida,
      precioUnitario: v.precioUnitario,
    };
    const actual = this.editando();
    this.guardando.set(true);
    const peticion = actual ? this.productoService.actualizar(actual.id, datos) : this.productoService.crear(datos);
    peticion.subscribe({
      next: (p) => {
        this.guardando.set(false);
        this.formVisible.set(false);
        this.editando.set(null);
        this.aviso.set({
          tipo: 'ok',
          texto: actual
            ? `${p.codigo} · ${p.nombre} actualizado correctamente.`
            : `${p.codigo} · ${p.nombre} registrado. Registre su stock en Gestionar Inventario.`,
        });
        this.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
      },
    });
  }

  // Los registros no se eliminan: se desactivan para conservar el historial
  protected desactivar(p: Producto): void {
    if (!confirm(`¿Desactivar el producto ${p.codigo} · ${p.nombre}?`)) return;
    this.productoService.desactivar(p.id).subscribe({
      next: () => {
        this.aviso.set({ tipo: 'ok', texto: `${p.codigo} desactivado.` });
        this.cargar();
      },
      error: (e) => this.aviso.set({ tipo: 'error', texto: mensajeError(e) }),
    });
  }

  private abrir(): void {
    this.aviso.set(null);
    this.formVisible.set(true);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('#pr-codigo')?.focus());
  }
}
