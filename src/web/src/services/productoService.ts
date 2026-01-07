import api from '@/lib/api';
import {
  ProductoDto,
  ProductoCrearDto,
  ProductoActualizarDto,
  PaginacionParametros,
  PaginacionResultado,
  RespuestaDto,
} from '@/types';

interface ProductoFiltros extends PaginacionParametros {
  busqueda?: string;
  categoriaId?: number;
}

export const productoService = {
  async obtenerTodos(params?: ProductoFiltros): Promise<PaginacionResultado<ProductoDto>> {
    const response = await api.get<RespuestaDto<PaginacionResultado<ProductoDto>>>('/productos', {
      params,
    });
    return response.data.data!;
  },

  async obtenerPorId(id: number): Promise<ProductoDto> {
    const response = await api.get<RespuestaDto<ProductoDto>>(`/productos/${id}`);
    return response.data.data!;
  },

  async buscar(termino: string): Promise<ProductoDto[]> {
    const response = await api.get<RespuestaDto<ProductoDto[]>>('/productos/buscar', {
      params: { termino },
    });
    return response.data.data || [];
  },

  async crear(dto: ProductoCrearDto): Promise<ProductoDto> {
    const response = await api.post<RespuestaDto<ProductoDto>>('/productos', dto);
    return response.data.data!;
  },

  async actualizar(id: number, dto: ProductoActualizarDto): Promise<ProductoDto> {
    const response = await api.put<RespuestaDto<ProductoDto>>(`/productos/${id}`, dto);
    return response.data.data!;
  },

  async eliminar(id: number): Promise<void> {
    await api.delete(`/productos/${id}`);
  },
};
