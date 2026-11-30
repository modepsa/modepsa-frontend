import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, map, Observable } from 'rxjs';
import { API_URL } from '../api';
import { combinarStock, Producto, ProductoConStock, ProductoGuardar } from '../modelos/producto';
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

  // Productos con el stock disponible en la sucursal indicada (consulta de productos y facturación)
  listarConStock(sucursalId: number | null): Observable<ProductoConStock[]> {
    return forkJoin([this.listar(), this.inventarioService.listar(sucursalId)]).pipe(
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
