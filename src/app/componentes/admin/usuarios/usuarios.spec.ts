import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Usuarios } from './usuarios';
import { API_URL } from '../../../api';

describe('Usuarios', () => {
  let fixture: ComponentFixture<Usuarios>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Usuarios],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Usuarios);
    http.expectOne(`${API_URL}/sucursales`).flush([{ id: 1, codigo: 'CENTRAL', nombre: 'Sucursal principal', direccion: null, estado: 'ACTIVO' }]);
  });

  it('lista los usuarios de la API con su sucursal', async () => {
    http.expectOne(`${API_URL}/usuarios`).flush([
      { id: 1, nombres: 'Usuario', apellidos: 'Prueba', edad: 26, correo: 'usuario.prueba@example.com', celular: '999888777', dni: '12345678', estado: 'ACTIVO', rol: 'VENDEDOR', sucursalId: 1, sucursalNombre: 'Sucursal principal' },
    ]);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('usuario.prueba@example.com');
    expect(html.textContent).toContain('Sucursal principal');
  });

  it('muestra un aviso si el backend no está disponible', async () => {
    http.expectOne(`${API_URL}/usuarios`).error(new ProgressEvent('error'), { status: 0 });
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No se pudo conectar con el servidor');
  });
});
