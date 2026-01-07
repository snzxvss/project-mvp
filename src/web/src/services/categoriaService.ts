import api from '@/lib/api';
import {
  CategoriaDto,
  CategoriaCrearDto,
  CategoriaActualizarDto,
  RespuestaDto,
} from '@/types';

export const categoriaService = {
  async obtenerTodas(): Promise<CategoriaDto[]> {
    const response = await api.get<RespuestaDto<CategoriaDto[]>>('/categorias');
    return response.data.data!;
  },

  async obtenerPorId(id: number): Promise<CategoriaDto> {
    const response = await api.get<RespuestaDto<CategoriaDto>>(`/categorias/${id}`);
    return response.data.data!;
  },

  async crear(dto: CategoriaCrearDto): Promise<CategoriaDto> {
    const response = await api.post<RespuestaDto<CategoriaDto>>('/categorias', dto);
    return response.data.data!;
  },

  async actualizar(id: number, dto: CategoriaActualizarDto): Promise<CategoriaDto> {
    const response = await api.put<RespuestaDto<CategoriaDto>>(`/categorias/${id}`, dto);
    return response.data.data!;
  },

  async eliminar(id: number): Promise<void> {
    await api.delete(`/categorias/${id}`);
  },
};
