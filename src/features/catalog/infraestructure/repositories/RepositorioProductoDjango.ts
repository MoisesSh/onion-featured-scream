import type { RepositorioProducto } from '@/features/catalog/domain/ports/RepositorioProducto';
import { clienteDjango } from '../http/clienteDjango';
import { aProducto } from '../mappers/MapeadorProducto';
import type { RespuestaDjango } from '../mappers/MapeadorProducto';

export const repositorioProductoDjango: RepositorioProducto = {
  obtenerTodos: async () => {
    const data = await clienteDjango.get<RespuestaDjango[]>('/productos');
    return data.map(aProducto);
  },
};
