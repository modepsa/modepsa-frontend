import { Component, computed, input, output } from '@angular/core';

export interface Aviso {
  tipo: 'ok' | 'error' | 'info' | 'warn';
  texto: string;
}

// Alerta que combina texto, color e ícono 
@Component({
  selector: 'app-aviso',
  imports: [],
  templateUrl: './aviso.html',
  styleUrl: './aviso.css',
})
export class AvisoComponent {
  aviso = input.required<Aviso>();
  cerrable = input(true);
  cerrar = output<void>();

  protected clase = computed(() => {
    const mapa = { ok: 'alert-success', error: 'alert-danger', info: 'alert-primary', warn: 'alert-warning' };
    return mapa[this.aviso().tipo];
  });

  protected icono = computed(() => {
    const mapa = { ok: 'bi-check-circle-fill', error: 'bi-x-octagon-fill', info: 'bi-info-circle-fill', warn: 'bi-exclamation-triangle-fill' };
    return mapa[this.aviso().tipo];
  });
}
