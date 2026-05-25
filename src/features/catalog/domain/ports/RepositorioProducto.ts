import type { Producto } from '../entities/Producto';

export type RepositorioProducto = {
  obtenerTodos(): Promise<Producto[]>;
};
