import axios from 'axios';
import type {
  SuperAdminLoginDto,
  SuperAdminAuthRespuesta,
  SuperAdminDto,
  TenantListDto,
  TenantDetalleDto,
  TenantCrearDto,
  TenantActualizarDto,
  TenantCambiarEstadoDto,
  PlanListDto,
  PagoListDto,
  PagoResumenDto,
  ProxyPoolDto,
  ProxyPoolCrearDto,
  WhatsAppSesionDto,
  WhatsAppEstadisticasDto,
  AuditLogDto,
  DashboardDto,
  TendenciasDto,
  ActividadRecienteDto,
  PaginacionResultado,
  RespuestaDto,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '';

const superAdminApi = axios.create({
  baseURL: `${API_BASE}/api/super-admin`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token
superAdminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('superadmin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para manejar errores de auth
superAdminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('superadmin_token');
      localStorage.removeItem('superadmin_user');
      window.location.href = '/super-admin/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const superAdminAuthApi = {
  async login(dto: SuperAdminLoginDto): Promise<SuperAdminAuthRespuesta> {
    const response = await superAdminApi.post<RespuestaDto<SuperAdminAuthRespuesta>>('/auth/login', dto);
    return response.data.data!;
  },

  async refresh(refreshToken: string): Promise<SuperAdminAuthRespuesta> {
    const response = await superAdminApi.post<RespuestaDto<SuperAdminAuthRespuesta>>('/auth/refresh', { refreshToken });
    return response.data.data!;
  },

  async logout(refreshToken: string): Promise<void> {
    await superAdminApi.post('/auth/logout', { refreshToken });
  },

  async me(): Promise<SuperAdminDto> {
    const response = await superAdminApi.get<RespuestaDto<SuperAdminDto>>('/auth/me');
    return response.data.data!;
  },

  async validarLicencia(licencia: string): Promise<boolean> {
    const response = await superAdminApi.post<RespuestaDto<boolean>>('/auth/validar-licencia', { licencia });
    return response.data.data!;
  },
};

// Tenants
export const superAdminTenantsApi = {
  async obtenerTodos(params?: {
    pageNumber?: number;
    pageSize?: number;
    busqueda?: string;
    estado?: string;
  }): Promise<PaginacionResultado<TenantListDto>> {
    const response = await superAdminApi.get<RespuestaDto<PaginacionResultado<TenantListDto>>>('/tenants', { params });
    return response.data.data!;
  },

  async obtenerPorId(id: number): Promise<TenantDetalleDto> {
    const response = await superAdminApi.get<RespuestaDto<TenantDetalleDto>>(`/tenants/${id}`);
    return response.data.data!;
  },

  async crear(dto: TenantCrearDto): Promise<TenantDetalleDto> {
    const response = await superAdminApi.post<RespuestaDto<TenantDetalleDto>>('/tenants', dto);
    return response.data.data!;
  },

  async actualizar(id: number, dto: TenantActualizarDto): Promise<TenantDetalleDto> {
    const response = await superAdminApi.put<RespuestaDto<TenantDetalleDto>>(`/tenants/${id}`, dto);
    return response.data.data!;
  },

  async cambiarEstado(id: number, dto: TenantCambiarEstadoDto): Promise<TenantDetalleDto> {
    const response = await superAdminApi.patch<RespuestaDto<TenantDetalleDto>>(`/tenants/${id}/estado`, dto);
    return response.data.data!;
  },

  async impersonar(id: number): Promise<string> {
    const response = await superAdminApi.post<RespuestaDto<{ token: string }>>(`/tenants/${id}/impersonar`);
    return response.data.data!.token;
  },
};

// Planes
export const superAdminPlanesApi = {
  async obtenerTodos(): Promise<PlanListDto[]> {
    const response = await superAdminApi.get<RespuestaDto<PlanListDto[]>>('/planes');
    return response.data.data!;
  },

  async obtenerPorId(id: number): Promise<PlanListDto> {
    const response = await superAdminApi.get<RespuestaDto<PlanListDto>>(`/planes/${id}`);
    return response.data.data!;
  },
};

// Pagos
export const superAdminPagosApi = {
  async obtenerTodos(params?: {
    pageNumber?: number;
    pageSize?: number;
    tenantId?: number;
    estado?: string;
    fechaDesde?: string;
    fechaHasta?: string;
  }): Promise<PaginacionResultado<PagoListDto>> {
    const response = await superAdminApi.get<RespuestaDto<PaginacionResultado<PagoListDto>>>('/pagos', { params });
    return response.data.data!;
  },

  async obtenerResumen(params?: {
    fechaDesde?: string;
    fechaHasta?: string;
  }): Promise<PagoResumenDto> {
    const response = await superAdminApi.get<RespuestaDto<PagoResumenDto>>('/pagos/resumen', { params });
    return response.data.data!;
  },
};

// Proxies
export const superAdminProxiesApi = {
  async obtenerTodos(params?: {
    pageNumber?: number;
    pageSize?: number;
    estado?: string;
  }): Promise<PaginacionResultado<ProxyPoolDto>> {
    const response = await superAdminApi.get<RespuestaDto<PaginacionResultado<ProxyPoolDto>>>('/proxies', { params });
    return response.data.data!;
  },

  async crear(dto: ProxyPoolCrearDto): Promise<ProxyPoolDto> {
    const response = await superAdminApi.post<RespuestaDto<ProxyPoolDto>>('/proxies', dto);
    return response.data.data!;
  },

  async eliminar(id: number): Promise<void> {
    await superAdminApi.delete(`/proxies/${id}`);
  },

  async validar(id: number): Promise<{ exitoso: boolean; latencia?: number; error?: string }> {
    const response = await superAdminApi.post<RespuestaDto<{ exitoso: boolean; latencia?: number; error?: string }>>(`/proxies/${id}/validar`);
    return response.data.data!;
  },

  async liberar(id: number): Promise<void> {
    await superAdminApi.post(`/proxies/${id}/liberar`);
  },
};

// WhatsApp
export const superAdminWhatsAppApi = {
  async obtenerSesiones(params?: {
    pageNumber?: number;
    pageSize?: number;
    estado?: string;
  }): Promise<PaginacionResultado<WhatsAppSesionDto>> {
    const response = await superAdminApi.get<RespuestaDto<PaginacionResultado<WhatsAppSesionDto>>>('/whatsapp/sesiones', { params });
    return response.data.data!;
  },

  async obtenerEstadisticas(): Promise<WhatsAppEstadisticasDto> {
    const response = await superAdminApi.get<RespuestaDto<WhatsAppEstadisticasDto>>('/whatsapp/estadisticas');
    return response.data.data!;
  },

  async desconectar(id: number): Promise<void> {
    await superAdminApi.post(`/whatsapp/sesiones/${id}/desconectar`);
  },

  async rotarProxy(id: number, nuevoProxyId?: number): Promise<WhatsAppSesionDto> {
    const response = await superAdminApi.post<RespuestaDto<WhatsAppSesionDto>>(`/whatsapp/sesiones/${id}/rotar-proxy`, { nuevoProxyId });
    return response.data.data!;
  },
};

// Audit
export const superAdminAuditApi = {
  async obtenerTodos(params?: {
    pageNumber?: number;
    pageSize?: number;
    tenantId?: number;
    tabla?: string;
    accion?: string;
    fechaDesde?: string;
    fechaHasta?: string;
  }): Promise<PaginacionResultado<AuditLogDto>> {
    const response = await superAdminApi.get<RespuestaDto<PaginacionResultado<AuditLogDto>>>('/audit', { params });
    return response.data.data!;
  },
};

// Dashboard
export const superAdminDashboardApi = {
  async obtenerDashboard(): Promise<DashboardDto> {
    const response = await superAdminApi.get<RespuestaDto<DashboardDto>>('/dashboard');
    return response.data.data!;
  },

  async obtenerTendencias(dias?: number): Promise<TendenciasDto> {
    const response = await superAdminApi.get<RespuestaDto<TendenciasDto>>('/dashboard/tendencias', { params: { dias } });
    return response.data.data!;
  },

  async obtenerActividad(limite?: number): Promise<ActividadRecienteDto[]> {
    const response = await superAdminApi.get<RespuestaDto<ActividadRecienteDto[]>>('/dashboard/actividad', { params: { limite } });
    return response.data.data!;
  },
};

export default superAdminApi;
