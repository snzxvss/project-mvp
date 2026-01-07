import api from '@/lib/api';
import {
  PaginacionParametros,
  RespuestaDto,
  StockResultadoDto,
  StockContadoresDto,
} from '@/types';

interface StockFiltros extends PaginacionParametros {
  busqueda?: string;
  categoriaId?: number;
  estadoStock?: 'ok' | 'bajo' | 'agotado';
}

export const inventarioService = {
  async obtenerStock(params?: StockFiltros): Promise<StockResultadoDto> {
    // Mapear parametros del frontend al formato del backend
    const backendParams = {
      busqueda: params?.busqueda,
      categoriaId: params?.categoriaId,
      estadoStock: params?.estadoStock,
      pageNumber: params?.pagina ?? 1,
      pageSize: params?.tamanoPagina ?? 15,
    };

    const response = await api.get<RespuestaDto<StockResultadoDto>>('/inventario/stock', {
      params: backendParams,
    });
    return response.data.data!;
  },

  async obtenerContadores(): Promise<StockContadoresDto> {
    const response = await api.get<RespuestaDto<StockContadoresDto>>('/inventario/stock/contadores');
    return response.data.data!;
  },
};
