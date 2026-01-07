import api from '@/lib/api';
import {
  ClienteDto,
  ClienteCrearDto,
  ClienteSelectDto,
  PaginacionParametros,
  PaginacionResultado,
  RespuestaDto,
} from '@/types';

export const clienteService = {
  async obtenerTodos(params?: PaginacionParametros & { busqueda?: string }): Promise<PaginacionResultado<ClienteDto>> {
    const response = await api.get<RespuestaDto<PaginacionResultado<ClienteDto>>>('/clientes', {
      params,
    });
    return response.data.data!;
  },

  async obtenerPorId(id: number): Promise<ClienteDto> {
    const response = await api.get<RespuestaDto<ClienteDto>>(`/clientes/${id}`);
    return response.data.data!;
  },

  async obtenerPorDocumento(documento: string): Promise<ClienteDto | null> {
    try {
      const response = await api.get<RespuestaDto<ClienteDto>>(`/clientes/documento/${encodeURIComponent(documento)}`);
      return response.data.data!;
    } catch {
      // Si no existe, devuelve null
      return null;
    }
  },

  async buscar(termino: string, limite: number = 10): Promise<ClienteSelectDto[]> {
    const response = await api.get<RespuestaDto<ClienteSelectDto[]>>('/clientes/buscar', {
      params: { termino, limite },
    });
    return response.data.data!;
  },

  async crear(dto: ClienteCrearDto): Promise<ClienteDto> {
    const response = await api.post<RespuestaDto<ClienteDto>>('/clientes', dto);
    return response.data.data!;
  },

  async actualizar(id: number, dto: ClienteCrearDto): Promise<ClienteDto> {
    const response = await api.put<RespuestaDto<ClienteDto>>(`/clientes/${id}`, dto);
    return response.data.data!;
  },

  async eliminar(id: number): Promise<void> {
    await api.delete(`/clientes/${id}`);
  },
};
