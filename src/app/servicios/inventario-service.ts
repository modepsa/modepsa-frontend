import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api';
import { FiltroInventario, Inventario, NuevoMovimiento } from '../modelos/inventario';

// Stock por sucursal y alertas de stock mínimo: /api/inventarios
@Injectable({
  providedIn: 'root',
})
export class InventarioService {
  private http = inject(HttpClient);
  private url = `${API_URL}/inventarios`;

  // Solo envía los filtros que tienen valor
  listar(filtro: FiltroInventario = {}): Observable<Inventario[]> {
    let params = new HttpParams();
    if (filtro.sucursalId) params = params.set('sucursalId', filtro.sucursalId);
    if (filtro.articuloId) params = params.set('articuloId', filtro.articuloId);
    if (filtro.tipo) params = params.set('tipo', filtro.tipo);
    const q = filtro.q?.trim();
    if (q) params = params.set('q', q);
    return this.http.get<Inventario[]>(this.url, { params });
  }

  // Abre el inventario de un producto en la sucursal, con su stock inicial
  crear(datos: { sucursalId: number; articuloId: number; stockFisico: number; stockMinimo: number }): Observable<Inventario> {
    return this.http.post<Inventario>(this.url, datos);
  }

  actualizarStockMinimo(id: number, stockMinimo: number): Observable<Inventario> {
    return this.http.put<Inventario>(`${this.url}/${id}/stock-minimo`, { stockMinimo });
  }

  // ENTRADA suma al stock físico, AJUSTE_SALIDA resta
  registrarMovimiento(id: number, movimiento: NuevoMovimiento): Observable<unknown> {
    return this.http.post(`${this.url}/${id}/movimientos`, movimiento);
  }
}
