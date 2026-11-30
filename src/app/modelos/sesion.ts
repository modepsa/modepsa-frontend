import { Rol } from './usuario';

// Datos guardados tras POST /api/auth/login
export interface Sesion {
    token: string;
    expiraEn: string; // fecha ISO en que vence el token
    id: number;
    nombres: string;
    apellidos: string;
    correo: string;
    rol: Rol;
    sucursalId: number | null;
    sucursal: string;
}
