import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api';
import { Inventario, NuevoMovimiento } from '../modelos/inventario';

// Stock por sucursal y alertas de stock mínimo: /api/inventarios
@Injectable({
  providedIn: 'root',
})
export class InventarioService {
  private http = inject(HttpClient);
  private url = `${API_URL}/inventarios`;

  listar(sucursalId?: number | null): Observable<Inventario[]> {
    let params = new HttpParams();
    if (sucursalId) params = params.set('sucursalId', sucursalId);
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
