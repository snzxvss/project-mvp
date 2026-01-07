import api from '@/lib/api';
import {
  BodegaDto,
  BodegaCrearDto,
  BodegaActualizarDto,
  BodegaSelectDto,
  RespuestaDto,
} from '@/types';

export const bodegaService = {
  async obtenerTodas(): Promise<BodegaDto[]> {
    const response = await api.get<RespuestaDto<BodegaDto[]>>('/bodegas');
    return response.data.data!;
  },

  async obtenerPorId(id: number): Promise<BodegaDto> {
    const response = await api.get<RespuestaDto<BodegaDto>>(`/bodegas/${id}`);
    return response.data.data!;
  },

  async crear(dto: BodegaCrearDto): Promise<BodegaDto> {
    const response = await api.post<RespuestaDto<BodegaDto>>('/bodegas', dto);
    return response.data.data!;
  },

  async actualizar(id: number, dto: BodegaActualizarDto): Promise<BodegaDto> {
    const response = await api.put<RespuestaDto<BodegaDto>>(`/bodegas/${id}`, dto);
    return response.data.data!;
  },

  async eliminar(id: number): Promise<void> {
    await api.delete(`/bodegas/${id}`);
  },

  async obtenerActivas(): Promise<BodegaSelectDto[]> {
    const response = await api.get<RespuestaDto<BodegaSelectDto[]>>('/bodegas/activas');
    return response.data.data!;
  },
};
