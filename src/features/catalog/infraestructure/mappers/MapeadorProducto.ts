import { Producto, crearProducto } from '@/features/catalog/domain/entities/Producto';
import { crearPrecio } from '@/features/catalog/domain/value-objects/Precio';

export type RespuestaDjango = {
  id: string;
  nombre: string;
  precio: { cantidad: number; moneda: string };
  en_stock: boolean;
};

export function aProducto(dato: RespuestaDjango): Producto {
  const precio = crearPrecio(dato.precio.cantidad, dato.precio.moneda);
  return crearProducto(dato.id, dato.nombre, precio, dato.en_stock);
}
