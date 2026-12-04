import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { InventarioService } from '../../../servicios/inventario-service';
import { ProductoService } from '../../../servicios/producto-service';
import { AuthService } from '../../../servicios/auth-service';
import { mensajeError } from '../../../servicios/errores';
import { FiltroInventario, Inventario, TipoMovimiento } from '../../../modelos/inventario';
import { Producto } from '../../../modelos/producto';
import { StockPill } from '../../stock-pill/stock-pill';
import { Aviso, AvisoComponent } from '../../aviso/aviso';

type Accion = 'movimiento' | 'minimo';

@Component({
  selector: 'app-gestionar-inventario',
  imports: [DecimalPipe, StockPill, AvisoComponent],
  templateUrl: './gestionar-inventario.html',
  styleUrl: './gestionar-inventario.css',
})
export class GestionarInventario {
  private inventarioService = inject(InventarioService);
  private productoService = inject(ProductoService);
  private auth = inject(AuthService);

  protected sucursal = computed(() => this.auth.sesion()?.sucursal ?? '');
  private registros = signal<Inventario[]>([]);
  protected resultados = signal<Inventario[]>([]);
  private productos = signal<Producto[]>([]);
  protected termino = signal('');
  protected borrador = signal('');
  protected cargando = signal(true);
  protected guardando = signal(false);
  protected aviso = signal<Aviso | null>(null);

  // Alertas de reposición: disponible <= stock mínimo (lo calcula el backend)
  protected alertas = computed(() => this.registros().filter((i) => i.alertaStockMinimo));
  // Productos que todavía no tienen inventario en la sucursal
  protected sinInventario = computed(() => {
    const conInventario = new Set(this.registros().map((i) => i.articuloId));
    return this.productos().filter((p) => !conInventario.has(p.id));
  });

  // Formulario "Abrir inventario"
  protected nuevoProducto = signal<number | null>(null);
  protected nuevoStock = signal(0);
  protected nuevoMinimo = signal(0);

  // Acción en línea sobre una fila (sin ventanas emergentes)
  protected seleccion = signal<{ inventario: Inventario; accion: Accion } | null>(null);
  protected tipoMovimiento = signal<TipoMovimiento>('ENTRADA');
  protected cantidad = signal(1);
  protected motivo = signal('');
  protected minimo = signal(0);

  constructor() {
    this.cargar();
  }

  private filtro(): FiltroInventario {
    return { sucursalId: this.auth.sucursalId(), tipo: 'PRODUCTO_TERMINADO' };
  }

  protected cargar(): void {
    this.cargando.set(true);
    forkJoin([this.inventarioService.listar(this.filtro()), this.productoService.listar()]).subscribe({
      next: ([inventarios, productos]) => {
        this.registros.set(inventarios);
        this.productos.set(productos);
        this.buscar();
      },
      error: (e) => {
        this.cargando.set(false);
        this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
      },
    });
  }

  protected alBuscar(): void {
    this.termino.set(this.borrador().trim());
    this.cargando.set(true);
    this.buscar();
  }

  private buscar(): void {
    if (!this.termino()) {
      this.resultados.set(this.registros());
      this.cargando.set(false);
      return;
    }
    this.inventarioService.listar({ ...this.filtro(), q: this.termino() }).subscribe({
      next: (lista) => {
        this.resultados.set(lista);
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
      },
    });
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected abrirInventario(): void {
    const articuloId = this.nuevoProducto();
    const sucursalId = this.auth.sucursalId();
    if (!articuloId || !sucursalId) {
      this.aviso.set({ tipo: 'warn', texto: 'Seleccione un producto.' });
      return;
    }
    if (this.nuevoStock() < 0 || this.nuevoMinimo() < 0) {
      this.aviso.set({ tipo: 'warn', texto: 'El stock no puede ser negativo.' });
      return;
    }
    this.guardando.set(true);
    this.inventarioService.crear({ sucursalId, articuloId, stockFisico: this.nuevoStock(), stockMinimo: this.nuevoMinimo() }).subscribe({
      next: (i) => {
        this.guardando.set(false);
        this.aviso.set({ tipo: 'ok', texto: `Se registró el inventario de ${i.codigoArticulo} con ${i.stockFisico} ${i.unidadMedida}.` });
        this.nuevoProducto.set(null);
        this.nuevoStock.set(0);
        this.nuevoMinimo.set(0);
        this.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
      },
    });
  }

  protected seleccionar(inventario: Inventario, accion: Accion): void {
    this.seleccion.set({ inventario, accion });
    this.tipoMovimiento.set('ENTRADA');
    this.cantidad.set(1);
    this.motivo.set('');
    this.minimo.set(Number(inventario.stockMinimo));
    this.aviso.set(null);
  }

  protected guardarAccion(): void {
    const sel = this.seleccion();
    if (!sel) return;
    const { inventario, accion } = sel;

    if (accion === 'movimiento' && (this.cantidad() <= 0 || !this.motivo().trim())) {
      this.aviso.set({ tipo: 'warn', texto: 'Ingrese una cantidad mayor a cero y el motivo del movimiento.' });
      return;
    }
    if (accion === 'minimo' && this.minimo() < 0) {
      this.aviso.set({ tipo: 'warn', texto: 'El stock mínimo no puede ser negativo.' });
      return;
    }

    const peticion = accion === 'movimiento'
      ? this.inventarioService.registrarMovimiento(inventario.id, { tipo: this.tipoMovimiento(), cantidad: this.cantidad(), motivo: this.motivo().trim() })
      : this.inventarioService.actualizarStockMinimo(inventario.id, this.minimo());

    this.guardando.set(true);
    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.seleccion.set(null);
        this.aviso.set({
          tipo: 'ok',
          texto: accion === 'movimiento'
            ? `Se registró la ${this.tipoMovimiento() === 'ENTRADA' ? 'entrada' : 'salida'} de ${this.cantidad()} ${inventario.unidadMedida} de ${inventario.codigoArticulo}.`
            : `Stock mínimo de ${inventario.codigoArticulo} actualizado a ${this.minimo()}.`,
        });
        this.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.aviso.set({ tipo: 'error', texto: mensajeError(e) });
      },
    });
  }
}
