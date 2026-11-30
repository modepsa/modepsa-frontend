// Coincide con DespachoResponseDTO del backend
export type EstadoDespacho = 'PENDIENTE' | 'CONFIRMADO' | 'ANULADO';

export interface DetalleDespacho {
    id: number;
    detalleVentaId: number;
    articuloId: number;
    codigoArticulo: string;
    articulo: string;
    cantidad: number;
}

export interface Despacho {
    id: number;
    ventaId: number;
    transporteId: number | null;
    transportePlaca: string | null;
    registradoPorId: number;
    registradoPor: string;
    estado: EstadoDespacho;
    fechaCreacion: string;
    fechaSalida: string | null;
    detalles: DetalleDespacho[];
}

// Cuerpo de POST /api/despachos
export interface NuevoDespacho {
    ventaId: number;
    transporteId: number;
    fechaSalida: string; // ISO
    detalles: { detalleVentaId: number; cantidad: number }[];
}
