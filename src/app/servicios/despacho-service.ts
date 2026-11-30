import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, Observable, switchMap, throwError } from 'rxjs';
import { API_URL } from '../api';
import { Despacho, NuevoDespacho } from '../modelos/despacho';

// Gestionar despachos: /api/despachos
@Injectable({
  providedIn: 'root',
})
export class DespachoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/despachos`;

  listar(): Observable<Despacho[]> {
    return this.http.get<Despacho[]>(this.url);
  }

  // Paso 3 "Confirmación": se crea el despacho y se confirma en seguida.
  // Al confirmar, el backend descuenta el stock físico, libera la reserva y actualiza el estado de la venta.
  // Si la confirmación falla, se cancela el despacho para no dejar unidades asignadas.
  registrar(datos: NuevoDespacho): Observable<Despacho> {
    return this.http.post<Despacho>(this.url, datos).pipe(
      switchMap((creado) =>
        this.http.post<Despacho>(`${this.url}/${creado.id}/confirmar`, {}).pipe(
          catchError((error) =>
            this.http.post(`${this.url}/${creado.id}/cancelar`, {}).pipe(
              catchError(() => throwError(() => error)),
              switchMap(() => throwError(() => error)),
            ),
          ),
        ),
      ),
    );
  }
}
