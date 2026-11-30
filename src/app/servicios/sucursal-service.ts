import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api';
import { Sucursal } from '../modelos/sucursal';

// Sucursales activas: /api/sucursales (se usan al asignar la sucursal de un usuario)
@Injectable({
  providedIn: 'root',
})
export class SucursalService {
  private http = inject(HttpClient);

  listar(): Observable<Sucursal[]> {
    return this.http.get<Sucursal[]>(`${API_URL}/sucursales`);
  }
}
