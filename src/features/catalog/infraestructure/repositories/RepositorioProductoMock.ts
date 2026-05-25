import type { RepositorioProducto } from '@/features/catalog/domain/ports/RepositorioProducto';
import { crearProducto } from '@/features/catalog/domain/entities/Producto';
import { crearPrecio } from '@/features/catalog/domain/value-objects/Precio';

export const repositorioProductoMock: RepositorioProducto = {
  obtenerTodos: async () => {
    await new Promise(r => setTimeout(r, 300));
    return [
      crearProducto('1', 'Laptop', crearPrecio(999, 'USD'), true),
      crearProducto('2', 'Mouse', crearPrecio(25, 'USD'), true),
      crearProducto('3', 'Teclado mecánico', crearPrecio(120, 'USD'), false),
      crearProducto('4', 'Monitor 27"', crearPrecio(350, 'USD'), true),
      crearProducto('5', 'Auriculares', crearPrecio(80, 'USD'), false),
    ];
  },
};
