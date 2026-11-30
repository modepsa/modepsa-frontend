// Coincide con UsuarioResponseDTO del backend
export type Estado = 'ACTIVO' | 'INACTIVO';
export type Rol = 'VENDEDOR' | 'ALMACENERO' | 'ADMINISTRADOR';

export interface Usuario {
    id: number;
    nombres: string;
    apellidos: string;
    edad: number | null;
    correo: string;
    celular: string | null;
    dni: string;
    estado: Estado;
    rol: Rol;
    sucursalId: number | null;
    sucursalNombre: string | null;
}

// Cuerpo de POST / PUT /api/usuarios (UsuarioRequestDTO / UsuarioActualizarRequestDTO).
// Al editar, password vacío = se conserva la contraseña actual.
export interface UsuarioGuardar {
    nombres: string;
    apellidos: string;
    edad: number | null;
    correo: string;
    celular: string | null;
    dni: string;
    estado: Estado;
    rol: Rol;
    sucursalId: number | null;
    password?: string | null;
}

export const ROLES: Rol[] = ['VENDEDOR', 'ALMACENERO', 'ADMINISTRADOR'];
export const ESTADOS: Estado[] = ['ACTIVO', 'INACTIVO'];
