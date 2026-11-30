import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../servicios/auth-service';
import { Rol } from '../../modelos/usuario';

interface ItemMenu {
  texto: string;
  ruta: string;
  icono: string;
}

interface GrupoMenu {
  titulo: string;
  icono: string;
  items: ItemMenu[];
}

// Barra de navegación lateral fija: cada rol solo ve sus módulos 
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  protected auth = inject(AuthService);

  abierto = input(false);
  cerrar = output<void>();

  private menus: Record<Rol, GrupoMenu[]> = {
    VENDEDOR: [
      {
        titulo: 'Ventas',
        icono: 'bi-cart3',
        items: [
          { texto: 'Dashboard de Ventas', ruta: '/ventas/dashboard', icono: 'bi-house' },
          { texto: 'Mantenedor de Clientes', ruta: '/ventas/clientes', icono: 'bi-people' },
          { texto: 'Consulta de Productos', ruta: '/ventas/productos', icono: 'bi-search' },
          { texto: 'Facturación', ruta: '/ventas/facturacion', icono: 'bi-receipt' },
        ],
      },
    ],
    ALMACENERO: [
      {
        titulo: 'Producción',
        icono: 'bi-gear-wide-connected',
        items: [
          { texto: 'Dashboard de Logística', ruta: '/logistica/dashboard', icono: 'bi-house' },
          { texto: 'Mantenedor de Productos', ruta: '/logistica/productos', icono: 'bi-box-seam' },
          { texto: 'Mantenedor de Transporte', ruta: '/logistica/transporte', icono: 'bi-truck' },
          { texto: 'Gestionar Despachos', ruta: '/logistica/despachos', icono: 'bi-box-arrow-right' },
        ],
      },
      {
        titulo: 'Inventario',
        icono: 'bi-clipboard-data',
        items: [
          { texto: 'Gestionar Inventario', ruta: '/logistica/inventario', icono: 'bi-boxes' },
        ],
      },
    ],
    ADMINISTRADOR: [
      {
        titulo: 'Administración',
        icono: 'bi-shield-lock',
        items: [
          { texto: 'Usuarios', ruta: '/admin/usuarios', icono: 'bi-person-gear' },
        ],
      },
    ],
  };

  protected grupos = computed(() => {
    const rol = this.auth.rol();
    return rol ? this.menus[rol] : [];
  });
}
