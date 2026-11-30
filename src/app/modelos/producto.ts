import { Estado } from './usuario';

// Producto terminado. Coincide con ArticuloResponseDTO del backend (/api/productos).
// El stock no está aquí: vive en Inventario, por sucursal.
export interface Producto {
    id: number;
    codigo: string;
    nombre: string;
    descripcion: string | null;
    unidadMedida: string;
    precioUnitario: number;
    estado: Estado;
}

export type ProductoGuardar = Pick<Producto, 'codigo' | 'nombre' | 'descripcion' | 'unidadMedida' | 'precioUnitario'>;

// Producto con el stock de la sucursal del usuario (une /api/productos con /api/inventarios)
export interface ProductoConStock extends Producto {
    inventarioId: number | null;
    stockFisico: number;
    stockReservado: number;
    stockDisponible: number;
    stockMinimo: number;
}

export function combinarStock(
    productos: Producto[],
    inventarios: { id: number; articuloId: number; stockFisico: number; stockReservado: number; stockDisponible: number; stockMinimo: number }[],
): ProductoConStock[] {
    const porArticulo = new Map(inventarios.map((i) => [i.articuloId, i]));
    return productos.map((p) => {
        const i = porArticulo.get(p.id);
        return {
            ...p,
            inventarioId: i?.id ?? null,
            stockFisico: Number(i?.stockFisico ?? 0),
            stockReservado: Number(i?.stockReservado ?? 0),
            stockDisponible: Number(i?.stockDisponible ?? 0),
            stockMinimo: Number(i?.stockMinimo ?? 0),
        };
    });
}
