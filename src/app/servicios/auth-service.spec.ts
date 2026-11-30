import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth-service';
import { tokenInterceptor } from './token-interceptor';
import { API_URL } from '../api';

describe('AuthService (login con JWT)', () => {
  let service: AuthService;
  let http: HttpTestingController;

  const respuesta = {
    tokenType: 'Bearer',
    accessToken: 'token-de-prueba',
    expiresInSeconds: 900,
    expiresAt: new Date(Date.now() + 900_000).toISOString(),
    usuario: {
      id: 7, nombres: 'Ana', apellidos: 'Torres', edad: 30, correo: 'ana@modepsa.com', celular: null, dni: '12345678',
      estado: 'ACTIVO', rol: 'ALMACENERO', sucursalId: 1, sucursalNombre: 'Sucursal principal',
    },
  };

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([tokenInterceptor])), provideHttpClientTesting(), provideRouter([{ path: '**', children: [] }])],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => service.logout());

  async function iniciarSesion(): Promise<void> {
    const login = firstValueFrom(service.login('ana@modepsa.com', 'Clave123!'));
    http.expectOne(`${API_URL}/auth/login`).flush(respuesta);
    await login;
  }

  it('inicia sesión con POST /api/auth/login y guarda el token', async () => {
    const login = firstValueFrom(service.login('ana@modepsa.com', 'Clave123!'));
    const req = http.expectOne(`${API_URL}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ correo: 'ana@modepsa.com', password: 'Clave123!' });
    req.flush(respuesta);
    const sesion = await login;
    expect(sesion.token).toBe('token-de-prueba');
    expect(service.rol()).toBe('ALMACENERO');
    expect(service.sucursalId()).toBe(1);
    expect(service.rutaInicio()).toBe('/logistica/dashboard');
  });

  it('muestra un mensaje si las credenciales son incorrectas (401)', async () => {
    const login = firstValueFrom(service.login('ana@modepsa.com', 'otra'));
    http.expectOne(`${API_URL}/auth/login`).flush({ estado: 401, mensaje: 'Correo o contraseña inválidos.' }, { status: 401, statusText: 'Unauthorized' });
    await expect(login).rejects.toThrow('Correo o contraseña incorrectos');
    expect(service.estaAutenticado()).toBe(false);
  });

  it('el interceptor envía el token en las peticiones siguientes', async () => {
    await iniciarSesion();
    TestBed.inject(HttpClient).get(`${API_URL}/clientes`).subscribe();
    const req = http.expectOne(`${API_URL}/clientes`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-de-prueba');
    req.flush([]);
  });

  it('cierra la sesión si el backend responde 401 con un token vencido', async () => {
    await iniciarSesion();
    TestBed.inject(HttpClient).get(`${API_URL}/ventas`).subscribe({ error: () => undefined });
    http.expectOne(`${API_URL}/ventas`).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(service.estaAutenticado()).toBe(false);
  });
});
