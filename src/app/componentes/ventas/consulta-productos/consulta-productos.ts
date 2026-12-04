import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ProductoService } from '../../../servicios/producto-service';
import { AuthService } from '../../../servicios/auth-service';
import { mensajeError } from '../../../servicios/errores';
import { ProductoConStock } from '../../../modelos/producto';
import { StockPill } from '../../stock-pill/stock-pill';
import { AvisoComponent } from '../../aviso/aviso';

// Consulta de productos con stock en tiempo real
// Disponible = stock físico - unidades vendidas pendientes de despacho (lo calcula el backend)
@Component({
  selector: 'app-consulta-productos',
  imports: [StockPill, CurrencyPipe, DecimalPipe, AvisoComponent],
  templateUrl: './consulta-productos.html',
  styleUrl: './consulta-productos.css',
})
export class ConsultaProductos {
  private productoService = inject(ProductoService);
  private auth = inject(AuthService);

  protected productos = signal<ProductoConStock[]>([]);
  protected cargando = signal(true);
  protected errorCarga = signal('');
  protected termino = signal('');
  protected borrador = signal('');

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.productoService.listarConStock({ sucursalId: this.auth.sucursalId(), q: this.termino() }).subscribe({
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

  protected alEscribir(evento: Event): void {
    this.borrador.set((evento.target as HTMLInputElement).value);
  }

  // La búsqueda la hace el backend
  protected alBuscar(): void {
    this.termino.set(this.borrador().trim());
    this.cargar();
  }
}
