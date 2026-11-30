import { Estado } from './usuario';

// Coincide con SucursalResponseDTO del backend
export interface Sucursal {
    id: number;
    codigo: string;
    nombre: string;
    direccion: string | null;
    estado: Estado;
}
