import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { VentaService } from '../../../servicios/venta-service';
import { ProductoService } from '../../../servicios/producto-service';
import { AuthService } from '../../../servicios/auth-service';
import { documentoVenta, esDeHoy, esPendiente, ETIQUETA_ESTADO, Venta } from '../../../modelos/venta';
import { ProductoConStock } from '../../../modelos/producto';
import { StatCard } from '../../stat-card/stat-card';
import { StockPill } from '../../stock-pill/stock-pill';

// Dashboard de Ventas: indicadores principales en tarjetas
@Component({
  selector: 'app-dashboard-ventas',
  imports: [RouterLink, CurrencyPipe, DatePipe, StatCard, StockPill],
  templateUrl: './dashboard-ventas.html',
  styleUrl: './dashboard-ventas.css',
})
export class DashboardVentas {
  protected auth = inject(AuthService);
  private ventaService = inject(VentaService);
  private productoService = inject(ProductoService);

  protected readonly documento = documentoVenta;
  protected readonly etiqueta = ETIQUETA_ESTADO;

  private ventas = signal<Venta[]>([]);
  private productos = signal<ProductoConStock[]>([]);

  protected ventasHoy = computed(() => this.ventas().filter((v) => esDeHoy(v.fechaHora)));
  protected montoHoy = computed(() => this.ventasHoy().reduce((s, v) => s + Number(v.total), 0));
  protected pendientes = computed(() => this.ventas().filter(esPendiente));
  protected sinStock = computed(() => this.productos().filter((p) => p.stockDisponible <= 0).length);
  // El backend ya devuelve las ventas de la más reciente a la más antigua
  protected ultimas = computed(() => this.ventas().slice(0, 6));
  protected bajoStock = computed(() => this.productos().filter((p) => p.stockDisponible <= p.stockMinimo).slice(0, 5));

  constructor() {
    this.ventaService.listar().subscribe({ next: (v) => this.ventas.set(v), error: () => this.ventas.set([]) });
    this.productoService.listarConStock({ sucursalId: this.auth.sucursalId() }).subscribe({
      next: (p) => this.productos.set(p),
      error: () => this.productos.set([]),
    });
  }
}
