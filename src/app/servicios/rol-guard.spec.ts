import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { rolGuard } from './rol-guard';
import { AuthService } from './auth-service';

describe('rolGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
  });

  function ejecutar(roles: string[]) {
    const ruta = { data: { roles } } as unknown as ActivatedRouteSnapshot;
    return TestBed.runInInjectionContext(() => rolGuard(ruta, {} as RouterStateSnapshot));
  }

  it('deja pasar cuando el rol coincide', () => {
    vi.spyOn(TestBed.inject(AuthService), 'tieneRol').mockReturnValue(true);
    expect(ejecutar(['VENDEDOR'])).toBe(true);
  });

  it('redirige al inicio del rol cuando no coincide', () => {
    const auth = TestBed.inject(AuthService);
    vi.spyOn(auth, 'tieneRol').mockReturnValue(false);
    vi.spyOn(auth, 'rutaInicio').mockReturnValue('/ventas/dashboard');
    const resultado = ejecutar(['ADMINISTRADOR']);
    expect(resultado instanceof UrlTree).toBe(true);
    expect(String(resultado)).toBe('/ventas/dashboard');
  });
});
