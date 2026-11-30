import { Estado } from './usuario';

export type TipoDocumento = 'DNI' | 'RUC';

// Coincide con ClienteResponseDTO del backend.
// DNI: nombres + apellidos · RUC: razonSocial
export interface Cliente {
    id: number;
    tipoDocumento: TipoDocumento;
    numeroDocumento: string;
    nombres: string | null;
    apellidos: string | null;
    razonSocial: string | null;
    correo: string | null;
    celular: string | null;
    direccion: string | null;
    estado: Estado;
}

export type ClienteGuardar = Omit<Cliente, 'id' | 'estado'>;

export function nombreCliente(c: Pick<Cliente, 'tipoDocumento' | 'nombres' | 'apellidos' | 'razonSocial'>): string {
    return c.tipoDocumento === 'RUC' ? (c.razonSocial ?? '') : `${c.nombres ?? ''} ${c.apellidos ?? ''}`.trim();
}
