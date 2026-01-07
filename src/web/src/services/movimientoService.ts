import api from '@/lib/api';
import {
  MovimientoDto,
  MovimientoEntradaDto,
  MovimientoSalidaDto,
  MovimientoAjusteDto,
  PaginacionParametros,
  PaginacionResultado,
  RespuestaDto,
} from '@/types';

interface MovimientoFiltros extends PaginacionParametros {
  productoId?: number;
  tipoMovimiento?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  bodegaId?: number;
}

export const movimientoService = {
  async obtenerTodos(params?: MovimientoFiltros): Promise<PaginacionResultado<MovimientoDto>> {
    const response = await api.get<RespuestaDto<PaginacionResultado<MovimientoDto>>>('/movimientos', {
      params,
    });
    return response.data.data!;
  },

  async obtenerPorId(id: number): Promise<MovimientoDto> {
    const response = await api.get<RespuestaDto<MovimientoDto>>(`/movimientos/${id}`);
    return response.data.data!;
  },

  async obtenerPorProducto(productoId: number, limite: number = 20): Promise<MovimientoDto[]> {
    const response = await api.get<RespuestaDto<MovimientoDto[]>>(`/movimientos/producto/${productoId}`, {
      params: { limite },
    });
    return response.data.data!;
  },

  async registrarEntrada(dto: MovimientoEntradaDto): Promise<MovimientoDto> {
    const response = await api.post<RespuestaDto<MovimientoDto>>('/movimientos/entrada', dto);
    return response.data.data!;
  },

  async registrarSalida(dto: MovimientoSalidaDto): Promise<MovimientoDto> {
    const response = await api.post<RespuestaDto<MovimientoDto>>('/movimientos/salida', dto);
    return response.data.data!;
  },

  async registrarAjuste(dto: MovimientoAjusteDto): Promise<MovimientoDto> {
    const response = await api.post<RespuestaDto<MovimientoDto>>('/movimientos/ajuste', dto);
    return response.data.data!;
  },
};
