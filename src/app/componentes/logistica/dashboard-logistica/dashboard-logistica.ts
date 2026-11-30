import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../servicios/auth-service';
import { InventarioService } from '../../../servicios/inventario-service';
import { VentaService } from '../../../servicios/venta-service';
import { DespachoService } from '../../../servicios/despacho-service';
import { documentoVenta, esDeHoy, ETIQUETA_ESTADO, Venta } from '../../../modelos/venta';
import { Inventario } from '../../../modelos/inventario';
import { Despacho } from '../../../modelos/despacho';
import { StatCard } from '../../stat-card/stat-card';

@Component({
  selector: 'app-dashboard-logistica',
  imports: [RouterLink, DatePipe, DecimalPipe, StatCard],
  templateUrl: './dashboard-logistica.html',
  styleUrl: './dashboard-logistica.css',
})
export class DashboardLogistica {
  protected auth = inject(AuthService);
  private inventarioService = inject(InventarioService);
  private ventaService = inject(VentaService);
  private despachoService = inject(DespachoService);

  protected readonly documento = documentoVenta;
  protected readonly etiqueta = ETIQUETA_ESTADO;

  protected pendientes = signal<Venta[]>([]);
  private inventarios = signal<Inventario[]>([]);
  private despachos = signal<Despacho[]>([]);

  protected alertas = computed(() => this.inventarios().filter((i) => i.alertaStockMinimo));
  protected productosMinimo = computed(() => this.alertas().length);
  protected sinStock = computed(() => this.inventarios().filter((i) => Number(i.stockDisponible) <= 0).length);
  protected despachosHoy = computed(
    () => this.despachos().filter((d) => d.estado === 'CONFIRMADO' && esDeHoy(d.fechaSalida ?? d.fechaCreacion)).length,
  );

  constructor() {
    this.ventaService.pendientesDespacho().subscribe({ next: (v) => this.pendientes.set(v), error: () => this.pendientes.set([]) });
    this.inventarioService.listar(this.auth.sucursalId()).subscribe({
      next: (i) => this.inventarios.set(i.filter((x) => x.tipoArticulo === 'PRODUCTO_TERMINADO')),
      error: () => this.inventarios.set([]),
    });
    this.despachoService.listar().subscribe({ next: (d) => this.despachos.set(d), error: () => this.despachos.set([]) });
  }
}
