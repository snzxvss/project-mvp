import api from '@/lib/api';
import {
  LoginDto,
  RegistroDto,
  AuthRespuestaDto,
  RegistroRespuestaDto,
  RespuestaDto,
  RefreshTokenDto,
  UsuarioAutenticado,
} from '@/types';

export const authService = {
  async login(dto: LoginDto): Promise<AuthRespuestaDto> {
    const response = await api.post<RespuestaDto<AuthRespuestaDto>>('/auth/login', dto);
    const data = response.data.data!;

    // Guardar tokens
    localStorage.setItem('token', data.token);
    localStorage.setItem('refreshToken', data.refreshToken);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));

    return data;
  },

  async registro(dto: RegistroDto): Promise<RegistroRespuestaDto> {
    const response = await api.post<RespuestaDto<RegistroRespuestaDto>>('/auth/registro', dto);
    const data = response.data.data!;
    // NO guardamos tokens - el usuario debe verificar su email primero
    return data;
  },

  async refresh(dto: RefreshTokenDto): Promise<AuthRespuestaDto> {
    const response = await api.post<RespuestaDto<AuthRespuestaDto>>('/auth/refresh', dto);
    const data = response.data.data!;

    localStorage.setItem('token', data.token);
    localStorage.setItem('refreshToken', data.refreshToken);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));

    return data;
  },

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      try {
        await api.post('/auth/logout', { refreshToken });
      } catch {
        // Ignorar errores al cerrar sesión
      }
    }

    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('usuario');
  },

  async validarToken(): Promise<boolean> {
    try {
      await api.get<RespuestaDto<boolean>>('/auth/validar');
      return true;
    } catch {
      return false;
    }
  },

  // Valida el token actual y refresca para obtener datos actualizados del usuario
  async validarORefrescarToken(): Promise<UsuarioAutenticado | null> {
    const token = localStorage.getItem('token');
    const refreshToken = localStorage.getItem('refreshToken');

    // Si no hay tokens, no hay sesion
    if (!token || !refreshToken) {
      this.limpiarSesion();
      return null;
    }

    // Siempre hacer refresh para obtener datos actualizados (plan, permisos, etc.)
    try {
      const data = await this.refresh({ refreshToken });
      return data.usuario;
    } catch {
      // Refresh fallo, limpiar sesion
      this.limpiarSesion();
      return null;
    }
  },

  getUsuarioGuardado(): UsuarioAutenticado | null {
    const usuarioStr = localStorage.getItem('usuario');
    if (usuarioStr) {
      try {
        return JSON.parse(usuarioStr);
      } catch {
        return null;
      }
    }
    return null;
  },

  getToken(): string | null {
    return localStorage.getItem('token');
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem('token');
  },

  // Limpiar sesion localmente sin llamar al backend
  limpiarSesion(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('usuario');
  },

  // Forzar refresh del token para obtener datos actualizados del usuario (plan, permisos, etc.)
  async forzarRefresh(): Promise<UsuarioAutenticado | null> {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      return null;
    }
    try {
      const data = await this.refresh({ refreshToken });
      return data.usuario;
    } catch {
      return this.getUsuarioGuardado();
    }
  },

  // Verificar email con token
  async verificarEmail(token: string): Promise<void> {
    await api.get<RespuestaDto<boolean>>(`/auth/verificar-email?token=${token}`);
  },

  // Reenviar correo de verificacion
  async reenviarVerificacion(email: string): Promise<void> {
    await api.post<RespuestaDto<boolean>>('/auth/reenviar-verificacion', { email });
  },
};
