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

// Producto con su stock en la sucursal
export interface ProductoConStock extends Producto {
    inventarioId: number;
    stockFisico: number;
    stockReservado: number;
    stockDisponible: number;
    stockMinimo: number;
}

// Une el inventario filtrado con los datos del producto
export function combinarStock(
    productos: Producto[],
    inventarios: { id: number; articuloId: number; stockFisico: number; stockReservado: number; stockDisponible: number; stockMinimo: number }[],
): ProductoConStock[] {
    const porId = new Map(productos.map((p) => [p.id, p]));
    return inventarios.flatMap((i) => {
        const p = porId.get(i.articuloId);
        if (!p) return [];
        return [{
            ...p,
            inventarioId: i.id,
            stockFisico: Number(i.stockFisico),
            stockReservado: Number(i.stockReservado),
            stockDisponible: Number(i.stockDisponible),
            stockMinimo: Number(i.stockMinimo),
        }];
    });
}
