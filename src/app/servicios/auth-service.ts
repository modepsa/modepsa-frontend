import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, map, Observable, tap, throwError } from 'rxjs';
import { API_URL } from '../api';
import { Sesion } from '../modelos/sesion';
import { Rol, Usuario } from '../modelos/usuario';

const CLAVE_SESION = 'modepsa.sesion';
const MINUTOS_INACTIVIDAD = 15; // igual a la duración del token del backend

// Respuesta de POST /api/auth/login (AuthResponseDTO)
interface RespuestaLogin {
  tokenType: string;
  accessToken: string;
  expiresInSeconds: number;
  expiresAt: string;
  usuario: Usuario;
}

// Autenticación con el backend: POST /api/auth/login devuelve un token JWT
// que el tokenInterceptor envía en cada petición.
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private _sesion = signal<Sesion | null>(leerSesion());
  readonly sesion = this._sesion.asReadonly();
  readonly estaAutenticado = computed(() => this._sesion() !== null);
  readonly rol = computed(() => this._sesion()?.rol ?? null);
  readonly token = computed(() => this._sesion()?.token ?? null);
  readonly sucursalId = computed(() => this._sesion()?.sucursalId ?? null);
  readonly nombreCompleto = computed(() => {
    const s = this._sesion();
    return s ? `${s.nombres} ${s.apellidos}` : '';
  });

  private temporizador?: ReturnType<typeof setTimeout>;

  constructor() {
    if (this._sesion()) this.registrarActividad();
  }

  login(correo: string, password: string): Observable<Sesion> {
    return this.http.post<RespuestaLogin>(`${API_URL}/auth/login`, { correo: correo.trim(), password }).pipe(
      map((r) => ({
        token: r.accessToken,
        expiraEn: r.expiresAt,
        id: r.usuario.id,
        nombres: r.usuario.nombres,
        apellidos: r.usuario.apellidos,
        correo: r.usuario.correo,
        rol: r.usuario.rol,
        sucursalId: r.usuario.sucursalId,
        sucursal: r.usuario.sucursalNombre ?? '',
      })),
      tap((sesion) => {
        this._sesion.set(sesion);
        guardarSesion(sesion);
        this.registrarActividad();
      }),
      catchError((e: HttpErrorResponse) =>
        throwError(() => new Error(
          e.status === 401 || e.status === 400
            ? 'Correo o contraseña incorrectos, o la cuenta está desactivada.'
            : e.status === 0
              ? 'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.'
              : 'No se pudo iniciar sesión. Intente nuevamente.',
        )),
      ),
    );
  }

  logout(motivo?: 'inactividad' | 'expirada'): void {
    clearTimeout(this.temporizador);
    this._sesion.set(null);
    guardarSesion(null);
    this.router.navigate(['/login'], motivo ? { queryParams: { motivo } } : {});
  }

  // Reinicia el contador de inactividad; se llama desde el layout ante cualquier interacción
  registrarActividad(): void {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.logout('inactividad'), MINUTOS_INACTIVIDAD * 60 * 1000);
  }

  tieneRol(...roles: Rol[]): boolean {
    const rol = this.rol();
    return rol !== null && roles.includes(rol);
  }

  rutaInicio(rol: Rol | null = this.rol()): string {
    switch (rol) {
      case 'VENDEDOR':
        return '/ventas/dashboard';
      case 'ALMACENERO':
        return '/logistica/dashboard';
      case 'ADMINISTRADOR':
        return '/admin/usuarios';
      default:
        return '/login';
    }
  }
}

function leerSesion(): Sesion | null {
  try {
    const texto = sessionStorage.getItem(CLAVE_SESION);
    if (!texto) return null;
    const sesion = JSON.parse(texto) as Sesion;
    // Un token vencido no sirve: se descarta la sesión guardada
    return sesion.token && new Date(sesion.expiraEn).getTime() > Date.now() ? sesion : null;
  } catch {
    return null;
  }
}

function guardarSesion(sesion: Sesion | null): void {
  try {
    if (sesion) sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
    else sessionStorage.removeItem(CLAVE_SESION);
  } catch {
    // almacenamiento no disponible: la sesión vive solo en memoria
  }
}
