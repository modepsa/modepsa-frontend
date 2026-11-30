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
      {
        path: 'ventas',
        canActivate: [rolGuard],
        data: { roles: ['VENDEDOR'] },
        children: [
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
          { path: 'dashboard', title: 'Dashboard de Ventas', loadComponent: () => import('./componentes/ventas/dashboard-ventas/dashboard-ventas').then((m) => m.DashboardVentas) },
          { path: 'clientes', title: 'Mantenedor de Clientes', loadComponent: () => import('./componentes/ventas/mante-clientes/mante-clientes').then((m) => m.ManteClientes) },
          { path: 'productos', title: 'Consulta de Productos', loadComponent: () => import('./componentes/ventas/consulta-productos/consulta-productos').then((m) => m.ConsultaProductos) },
          { path: 'facturacion', title: 'Facturación', loadComponent: () => import('./componentes/ventas/facturacion/facturacion').then((m) => m.Facturacion) },
        ],
      },
      {
        path: 'logistica',
        canActivate: [rolGuard],
        data: { roles: ['ALMACENERO'] },
        children: [
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
          { path: 'dashboard', title: 'Dashboard de Logística', loadComponent: () => import('./componentes/logistica/dashboard-logistica/dashboard-logistica').then((m) => m.DashboardLogistica) },
          { path: 'productos', title: 'Mantenedor de Productos', loadComponent: () => import('./componentes/logistica/mante-productos/mante-productos').then((m) => m.ManteProductos) },
          { path: 'transporte', title: 'Mantenedor de Transporte', loadComponent: () => import('./componentes/logistica/mante-transporte/mante-transporte').then((m) => m.ManteTransporte) },
          { path: 'despachos', title: 'Gestionar Despachos', loadComponent: () => import('./componentes/logistica/gestionar-despachos/gestionar-despachos').then((m) => m.GestionarDespachos) },
          { path: 'inventario', title: 'Gestionar Inventario', loadComponent: () => import('./componentes/logistica/gestionar-inventario/gestionar-inventario').then((m) => m.GestionarInventario) },
        ],
      },
      {
        path: 'admin',
        canActivate: [rolGuard],
        data: { roles: ['ADMINISTRADOR'] },
        children: [
          { path: '', redirectTo: 'usuarios', pathMatch: 'full' },
          { path: 'usuarios', title: 'Gestión de Usuarios', loadComponent: () => import('./componentes/admin/usuarios/usuarios').then((m) => m.Usuarios) },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
