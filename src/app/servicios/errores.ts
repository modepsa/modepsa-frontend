import { HttpErrorResponse } from '@angular/common/http';

// Traduce un error del backend a un mensaje para el usuario.
// El backend responde { estado, mensaje, errores } (ManejadorErrores.java).
export function mensajeError(e: unknown, porDefecto = 'Ocurrió un error inesperado.'): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) {
      return 'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución en http://localhost:8080.';
    }
    const err = e.error;
    // 400 por validación: se muestra el primer campo con error
    const errores = err?.errores as Record<string, string> | undefined;
    if (errores && Object.keys(errores).length > 0) return Object.values(errores)[0];
    if (err?.mensaje) return err.mensaje;
    if (e.status === 401) return 'Su sesión expiró. Ingrese nuevamente.';
    if (e.status === 403) return 'No tiene permiso para realizar esta acción.';
    if (e.status === 404) return 'El registro solicitado no existe.';
    if (e.status === 409) return 'La operación entra en conflicto con datos existentes.';
    if (e.status >= 500) return 'Error del servidor. Intente nuevamente.';
  }
  if (e instanceof Error) return e.message;
  return porDefecto;
}
