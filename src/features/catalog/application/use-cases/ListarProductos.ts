import type { RepositorioProducto } from '../../domain/ports/RepositorioProducto';
import type { ProductoDTO } from '../dto/ProductoDTO';

export async function listarProductos(repo: RepositorioProducto): Promise<ProductoDTO[]> {
  const productos = await repo.obtenerTodos();
  return productos.map(p => ({
    id: p.id,
    nombre: p.nombre,
    precioCantidad: p.precio.cantidad,
    precioMoneda: p.precio.moneda,
    enStock: p.enStock,
  }));
}
