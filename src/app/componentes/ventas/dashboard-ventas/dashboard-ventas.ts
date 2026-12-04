import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { VentaService } from '../../../servicios/venta-service';
import { AuthService } from '../../../servicios/auth-service';
import { documentoVenta, esDeHoy, esPendiente, ETIQUETA_ESTADO, Venta } from '../../../modelos/venta';
import { StatCard } from '../../stat-card/stat-card';

// Dashboard de Ventas: ventas del día y pedidos pendientes
@Component({
  selector: 'app-dashboard-ventas',
  imports: [RouterLink, CurrencyPipe, DatePipe, StatCard],
  templateUrl: './dashboard-ventas.html',
  styleUrl: './dashboard-ventas.css',
})
export class DashboardVentas {
  protected auth = inject(AuthService);
  private ventaService = inject(VentaService);

  protected readonly documento = documentoVenta;
  protected readonly etiqueta = ETIQUETA_ESTADO;

  private ventas = signal<Venta[]>([]);

  protected ventasHoy = computed(() => this.ventas().filter((v) => esDeHoy(v.fechaHora)));
  protected montoHoy = computed(() => this.ventasHoy().reduce((s, v) => s + Number(v.total), 0));
  protected pendientes = computed(() => this.ventas().filter(esPendiente));
  // El backend ya devuelve las ventas de la más reciente a la más antigua
  protected ultimas = computed(() => this.ventas().slice(0, 6));

  constructor() {
    this.ventaService.listar().subscribe({ next: (v) => this.ventas.set(v), error: () => this.ventas.set([]) });
  }
}
