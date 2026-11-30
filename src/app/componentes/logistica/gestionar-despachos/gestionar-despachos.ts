import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { VentaService } from '../../../servicios/venta-service';
import { DespachoService } from '../../../servicios/despacho-service';
import { TransporteService } from '../../../servicios/transporte-service';
import { mensajeError } from '../../../servicios/errores';
import { documentoVenta, ETIQUETA_ESTADO, Venta } from '../../../modelos/venta';
import { Despacho } from '../../../modelos/despacho';
import { Transporte } from '../../../modelos/transporte';
import { Aviso, AvisoComponent } from '../../aviso/aviso';

type Paso = 1 | 2 | 3;

// Gestionar despachos: flujo lineal de tres pasos, sin ventanas emergentes.
// Al confirmar, el backend descuenta el stock físico, libera la reserva y la venta pasa a "Despachada".
@Component({
  selector: 'app-gestionar-despachos',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, AvisoComponent],
  templateUrl: './gestionar-despachos.html',
  styleUrl: './gestionar-despachos.css',
})
export class GestionarDespachos {
  private ventaService = inject(VentaService);
  private despachoService = inject(DespachoService);
  private transporteService = inject(TransporteService);

  protected readonly documento = documentoVenta;
  protected readonly etiqueta = ETIQUETA_ESTADO;
  protected readonly pasos = [
    { n: 1 as Paso, texto: 'Selección' },
    { n: 2 as Paso, texto: 'Cantidad' },
    { n: 3 as Paso, texto: 'Confirmación' },
  ];

  // Datos del backend
  private ventasPendientes = signal<Venta[]>([]);
  protected transportes = signal<Transporte[]>([]);
  protected despachos = signal<Despacho[]>([]);
  protected cargando = signal(true);

  // Estado del flujo
  protected paso = signal<Paso>(1);
  protected busqueda = signal('');
  protected venta = signal<Venta | null>(null);
  protected cantidades = signal<Record<number, number>>({}); // detalleVentaId → cantidad
  protected transporteId = signal<number | null>(null);
  protected fechaSalida = signal(hoy());
  protected aviso = signal<Aviso | null>(null);
  protected guardando = signal(false);

  protected pendientes = computed(() => {
    const q = this.busqueda().trim().toUpperCase();
    return this.ventasPendientes().filter(
      (v) => !q || documentoVenta(v).includes(q) || v.clienteDocumento.includes(q) || v.clienteNombre.toUpperCase().includes(q),
    );
  });

  protected lineas = computed(() => {
    const v = this.venta();
    if (!v) return [];
    return v.detalles
      .filter((d) => Number(d.cantidadPendienteDespacho) > 0)
      .map((d) => ({ ...d, pendiente: Number(d.cantidadPendienteDespacho), aDespachar: this.cantidades()[d.id] ?? 0 }));
  });

  protected cantidadesValidas = computed(() => {
    const l = this.lineas();
    return l.some((x) => x.aDespachar > 0) && l.every((x) => x.aDespachar >= 0 && x.aDespachar <= x.pendiente);
  });

  protected transporteSeleccionado = computed(() => this.transportes().find((t) => t.id === this.transporteId()));

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.ventaService.pendientesDespacho().subscribe({
      next: (lista) => {
        this.ventasPendientes.set(lista);
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
      },
    });
    // Solo unidades activas
    this.transporteService.listar().subscribe({ next: (t) => this.transportes.set(t), error: () => this.transportes.set([]) });
    this.despachoService.listar().subscribe({ next: (d) => this.despachos.set(d), error: () => this.despachos.set([]) });
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  // Paso 1 → 2: por defecto se propone despachar todo lo pendiente
  protected seleccionar(v: Venta): void {
    this.venta.set(v);
    const iniciales: Record<number, number> = {};
    for (const d of v.detalles) iniciales[d.id] = Number(d.cantidadPendienteDespacho);
    this.cantidades.set(iniciales);
    this.aviso.set(null);
    this.paso.set(2);
  }

  protected cambiarCantidad(detalleId: number, evento: Event): void {
    const n = Math.max(0, Math.floor(+this.valor(evento) || 0));
    this.cantidades.update((c) => ({ ...c, [detalleId]: n }));
  }

  // Paso 2 → 3
  protected aConfirmacion(): void {
    if (!this.cantidadesValidas()) {
      this.aviso.set({ tipo: 'warn', texto: 'Revise las cantidades: indique al menos una y no supere lo pendiente.' });
      return;
    }
    this.aviso.set(null);
    this.paso.set(3);
  }

  protected atras(): void {
    this.aviso.set(null);
    this.paso.update((p) => (p > 1 ? ((p - 1) as Paso) : p));
  }

  // Paso 3: registra y confirma el despacho en el backend
  protected confirmar(): void {
    const v = this.venta();
    const transporteId = this.transporteId();
    if (!v) return;
    if (!transporteId) {
      this.aviso.set({ tipo: 'warn', texto: 'Seleccione la unidad de transporte.' });
      setTimeout(() => document.getElementById('d-transporte')?.focus());
      return;
    }
    if (!this.fechaSalida()) {
      this.aviso.set({ tipo: 'warn', texto: 'Indique la fecha de salida.' });
      return;
    }
    const detalles = this.lineas()
      .filter((l) => l.aDespachar > 0)
      .map((l) => ({ detalleVentaId: l.id, cantidad: l.aDespachar }));

    this.guardando.set(true);
    this.despachoService
      .registrar({ ventaId: v.id, transporteId, fechaSalida: new Date(`${this.fechaSalida()}T08:00:00`).toISOString(), detalles })
      .subscribe({
        next: (d) => {
          this.guardando.set(false);
          const completo = this.lineas().every((l) => l.aDespachar >= l.pendiente);
          this.aviso.set({
            tipo: 'ok',
            texto: `Despacho de ${documentoVenta(v)} registrado con la unidad ${d.transportePlaca}. El stock se descontó y el pedido quedó en estado "${completo ? 'Despachada' : 'Despacho parcial'}".`,
          });
          this.reiniciar();
          this.cargar();
        },
        error: (e) => {
          this.guardando.set(false);
          this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
        },
      });
  }

  private reiniciar(): void {
    this.paso.set(1);
    this.venta.set(null);
    this.cantidades.set({});
    this.transporteId.set(null);
    this.fechaSalida.set(hoy());
  }
}

function hoy(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
