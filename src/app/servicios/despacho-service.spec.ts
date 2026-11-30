import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DespachoService } from './despacho-service';
import { API_URL } from '../api';
import { NuevoDespacho } from '../modelos/despacho';

// El paso "Confirmación" crea el despacho y lo confirma en el backend
describe('DespachoService', () => {
  let service: DespachoService;
  let http: HttpTestingController;

  const datos: NuevoDespacho = {
    ventaId: 1, transporteId: 2, fechaSalida: '2026-11-29T13:00:00.000Z', detalles: [{ detalleVentaId: 5, cantidad: 30 }],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(DespachoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('crea el despacho y luego lo confirma', () => {
    let resultado: unknown;
    service.registrar(datos).subscribe((d) => (resultado = d));

    const crear = http.expectOne(`${API_URL}/despachos`);
    expect(crear.request.method).toBe('POST');
    expect(crear.request.body).toEqual(datos);
    crear.flush({ id: 9, estado: 'PENDIENTE' });

    const confirmar = http.expectOne(`${API_URL}/despachos/9/confirmar`);
    expect(confirmar.request.method).toBe('POST');
    confirmar.flush({ id: 9, estado: 'CONFIRMADO' });

    expect(resultado).toEqual({ id: 9, estado: 'CONFIRMADO' });
  });

  it('si la confirmación falla, cancela el despacho y devuelve el error', () => {
    let status = 0;
    service.registrar(datos).subscribe({ error: (e) => (status = e.status) });

    http.expectOne(`${API_URL}/despachos`).flush({ id: 9, estado: 'PENDIENTE' });
    http.expectOne(`${API_URL}/despachos/9/confirmar`).flush({ estado: 409, mensaje: 'Sin stock' }, { status: 409, statusText: 'Conflict' });
    const cancelar = http.expectOne(`${API_URL}/despachos/9/cancelar`);
    expect(cancelar.request.method).toBe('POST');
    cancelar.flush({ id: 9, estado: 'ANULADO' });

    expect(status).toBe(409);
  });
});
