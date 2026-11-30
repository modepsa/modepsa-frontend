import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth-service';
import { Rol } from '../modelos/usuario';

// Control de acceso basado en roles.
// Las rutas indican sus roles en data: { roles: [...] }.
// Si el rol no corresponde, se redirige al inicio del rol del usuario.
export const rolGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const roles = (route.data['roles'] ?? []) as Rol[];
  if (auth.tieneRol(...roles)) return true;
  return inject(Router).createUrlTree([auth.rutaInicio()]);
};
