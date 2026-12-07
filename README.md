# MODEPSA · Frontend (Angular)

Aplicación web del **Sistema de Gestión de Ventas y Logística de MODEPSA**. Permite a administradores, vendedores y almaceneros gestionar usuarios y clientes, emitir boletas y facturas, controlar el inventario y despachar las ventas, cada uno según su rol. Obtiene sus datos de la API REST del repositorio [`modepsa-api`](https://github.com/calledmeDiego/modepsa-api).

## Aplicación publicada

| Componente | Dirección |
|---|---|
| Aplicación web (Netlify) | <https://modepsa.netlify.app/login> |
| API (Render) | <https://modepsa-api-visx.onrender.com> |

La API funciona en un plan gratuito que se detiene cuando no se usa; por eso, el primer inicio de sesión después de una pausa puede tardar alrededor de un minuto. Los detalles del backend publicado se describen en su [README](https://github.com/calledmeDiego/modepsa-api#readme).

### Acceso de prueba

La versión publicada crea automáticamente una cuenta de administrador para el inicio de sesión inicial:

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `administrador@modepsa.pe` | `Admin123!` |

Los usuarios vendedor y almacenero se crean desde el módulo **Usuarios**, tal como se describe en [Primer uso](#primer-uso).

## Funciones principales

- Inicio de sesión con cierre automático por inactividad.
- Menú y pantallas adaptados al rol de cada usuario.
- Emisión de boletas y facturas, con consulta del stock disponible.
- Control de inventario con alertas de stock mínimo.
- Despacho de ventas en tres pasos.

## Roles y permisos

Cada usuario ve solo los módulos de su rol. Las rutas están protegidas con `authGuard` y `rolGuard`, de modo que no es posible abrir una pantalla de otro rol escribiendo su dirección.

| Rol | Módulos | Endpoints que consume |
|---|---|---|
| Administrador | Gestión de usuarios | `/api/usuarios`, `/api/sucursales` |
| Vendedor | Clientes | `/api/clientes` |
| Vendedor | Consulta de productos | `/api/productos`, `/api/inventarios` |
| Vendedor | Facturación | `/api/ventas` |
| Almacenero | Productos | `/api/productos` |
| Almacenero | Transporte | `/api/transportes` |
| Almacenero | Inventario con alertas de stock mínimo | `/api/inventarios` |
| Almacenero | Despachos en tres pasos | `/api/ventas/pendientes-despacho`, `/api/despachos` |

## Tecnologías

- Angular 21, con componentes standalone, signals y control flow (`@if` / `@for`).
- Bootstrap 5.3 y Bootstrap Icons.
- Vitest para las pruebas unitarias.

## Estructura del proyecto

```
src/
├── environments/              dirección del backend según el entorno
├── index.html · main.ts · styles.css
└── app/
    ├── api.ts                 dirección base de la API (API_URL)
    ├── app.routes.ts          rutas por rol (authGuard + rolGuard)
    ├── componentes/           login, layout, menú lateral, componentes compartidos y módulos ventas/, logistica/ y admin/
    ├── modelos/               interfaces alineadas con los DTO del backend
    └── servicios/             servicios HTTP, interceptor, guards y utilidades
netlify.toml                   configuración del despliegue en Netlify
```

## Requisitos

- **Node.js 24** y **npm**.
- El backend `modepsa-api` en ejecución, ya sea en local o el publicado en Render.

## Ejecución en local

Primero se levanta el backend en `http://localhost:8080`, según las instrucciones de su README. Luego, en esta carpeta:

```bash
npm install        # solo la primera vez
npm start          # abre la aplicación en http://localhost:4200
```

## Configuración

La dirección del backend se define en dos archivos:

| Archivo | Se usa en | Dirección |
|---|---|---|
| `src/environments/environment.development.ts` | `npm start` (desarrollo) | `http://localhost:8080/api` |
| `src/environments/environment.ts` | `npm run build` (producción) | `https://modepsa-api-visx.onrender.com/api` |

## Despliegue

Netlify publica el sitio a partir de la rama `main` y genera una nueva versión cada vez que esa rama cambia. La configuración está en `netlify.toml`: compila con `npm run build` usando Node 24, publica la carpeta `dist/modepsa-front/browser` y redirige cualquier ruta a `index.html`, para que las rutas de Angular funcionen al recargar la página.

## Pruebas

```bash
npm test
```

## Uso

### Primer uso

1. Ingresar con el correo y la contraseña del administrador. En local, son los definidos en la configuración del backend. Después, crear al menos un usuario **VENDEDOR** y uno **ALMACENERO**, y asignarles una sucursal.
2. Como almacenero, registrar los productos, abrirles inventario (stock inicial y stock mínimo) y registrar las unidades de transporte.
3. Como vendedor, registrar a los clientes y emitir boletas o facturas.
4. Como almacenero, despachar las ventas pendientes en tres pasos.

La versión publicada ya incluye productos con stock, clientes y transportes de prueba, por lo que, una vez creados los usuarios, se puede pasar directamente al paso 3.

### Inicio de sesión

Al ingresar, el backend devuelve un token JWT que `token-interceptor.ts` agrega automáticamente a cada petición. La sesión se cierra cuando el token vence (el backend responde 401) o tras 15 minutos sin actividad.

### Cómo se refleja el stock

- Al **facturar**, las unidades vendidas quedan reservadas. El stock disponible es el stock físico menos el reservado, lo que evita vender dos veces el mismo producto.
- Al **despachar** (paso 3, "Confirmación"), se descuenta el stock físico, se libera la reserva y la venta pasa a `DESPACHADA`.

## Proyecto académico

Proyecto desarrollado por el Grupo 3 para el curso Soluciones Web y Aplicaciones Distribuidas.
