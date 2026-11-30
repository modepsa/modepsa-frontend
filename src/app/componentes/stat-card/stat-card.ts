import { Component, input } from '@angular/core';

// Tarjeta de indicador para los dashboards
@Component({
  selector: 'app-stat-card',
  imports: [],
  templateUrl: './stat-card.html',
  styleUrl: './stat-card.css',
})
export class StatCard {
  titulo = input.required<string>();
  valor = input.required<string | number>();
  icono = input<string>('bi-bar-chart');
  tono = input<'primary' | 'ok' | 'no' | 'warn'>('primary');
  detalle = input<string>('');
}
