import { Estado } from './usuario';

// Unidad de transporte. Coincide con TransporteResponseDTO del backend.
export interface Transporte {
    id: number;
    placa: string;
    tipo: string;
    estado: Estado;
}

export type TransporteGuardar = Pick<Transporte, 'placa' | 'tipo'>;

// Mismo patrón que valida el backend (TransporteRequestDTO)
export const PATRON_PLACA = /^[A-Za-z0-9-]{5,12}$/;
