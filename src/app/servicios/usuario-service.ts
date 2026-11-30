import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api';
import { Usuario, UsuarioGuardar } from '../modelos/usuario';

@Injectable({
  providedIn: 'root',
})
export class UsuarioService {
  private http = inject(HttpClient);
  private url = `${API_URL}/usuarios`;

  listar(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.url);
  }

  crear(usuario: UsuarioGuardar): Observable<Usuario> {
    return this.http.post<Usuario>(this.url, usuario);
  }

  // Si password va vacío, el backend conserva la contraseña actual
  actualizar(id: number, usuario: UsuarioGuardar): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.url}/${id}`, usuario);
  }

  // El backend no borra: desactiva la cuenta
  desactivar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
