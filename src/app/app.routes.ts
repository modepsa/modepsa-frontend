import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { Layout } from './componentes/layout/layout';
import { authGuard } from './servicios/auth-guard';
import { rolGuard } from './servicios/rol-guard';
import { AuthService } from './servicios/auth-service';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: () => {
      const auth = inject(AuthService);
      return auth.estaAutenticado() ? auth.rutaInicio() : '/login';
    },
  },
  {
    path: 'login',
    canActivate: [() => {
      const auth = inject(AuthService);
      return auth.estaAutenticado() ? inject(Router).createUrlTree([auth.rutaInicio()]) : true;
    }],
    loadComponent: () => import('./componentes/login/login').then((m) => m.Login),
    title: 'Iniciar sesión · MODEPSA',
  },
  {
    path: '',
    component: Layout,
    canActivate: [authGuard],
    children: [
    ],
  },
  { path: '**', redirectTo: '' },
];
