import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { InventarioService } from './inventario-service';
import { ProductoService } from './producto-service';
import { API_URL } from '../api';

describe('InventarioService', () => {
  let service: InventarioService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(InventarioService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista todo el inventario cuando no hay filtros', () => {
    service.listar().subscribe();
    const req = http.expectOne(`${API_URL}/inventarios`);
    expect(req.request.params.keys()).toEqual([]);
    req.flush([]);
  });

  it('envía al backend la sucursal, el producto, el tipo y el texto buscado', () => {
    service.listar({ sucursalId: 1, articuloId: 5, tipo: 'PRODUCTO_TERMINADO', q: '  perno ' }).subscribe();
    const req = http.expectOne((r) => r.url === `${API_URL}/inventarios`);
    expect(req.request.params.get('sucursalId')).toBe('1');
    expect(req.request.params.get('articuloId')).toBe('5');
    expect(req.request.params.get('tipo')).toBe('PRODUCTO_TERMINADO');
    expect(req.request.params.get('q')).toBe('perno');
    req.flush([]);
  });

  it('no envía filtros vacíos', () => {
    service.listar({ sucursalId: null, q: '   ' }).subscribe();
    const req = http.expectOne(`${API_URL}/inventarios`);
    expect(req.request.params.keys()).toEqual([]);
    req.flush([]);
  });

  it('la búsqueda de productos muestra el stock con su precio', () => {
    let resultado: { codigo: string; precioUnitario: number; stockDisponible: number }[] = [];
    TestBed.inject(ProductoService).listarConStock({ sucursalId: 1, q: 'perno' }).subscribe((r) => (resultado = r));

    http.expectOne(`${API_URL}/productos`).flush([
      { id: 1, codigo: 'PER-001', nombre: 'Perno', descripcion: null, unidadMedida: 'CTO', precioUnitario: 45.5, estado: 'ACTIVO' },
      { id: 2, codigo: 'TUE-001', nombre: 'Tuerca', descripcion: null, unidadMedida: 'CTO', precioUnitario: 18.9, estado: 'ACTIVO' },
    ]);
    const req = http.expectOne((r) => r.url === `${API_URL}/inventarios`);
    expect(req.request.params.get('tipo')).toBe('PRODUCTO_TERMINADO');
    expect(req.request.params.get('q')).toBe('perno');
    req.flush([{ id: 10, articuloId: 1, stockFisico: 50, stockReservado: 0, stockDisponible: 50, stockMinimo: 10 }]);

    expect(resultado.length).toBe(1);
    expect(resultado[0].codigo).toBe('PER-001');
    expect(resultado[0].precioUnitario).toBe(45.5);
    expect(resultado[0].stockDisponible).toBe(50);
  });
});
