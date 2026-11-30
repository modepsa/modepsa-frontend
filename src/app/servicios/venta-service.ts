import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api';
import { NuevaVenta, Venta } from '../modelos/venta';

// Facturación: /api/ventas
// Al registrar, el backend reserva el stock en la misma transacción (409 si no alcanza).
@Injectable({
  providedIn: 'root',
})
export class VentaService {
  private http = inject(HttpClient);
  private url = `${API_URL}/ventas`;

  // Ventas de la sucursal del vendedor
  listar(): Observable<Venta[]> {
    return this.http.get<Venta[]>(this.url);
  }

  registrar(venta: NuevaVenta): Observable<Venta> {
    return this.http.post<Venta>(this.url, venta);
  }

  // Ventas con unidades por despachar (las ve el almacenero)
  pendientesDespacho(): Observable<Venta[]> {
    return this.http.get<Venta[]>(`${this.url}/pendientes-despacho`);
  }
}
