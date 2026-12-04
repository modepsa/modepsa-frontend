import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, map, Observable } from 'rxjs';
import { API_URL } from '../api';
import { combinarStock, Producto, ProductoConStock, ProductoGuardar } from '../modelos/producto';
import { FiltroInventario } from '../modelos/inventario';
import { InventarioService } from './inventario-service';

// Mantenedor de productos terminados: /api/productos
@Injectable({
  providedIn: 'root',
})
export class ProductoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/productos`;
  private inventarioService = inject(InventarioService);

  // El backend devuelve solo los productos activos
  listar(): Observable<Producto[]> {
    return this.http.get<Producto[]>(this.url);
  }

  // Productos con stock; el backend aplica los filtros
  listarConStock(filtro: FiltroInventario = {}): Observable<ProductoConStock[]> {
    const inventarios = this.inventarioService.listar({ ...filtro, tipo: 'PRODUCTO_TERMINADO' });
    return forkJoin([this.listar(), inventarios]).pipe(
      map(([productos, inventarios]) => combinarStock(productos, inventarios)),
    );
  }

  crear(producto: ProductoGuardar): Observable<Producto> {
    return this.http.post<Producto>(this.url, producto);
  }

  actualizar(id: number, producto: ProductoGuardar): Observable<Producto> {
    return this.http.put<Producto>(`${this.url}/${id}`, producto);
  }

  desactivar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
