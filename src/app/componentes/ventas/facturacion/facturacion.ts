import { Component, computed, effect, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ClienteService } from '../../../servicios/cliente-service';
import { ProductoService } from '../../../servicios/producto-service';
import { VentaService } from '../../../servicios/venta-service';
import { AuthService } from '../../../servicios/auth-service';
import { mensajeError } from '../../../servicios/errores';
import { Cliente, nombreCliente } from '../../../modelos/cliente';
import { ProductoConStock } from '../../../modelos/producto';
import { documentoVenta, IGV, METODOS_PAGO, MetodoPago, TipoComprobante } from '../../../modelos/venta';
import { Aviso, AvisoComponent } from '../../aviso/aviso';
import { StockPill } from '../../stock-pill/stock-pill';

interface Linea {
  productoId: number;
  cantidad: number;
}

interface Borrador {
  tipo: TipoComprobante;
  metodoPago: MetodoPago;
  documento: string;
  lineas: Linea[];
}

const CLAVE_BORRADOR = 'modepsa.borrador-venta';

// Facturación de boletas y facturas: POST /api/ventas
// El backend reserva el stock en la misma transacción y responde 409 si no alcanza.
@Component({
  selector: 'app-facturacion',
  imports: [CurrencyPipe, DatePipe, RouterLink, AvisoComponent, StockPill],
  templateUrl: './facturacion.html',
  styleUrl: './facturacion.css',
})
export class Facturacion {
  private clienteService = inject(ClienteService);
  private productoService = inject(ProductoService);
  private ventaService = inject(VentaService);
  private auth = inject(AuthService);

  protected readonly metodosPago = METODOS_PAGO;
  // El comprobante se emite con la fecha del día
  protected readonly fechaEmision = new Date();
  protected readonly nombre = nombreCliente;

  // Datos cargados del backend
  protected productos = signal<ProductoConStock[]>([]);
  private clientes = signal<Cliente[]>([]);
  protected cargando = signal(true);

  // Encabezado
  protected tipo = signal<TipoComprobante>('BOLETA');
  protected metodoPago = signal<MetodoPago>('EFECTIVO');

  // Cliente
  protected documento = signal('');
  protected cliente = signal<Cliente | null>(null);
  protected clienteNoEncontrado = signal(false);

  // Productos
  protected productoSeleccionado = signal<number | null>(null);
  protected cantidad = signal(1);
  protected lineas = signal<Linea[]>([]);

  protected aviso = signal<Aviso | null>(null);
  protected guardando = signal(false);

  protected detalle = computed(() =>
    this.lineas()
      .map((l) => ({ l, p: this.buscarProducto(l.productoId) }))
      .filter((x): x is { l: Linea; p: ProductoConStock } => !!x.p)
      .map(({ l, p }) => ({ ...l, producto: p, subtotal: redondear(l.cantidad * p.precioUnitario), excede: l.cantidad > p.stockDisponible })),
  );
  // Los precios incluyen IGV: el desglose es informativo
  protected total = computed(() => redondear(this.detalle().reduce((s, d) => s + d.subtotal, 0)));
  protected subtotal = computed(() => redondear(this.total() / (1 + IGV)));
  protected igv = computed(() => redondear(this.total() - this.subtotal()));

  protected seleccionado = computed(() => {
    const id = this.productoSeleccionado();
    return id === null ? undefined : this.buscarProducto(id);
  });
  // Disponible descontando lo que ya está en el detalle de esta venta
  protected disponibleSeleccionado = computed(() => {
    const p = this.seleccionado();
    if (!p) return 0;
    const enDetalle = this.lineas().find((l) => l.productoId === p.id)?.cantidad ?? 0;
    return p.stockDisponible - enDetalle;
  });

  protected facturaSinRuc = computed(() => this.tipo() === 'FACTURA' && this.cliente()?.tipoDocumento === 'DNI');

  protected puedeEmitir = computed(
    () => !!this.cliente() && !this.facturaSinRuc() && this.lineas().length > 0 && this.detalle().every((d) => !d.excede) && !this.guardando(),
  );

  constructor() {
    const documentoUrl = inject(ActivatedRoute).snapshot.queryParamMap.get('documento');
    const borrador = leerBorrador();
    if (borrador) {
      this.tipo.set(borrador.tipo);
      this.metodoPago.set(borrador.metodoPago);
      this.lineas.set(borrador.lineas);
      this.documento.set(borrador.documento);
      if (borrador.lineas.length || borrador.documento) {
        this.aviso.set({ tipo: 'info', texto: 'Se recuperó la venta que estaba en curso.' });
      }
    }
    if (documentoUrl) this.documento.set(documentoUrl);
    this.cargar();

    // Conserva el formulario en el navegador ante cortes de conexión
    effect(() => {
      guardarBorrador({ tipo: this.tipo(), metodoPago: this.metodoPago(), documento: this.documento(), lineas: this.lineas() });
    });
  }

