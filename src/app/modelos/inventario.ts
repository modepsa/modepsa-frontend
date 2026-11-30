// Stock de un producto en una sucursal. Coincide con InventarioResponseDTO del backend.
// stockDisponible = stockFisico - stockReservado (lo calcula el backend)
export interface Inventario {
    id: number;
    sucursalId: number;
    sucursalNombre: string;
    articuloId: number;
    codigoArticulo: string;
    articulo: string;
    tipoArticulo: string;
    unidadMedida: string;
    stockFisico: number;
    stockReservado: number;
    stockDisponible: number;
    stockMinimo: number;
    alertaStockMinimo: boolean;
}

export type TipoMovimiento = 'ENTRADA' | 'AJUSTE_SALIDA';

export interface NuevoMovimiento {
    tipo: TipoMovimiento;
    cantidad: number;
    motivo: string;
}
