import api from '@/lib/api';
import {
  PedidoDto,
  PedidoListadoDto,
  PedidoCrearDto,
  PaginacionResultado,
  RespuestaDto,
} from '@/types';

interface PedidoBusquedaParams {
  pagina?: number;
  tamanoPagina?: number;
  estado?: string;
  clienteId?: number;
  numeroPedido?: string;
  fechaDesde?: string;
  fechaHasta?: string;
}

export const pedidoService = {
  async obtenerTodos(params?: PedidoBusquedaParams): Promise<PaginacionResultado<PedidoListadoDto>> {
    // Mapear parametros del frontend a los nombres del backend
    const backendParams = {
      pageNumber: params?.pagina ?? 1,
      pageSize: params?.tamanoPagina ?? 10,
      estado: params?.estado,
      clienteId: params?.clienteId,
      numeroPedido: params?.numeroPedido,
      fechaDesde: params?.fechaDesde,
      fechaHasta: params?.fechaHasta,
    };

    const response = await api.get<RespuestaDto<PaginacionResultado<PedidoListadoDto>>>('/pedidos', {
      params: backendParams,
    });
    return response.data.data!;
  },

  async obtenerPorId(id: number): Promise<PedidoDto> {
    const response = await api.get<RespuestaDto<PedidoDto>>(`/pedidos/${id}`);
    return response.data.data!;
  },

  async crear(dto: PedidoCrearDto): Promise<PedidoDto> {
    // El DTO ya usa 'detalles' como el backend
    const response = await api.post<RespuestaDto<PedidoDto>>('/pedidos', dto);
    return response.data.data!;
  },

  async cambiarEstado(id: number, estado: string, notas?: string): Promise<PedidoDto> {
    // Backend usa PUT, no PATCH
    const response = await api.put<RespuestaDto<PedidoDto>>(`/pedidos/${id}/estado`, { estado, notas });
    return response.data.data!;
  },

  async cancelar(id: number, motivo?: string): Promise<boolean> {
    // Backend usa POST /cancelar, no DELETE
    const response = await api.post<RespuestaDto<boolean>>(`/pedidos/${id}/cancelar`, motivo ? `"${motivo}"` : null, {
      headers: { 'Content-Type': 'application/json' },
    });
    return response.data.data!;
  },

  async obtenerPendientes(): Promise<PedidoListadoDto[]> {
    const response = await api.get<RespuestaDto<PedidoListadoDto[]>>('/pedidos/pendientes');
    return response.data.data!;
  },

  async obtenerPorCliente(clienteId: number, limite?: number): Promise<PedidoListadoDto[]> {
    const response = await api.get<RespuestaDto<PedidoListadoDto[]>>(`/pedidos/cliente/${clienteId}`, {
      params: { limite },
    });
    return response.data.data!;
  },
};
