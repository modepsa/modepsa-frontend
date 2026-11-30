// Coincide con VentaResponseDTO del backend
export type TipoComprobante = 'BOLETA' | 'FACTURA';
export type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'OTRO';
export type EstadoVenta = 'PENDIENTE_DESPACHO' | 'DESPACHO_PARCIAL' | 'DESPACHADA' | 'ANULADA';

export interface DetalleVenta {
    id: number; // se usa para registrar el despacho
    articuloId: number;
    codigoArticulo: string;
    articulo: string;
    unidadMedida: string;
    cantidad: number;
    cantidadDespachada: number;
    cantidadPendienteDespacho: number;
    precioUnitario: number;
    subtotal: number;
}

export interface Venta {
    id: number;
    clienteId: number;
    clienteDocumento: string;
    clienteNombre: string;
    vendedorId: number;
    vendedorCorreo: string;
    sucursalId: number;
    sucursalNombre: string;
    tipoComprobante: TipoComprobante;
    metodoPago: MetodoPago;
    estado: EstadoVenta;
    total: number;
    fechaHora: string; // ISO
    detalles: DetalleVenta[];
}

// Cuerpo de POST /api/ventas. La sucursal y el vendedor los toma el backend del token.
export interface NuevaVenta {
    clienteId: number;
    tipoComprobante: TipoComprobante;
    metodoPago: MetodoPago;
    detalles: { articuloId: number; cantidad: number }[];
}

// Los precios incluyen IGV: el desglose es solo informativo
export const IGV = 0.18;

export const METODOS_PAGO: { valor: MetodoPago; etiqueta: string }[] = [
    { valor: 'EFECTIVO', etiqueta: 'Efectivo' },
    { valor: 'TARJETA', etiqueta: 'Tarjeta' },
    { valor: 'TRANSFERENCIA', etiqueta: 'Transferencia' },
    { valor: 'OTRO', etiqueta: 'Otro (Yape / Plin)' },
];

export const ETIQUETA_ESTADO: Record<EstadoVenta, string> = {
    PENDIENTE_DESPACHO: 'Pendiente de despacho',
    DESPACHO_PARCIAL: 'Despacho parcial',
    DESPACHADA: 'Despachada',
    ANULADA: 'Anulada',
};

// Número de comprobante: B-000001 (boleta) / F-000001 (factura), a partir del id de la venta
export function documentoVenta(v: Pick<Venta, 'id' | 'tipoComprobante'>): string {
    return `${v.tipoComprobante === 'FACTURA' ? 'F' : 'B'}-${String(v.id).padStart(6, '0')}`;
}

export function esPendiente(v: Pick<Venta, 'estado'>): boolean {
    return v.estado === 'PENDIENTE_DESPACHO' || v.estado === 'DESPACHO_PARCIAL';
}

export function esDeHoy(fechaIso: string | null | undefined): boolean {
    if (!fechaIso) return false;
    return new Date(fechaIso).toDateString() === new Date().toDateString();
}
