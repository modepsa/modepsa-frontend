# MODEPSA · Frontend (Angular)

Frontend del **Sistema de Gestión de Ventas y Logística de MODEPSA** (curso Soluciones Web y Aplicaciones Distribuidas, Grupo 3).
Consume la API REST del backend Spring Boot [`modepsa-api`](https://github.com/calledmeDiego/modepsa-api).

- Angular 21 (componentes standalone, signals, control flow `@if` / `@for`)
- Bootstrap 5.3 + Bootstrap Icons
- Pruebas unitarias con Vitest

## Cómo ejecutarlo

1. Levantar el backend (`modepsa-api`) en `http://localhost:8080`. La primera vez, copie `.env.example` como `.env` y defina ahí el correo y la contraseña del administrador inicial (ese archivo no se sube al repositorio). Luego, en la carpeta del backend:

```powershell
.\iniciar-backend.ps1
```

2. En esta carpeta:

```bash
npm install
npm start          # http://localhost:4200
```

La URL del backend está en `src/environments/environment.development.ts` (`ng serve`) y `src/environments/environment.ts` (`ng build`). El backend ya permite peticiones desde `http://localhost:4200` (CORS).

## Primer uso

1. Ingrese con el correo y la contraseña de administrador que definió en el `.env` del backend. Cambie esa contraseña desde **Usuarios → Editar**. Luego cree un usuario **VENDEDOR** y uno **ALMACENERO**, asignándoles la sucursal.
2. Como almacenero: registre productos, ábrales inventario (stock inicial y mínimo) y registre las unidades de transporte.
3. Como vendedor: registre clientes y emita boletas o facturas.
4. Como almacenero: despache las ventas pendientes en tres pasos.

## Login

`POST /api/auth/login` devuelve un token JWT que `token-interceptor.ts` envía en cada petición (`Authorization: Bearer …`). Si el backend responde 401 (token vencido), la sesión se cierra. También se cierra tras 15 minutos de inactividad.

## Módulos y endpoints

| Rol | Módulo | Endpoint |
|---|---|---|
| Administrador | Gestión de Usuarios | `/api/usuarios`, `/api/sucursales` |
| Vendedor | Clientes | `/api/clientes` |
| Vendedor | Consulta de productos | `/api/productos` + `/api/inventarios` |
| Vendedor | Facturación | `/api/ventas` |
| Almacenero | Productos | `/api/productos` |
| Almacenero | Transporte | `/api/transportes` |
| Almacenero | Inventario con alertas de stock mínimo | `/api/inventarios` |
| Almacenero | Despachos (3 pasos) | `/api/ventas/pendientes-despacho`, `/api/despachos` |

### Manejo del stock 

- **Facturar** reserva las unidades (stock disponible = stock físico − reservado), así no se venden dos veces desde otra sucursal.
- **Despachar** (paso 3 "Confirmación") descuenta el stock físico y libera la reserva; la venta pasa a `DESPACHADA`.

## Estructura

```
src/
├── environments/              URL del backend
├── index.html · main.ts · styles.css
└── app/
    ├── api.ts                 URL base de la API (API_URL)
    ├── app.routes.ts          rutas por rol (authGuard + rolGuard)
    ├── componentes/           login, layout, sidebar, compartidos y módulos ventas/ logistica/ admin/
    ├── modelos/               interfaces alineadas con los DTO del backend
    └── servicios/             servicios HTTP, interceptor, guards y utilidades
```
