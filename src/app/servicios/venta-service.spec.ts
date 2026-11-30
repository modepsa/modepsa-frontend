import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { VentaService } from './venta-service';
import { ClienteService } from './cliente-service';
import { API_URL } from '../api';
import { documentoVenta } from '../modelos/venta';
import { nombreCliente } from '../modelos/cliente';

describe('VentaService y ClienteService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('registra la venta con POST /api/ventas y el formato del backend', () => {
    TestBed.inject(VentaService)
      .registrar({ clienteId: 1, tipoComprobante: 'BOLETA', metodoPago: 'EFECTIVO', detalles: [{ articuloId: 3, cantidad: 30 }] })
      .subscribe();
    const req = http.expectOne(`${API_URL}/ventas`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.detalles).toEqual([{ articuloId: 3, cantidad: 30 }]);
    req.flush({});
  });

  it('consulta las ventas pendientes de despacho', () => {
    TestBed.inject(VentaService).pendientesDespacho().subscribe();
    http.expectOne(`${API_URL}/ventas/pendientes-despacho`).flush([]);
  });

  it('desactiva un cliente con DELETE /api/clientes/{id}', () => {
    TestBed.inject(ClienteService).desactivar(4).subscribe();
    const req = http.expectOne(`${API_URL}/clientes/4`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('arma el número de comprobante y el nombre del cliente', () => {
    expect(documentoVenta({ id: 12, tipoComprobante: 'FACTURA' })).toBe('F-000012');
    expect(nombreCliente({ tipoDocumento: 'RUC', nombres: null, apellidos: null, razonSocial: 'Ferretería SAC' })).toBe('Ferretería SAC');
    expect(nombreCliente({ tipoDocumento: 'DNI', nombres: 'Luis', apellidos: 'García', razonSocial: null })).toBe('Luis García');
  });
});
