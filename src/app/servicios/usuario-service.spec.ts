import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UsuarioService } from './usuario-service';
import { PATRON_PASSWORD, UsuarioGuardar } from '../modelos/usuario';
import { API_URL } from '../api';

describe('UsuarioService', () => {
  let service: UsuarioService;
  let http: HttpTestingController;

  const datos: UsuarioGuardar = {
    nombres: 'Ana', apellidos: 'Pérez', edad: 30, correo: 'ana@modepsa.pe', celular: '987654321',
    dni: '12345678', estado: 'ACTIVO', rol: 'VENDEDOR', sucursalId: 1, password: 'ClaveNueva123!',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(UsuarioService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista los usuarios con GET /api/usuarios', () => {
    service.listar().subscribe();
    const req = http.expectOne(`${API_URL}/usuarios`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('crea con POST enviando dni y sucursalId', () => {
    service.crear(datos).subscribe();
    const req = http.expectOne(`${API_URL}/usuarios`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.dni).toBe('12345678');
    expect(req.request.body.sucursalId).toBe(1);
    req.flush({ id: 5, ...datos });
  });

  it('actualiza con PUT /api/usuarios/{id}', () => {
    service.actualizar(5, { ...datos, password: null }).subscribe();
    const req = http.expectOne(`${API_URL}/usuarios/5`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.password).toBeNull();
    req.flush({ id: 5, ...datos });
  });

  it('la regla de contraseña coincide con la del backend', () => {
    expect(PATRON_PASSWORD.test('Clave123!')).toBe(true);
    expect(PATRON_PASSWORD.test('Clave1234')).toBe(false); // sin símbolo
    expect(PATRON_PASSWORD.test('clave123!')).toBe(false); // sin mayúscula
    expect(PATRON_PASSWORD.test('Cl1!')).toBe(false); // muy corta
    expect(PATRON_PASSWORD.test('Clave123!Clave123!Abc')).toBe(false); // más de 20
  });

  it('desactiva con DELETE /api/usuarios/{id}', () => {
    service.desactivar(2).subscribe();
    const req = http.expectOne(`${API_URL}/usuarios/2`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
