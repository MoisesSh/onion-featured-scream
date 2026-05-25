import type { Precio } from '../value-objects/Precio';

export type Producto = {
  readonly id: string;
  nombre: string;
  precio: Precio;
  enStock: boolean;
};

export function crearProducto(id: string, nombre: string, precio: Precio, enStock: boolean): Producto {
  if (!nombre || nombre.length < 2) throw new Error('Nombre muy corto');
  return { id, nombre, precio, enStock };
}