  // Carga productos con stock de la sucursal y clientes activos
  private cargar(): void {
    this.cargando.set(true);
    this.productoService.listarConStock({ sucursalId: this.auth.sucursalId() }).subscribe({
      next: (lista) => {
        this.productos.set(lista);
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
      },
    });
    this.clienteService.listar().subscribe({
      next: (lista) => {
        this.clientes.set(lista);
        if (this.documento()) this.buscarCliente();
      },
      error: (e) => this.aviso.set({ tipo: 'error', texto: mensajeError(e) }),
    });
  }

  private buscarProducto(id: number): ProductoConStock | undefined {
    return this.productos().find((p) => p.id === id);
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected cambiarTipo(tipo: TipoComprobante): void {
    this.tipo.set(tipo);
  }

  protected buscarCliente(): void {
    const doc = this.documento().trim();
    this.cliente.set(null);
    this.clienteNoEncontrado.set(false);
    if (!/^(\d{8}|\d{11})$/.test(doc)) {
      this.aviso.set({ tipo: 'warn', texto: 'Ingrese un DNI de 8 dígitos o un RUC de 11 dígitos.' });
      return;
    }
    const c = this.clientes().find((x) => x.numeroDocumento === doc);
    if (!c) {
      this.clienteNoEncontrado.set(true);
      return;
    }
    this.cliente.set(c);
    // Sugerir el comprobante según el documento del cliente
    this.tipo.set(c.tipoDocumento === 'RUC' ? 'FACTURA' : 'BOLETA');
    if (this.aviso()?.tipo !== 'info') this.aviso.set(null);
  }

  protected agregar(): void {
    const p = this.seleccionado();
    const cantidad = Math.floor(this.cantidad());
    if (!p) {
      this.aviso.set({ tipo: 'warn', texto: 'Seleccione un producto.' });
      return;
    }
    if (!cantidad || cantidad < 1) {
      this.aviso.set({ tipo: 'warn', texto: 'La cantidad debe ser mayor a cero.' });
      return;
    }
    // No se permite facturar más de lo disponible
    if (cantidad > this.disponibleSeleccionado()) {
      this.aviso.set({ tipo: 'error', texto: `Stock insuficiente para ${p.codigo}: solo quedan ${Math.max(0, this.disponibleSeleccionado())} ${p.unidadMedida} disponibles. Ajuste la cantidad.` });
      return;
    }
    this.lineas.update((lista) => {
      const existe = lista.find((l) => l.productoId === p.id);
      return existe
        ? lista.map((l) => (l.productoId === p.id ? { ...l, cantidad: l.cantidad + cantidad } : l))
        : [...lista, { productoId: p.id, cantidad }];
    });
    this.aviso.set(null);
    this.productoSeleccionado.set(null);
    this.cantidad.set(1);
  }

  protected quitar(productoId: number): void {
    this.lineas.update((lista) => lista.filter((l) => l.productoId !== productoId));
  }

  protected emitir(): void {
    const cliente = this.cliente();
    if (!cliente || !this.puedeEmitir()) return;
    this.guardando.set(true);
    this.ventaService
      .registrar({
        clienteId: cliente.id,
        tipoComprobante: this.tipo(),
        metodoPago: this.metodoPago(),
        detalles: this.detalle().map((d) => ({ articuloId: d.productoId, cantidad: d.cantidad })),
      })
      .subscribe({
        next: (venta) => {
          this.guardando.set(false);
          this.aviso.set({
            tipo: 'ok',
            texto: `Se emitió la ${venta.tipoComprobante.toLowerCase()} ${documentoVenta(venta)} por S/ ${Number(venta.total).toFixed(2)}. Las unidades quedaron reservadas para el despacho.`,
          });
          this.limpiar(false);
          this.cargar(); // refresca el stock disponible
        },
        error: (e) => {
          this.guardando.set(false);
          this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
        },
      });
  }

  protected limpiar(borrarAviso = true): void {
    this.lineas.set([]);
    this.documento.set('');
    this.cliente.set(null);
    this.clienteNoEncontrado.set(false);
    this.productoSeleccionado.set(null);
    this.cantidad.set(1);
    if (borrarAviso) this.aviso.set(null);
  }
}

function redondear(n: number): number {
  return Math.round(n * 100) / 100;
}

function leerBorrador(): Borrador | null {
  try {
    const texto = localStorage.getItem(CLAVE_BORRADOR);
    return texto ? (JSON.parse(texto) as Borrador) : null;
  } catch {
    return null;
  }
}

function guardarBorrador(b: Borrador): void {
  try {
    if (b.lineas.length || b.documento) localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(b));
    else localStorage.removeItem(CLAVE_BORRADOR);
  } catch {
    // sin almacenamiento disponible
  }
}
