import { Component, computed, inject, signal } from '@angular/core';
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

  private todos = signal<ProductoConStock[]>([]);
  protected cargando = signal(true);
  protected errorCarga = signal('');
  protected termino = signal('');
  protected soloConStock = signal(false);

  protected productos = computed(() => {
    const q = this.termino().toLowerCase();
    return this.todos()
      .filter((p) => !q || `${p.codigo} ${p.nombre}`.toLowerCase().includes(q))
      .filter((p) => !this.soloConStock() || p.stockDisponible > 0);
  });

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.productoService.listarConStock(this.auth.sucursalId()).subscribe({
      next: (lista) => {
        this.todos.set(lista);
        this.cargando.set(false);
      },
      error: (e) => {
        this.errorCarga.set(mensajeError(e));
        this.cargando.set(false);
      },
    });
  }

  protected alEscribir(evento: Event): void {
    this.termino.set((evento.target as HTMLInputElement).value.trim());
  }
}
