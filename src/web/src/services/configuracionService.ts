import api from '@/lib/api';
import { RespuestaDto } from '@/types';

export interface EmpresaDto {
  id: number;
  codigo: string;
  nombre: string;
  nit?: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  logo?: string;
}

export interface EmpresaActualizarDto {
  nombre: string;
  nit?: string;
  telefono?: string;
  email?: string;
  direccion?: string;
}

export interface PreferenciasDto {
  moneda: string;
  formatoFecha: string;
  zonaHoraria: string;
  diasVencimientoPedido: number;
  notificacionesEmail: boolean;
  alertasStockBajo: boolean;
}

export const configuracionService = {
  async obtenerEmpresa(): Promise<EmpresaDto> {
    const response = await api.get<RespuestaDto<EmpresaDto>>('/configuracion/empresa');
    return response.data.data!;
  },

  async actualizarEmpresa(dto: EmpresaActualizarDto): Promise<EmpresaDto> {
    const response = await api.put<RespuestaDto<EmpresaDto>>('/configuracion/empresa', dto);
    return response.data.data!;
  },

  async subirLogo(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post<RespuestaDto<string>>('/configuracion/empresa/logo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data!;
  },

  async obtenerPreferencias(): Promise<PreferenciasDto> {
    const response = await api.get<RespuestaDto<PreferenciasDto>>('/configuracion/preferencias');
    return response.data.data!;
  },

  async actualizarPreferencias(dto: PreferenciasDto): Promise<PreferenciasDto> {
    const response = await api.put<RespuestaDto<PreferenciasDto>>('/configuracion/preferencias', dto);
    return response.data.data!;
  },
};
