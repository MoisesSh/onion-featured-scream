export type Precio = {
  readonly cantidad: number;
  readonly moneda: string;
};

export function crearPrecio(cantidad: number, moneda: string): Precio {
  if (cantidad <= 0) throw new Error('El precio debe ser positivo');
  return { cantidad, moneda };
}
