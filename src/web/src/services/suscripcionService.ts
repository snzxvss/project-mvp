import api from '@/lib/api';
import {
  RespuestaDto,
  SuscripcionActualDto,
  PlanesDisponiblesDto,
  CambiarPlanRequestDto,
  CambiarPlanResponseDto,
  ConfirmarCambioRequestDto,
  ConfirmarCambioResponseDto,
  ResumenCambioDto,
} from '@/types';

export const suscripcionService = {
  async obtenerSuscripcionActual(): Promise<SuscripcionActualDto> {
    const response = await api.get<RespuestaDto<SuscripcionActualDto>>('/suscripcion');
    return response.data.data!;
  },

  async obtenerPlanesDisponibles(): Promise<PlanesDisponiblesDto> {
    const response = await api.get<RespuestaDto<PlanesDisponiblesDto>>('/suscripcion/planes');
    return response.data.data!;
  },

  async obtenerResumenCambio(
    nuevoPlanId: number,
    periodoFacturacion: string = 'mensual'
  ): Promise<ResumenCambioDto> {
    const response = await api.get<RespuestaDto<ResumenCambioDto>>(
      `/suscripcion/resumen-cambio?nuevoPlanId=${nuevoPlanId}&periodoFacturacion=${periodoFacturacion}`
    );
    return response.data.data!;
  },

  async iniciarCambioPlan(request: CambiarPlanRequestDto): Promise<CambiarPlanResponseDto> {
    const response = await api.post<RespuestaDto<CambiarPlanResponseDto>>(
      '/suscripcion/cambiar-plan',
      request
    );
    return response.data.data!;
  },

  async confirmarCambioPlan(request: ConfirmarCambioRequestDto): Promise<ConfirmarCambioResponseDto> {
    const response = await api.post<RespuestaDto<ConfirmarCambioResponseDto>>(
      '/suscripcion/confirmar-cambio',
      request
    );
    return response.data.data!;
  },
};
