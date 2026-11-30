import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api';
import { Transporte, TransporteGuardar } from '../modelos/transporte';

// Mantenedor de transporte: /api/transportes
@Injectable({
  providedIn: 'root',
})
export class TransporteService {
  private http = inject(HttpClient);
  private url = `${API_URL}/transportes`;

  // El backend devuelve solo las unidades activas
  listar(): Observable<Transporte[]> {
    return this.http.get<Transporte[]>(this.url);
  }

  crear(transporte: TransporteGuardar): Observable<Transporte> {
    return this.http.post<Transporte>(this.url, transporte);
  }

  actualizar(id: number, transporte: TransporteGuardar): Observable<Transporte> {
    return this.http.put<Transporte>(`${this.url}/${id}`, transporte);
  }

  desactivar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
