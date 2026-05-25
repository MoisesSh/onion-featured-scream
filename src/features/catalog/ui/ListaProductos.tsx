import type { ProductoDTO } from '../application/dto/ProductoDTO';

export function ListaProductos({ productos }: { productos: ProductoDTO[] }) {
  if (productos.length === 0) return <p>No hay productos</p>;
  return (
    <ul>
      {productos.map(p => (
        <li key={p.id}>
          <strong>{p.nombre}</strong> - {p.precioCantidad} {p.precioMoneda}
          {!p.enStock && ' (sin stock)'}
        </li>
      ))}
    </ul>
  );
}
