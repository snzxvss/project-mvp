import api from '@/lib/api';
import {
  UsuarioDto,
  UsuarioCrearDto,
  CambiarPasswordDto,
  ActivarCuentaDto,
  SolicitarRecuperacionDto,
  RecuperarPasswordDto,
  PaginacionParametros,
  PaginacionResultado,
  RespuestaDto,
} from '@/types';

export interface UsuarioActualizarDto {
  email: string;
  nombre: string;
  telefono?: string;
  rol: string;
  avatarUrl?: string;
  activo: boolean;
}

export const usuarioService = {
  async obtenerTodos(params?: PaginacionParametros & { busqueda?: string }): Promise<PaginacionResultado<UsuarioDto>> {
    const response = await api.get<RespuestaDto<PaginacionResultado<UsuarioDto>>>('/usuarios', {
      params: {
        pageNumber: params?.pagina ?? 1,
        pageSize: params?.tamanoPagina ?? 10,
        busqueda: params?.busqueda,
      },
    });
    return response.data.data!;
  },

  async obtenerPorId(id: number): Promise<UsuarioDto> {
    const response = await api.get<RespuestaDto<UsuarioDto>>(`/usuarios/${id}`);
    return response.data.data!;
  },

  async obtenerPerfil(): Promise<UsuarioDto> {
    const response = await api.get<RespuestaDto<UsuarioDto>>('/usuarios/perfil');
    return response.data.data!;
  },

  async crear(dto: UsuarioCrearDto): Promise<UsuarioDto> {
    const response = await api.post<RespuestaDto<UsuarioDto>>('/usuarios', dto);
    return response.data.data!;
  },

  async actualizar(id: number, dto: UsuarioActualizarDto): Promise<UsuarioDto> {
    const response = await api.put<RespuestaDto<UsuarioDto>>(`/usuarios/${id}`, dto);
    return response.data.data!;
  },

  async cambiarPassword(dto: CambiarPasswordDto): Promise<void> {
    await api.put('/usuarios/cambiar-password', dto);
  },

  async desactivar(id: number): Promise<void> {
    await api.delete(`/usuarios/${id}`);
  },

  // Activacion de cuenta
  async validarTokenActivacion(token: string): Promise<boolean> {
    const response = await api.get<RespuestaDto<boolean>>(`/usuarios/activar/validar/${token}`);
    return response.data.data!;
  },

  async activarCuenta(dto: ActivarCuentaDto): Promise<UsuarioDto> {
    const response = await api.post<RespuestaDto<UsuarioDto>>('/usuarios/activar', dto);
    return response.data.data!;
  },

  async reenviarActivacion(id: number): Promise<void> {
    await api.post(`/usuarios/${id}/reenviar-activacion`);
  },

  // Recuperacion de password
  async solicitarRecuperacion(dto: SolicitarRecuperacionDto): Promise<void> {
    await api.post('/usuarios/recuperar-password/solicitar', dto);
  },

  async validarTokenRecuperacion(token: string): Promise<boolean> {
    const response = await api.get<RespuestaDto<boolean>>(`/usuarios/recuperar-password/validar/${token}`);
    return response.data.data!;
  },

  async recuperarPassword(dto: RecuperarPasswordDto): Promise<void> {
    await api.post('/usuarios/recuperar-password', dto);
  },
};
