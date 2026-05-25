import { repositorioProductoMock } from '@/features/catalog/infraestructure/repositories/RepositorioProductoMock';
import { listarProductos } from '@/features/catalog/application/use-cases/ListarProductos';
import { ListaProductos } from '@/features/catalog/ui/ListaProductos';

export default async function ProductosPage() {
  const productos = await listarProductos(repositorioProductoMock);
  return (
    <main>
      <h1>Catálogo de productos</h1>
      <ListaProductos productos={productos} />
    </main>
  );
}
