import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PATRON_PLACA, Transporte, TransporteGuardar } from '../../../modelos/transporte';
import { TransporteService } from '../../../servicios/transporte-service';
import { mensajeError } from '../../../servicios/errores';
import { campoInvalido, enfocarPrimerError } from '../../../servicios/formularios';
import { Aviso, AvisoComponent } from '../../aviso/aviso';

// Mantenedor de Transporte: /api/transportes
// Se registran la placa, el tipo y el estado de cada unidad; las activas se asignan a los despachos.
@Component({
  selector: 'app-mante-transporte',
  imports: [ReactiveFormsModule, AvisoComponent],
  templateUrl: './mante-transporte.html',
  styleUrl: './mante-transporte.css',
})
export class ManteTransporte {
  private transporteService = inject(TransporteService);
  private host: ElementRef<HTMLElement> = inject(ElementRef);
  private fb = inject(FormBuilder);

  protected transportes = signal<Transporte[]>([]);
  protected cargando = signal(true);
  protected errorCarga = signal('');
  protected busqueda = signal('');
  protected aviso = signal<Aviso | null>(null);
  protected guardando = signal(false);
  protected editando = signal<Transporte | null>(null);
  protected formVisible = signal(false);

  protected registros = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    return this.transportes().filter((t) => !q || `${t.placa} ${t.tipo}`.toLowerCase().includes(q));
  });

  // Mismas reglas que TransporteRequestDTO del backend
  protected form = this.fb.nonNullable.group({
    placa: ['', [Validators.required, Validators.pattern(PATRON_PLACA)]],
    tipo: ['Camión', [Validators.required, Validators.maxLength(60)]],
  });

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.transporteService.listar().subscribe({
      next: (lista) => {
        this.transportes.set(lista);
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
    this.form.reset({ placa: '', tipo: 'Camión' });
    this.abrir();
  }

  protected editar(t: Transporte): void {
    this.editando.set(t);
    this.form.reset({ placa: t.placa, tipo: t.tipo });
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
    const datos: TransporteGuardar = { placa: v.placa.trim().toUpperCase(), tipo: v.tipo.trim() };
    const actual = this.editando();
    this.guardando.set(true);
    const peticion = actual ? this.transporteService.actualizar(actual.id, datos) : this.transporteService.crear(datos);
    peticion.subscribe({
      next: (t) => {
        this.guardando.set(false);
        this.formVisible.set(false);
        this.editando.set(null);
        this.aviso.set({ tipo: 'ok', texto: `Unidad ${t.placa} ${actual ? 'actualizada' : 'registrada'} correctamente.` });
        this.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
      },
    });
  }

  // Las unidades no se eliminan: se desactivan y dejan de ofrecerse en los despachos
  protected desactivar(t: Transporte): void {
    if (!confirm(`¿Desactivar la unidad ${t.placa}?`)) return;
    this.transporteService.desactivar(t.id).subscribe({
      next: () => {
        this.aviso.set({ tipo: 'ok', texto: `Unidad ${t.placa} desactivada.` });
        this.cargar();
      },
      error: (e) => this.aviso.set({ tipo: 'error', texto: mensajeError(e) }),
    });
  }

  private abrir(): void {
    this.aviso.set(null);
    this.formVisible.set(true);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('#t-placa')?.focus());
  }
}
