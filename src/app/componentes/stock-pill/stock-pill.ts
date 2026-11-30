import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-stock-pill',
  imports: [],
  templateUrl: './stock-pill.html',
  styleUrl: './stock-pill.css',
})
export class StockPill {
  disponible = input.required<number>();
  minimo = input<number>(0);
  unidad = input<string>('');

  protected nivel = computed(() => {
    if (this.disponible() <= 0) return 'no';
    if (this.disponible() <= this.minimo()) return 'warn';
    return 'ok';
  });

  protected texto = computed(() => {
    const cantidad = `${this.disponible().toLocaleString('es-PE')} ${this.unidad()}`.trim();
    switch (this.nivel()) {
      case 'no':
        return 'Sin stock';
      case 'warn':
        return `Stock mínimo · ${cantidad}`;
      default:
        return `Disponible · ${cantidad}`;
    }
  });
}
