// Auth types
export interface SuperAdminLoginDto {
  email: string;
  password: string;
  licencia: string;
}

export interface SuperAdminDto {
  id: number;
  email: string;
  nombre: string;
  rol: string;
  estado: string;
  ultimoAcceso?: string;
  fechaCreacion: string;
}

export interface SuperAdminAuthRespuesta {
  token: string;
  refreshToken: string;
  expiracion: string;
  usuario: SuperAdminDto;
}

// Tenant types
export interface TenantListDto {
  id: number;
  codigo: string;
  nombre: string;
  nit?: string;
  estado: string;
  planActual?: string;
  totalUsuarios: number;
  ultimoAcceso?: string;
  fechaCreacion: string;
}

export interface TenantDetalleDto {
  id: number;
  codigo: string;
  nombre: string;
  nit?: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  logo?: string;
  estado: string;
  ultimoAcceso?: string;
  fechaCreacion: string;
  suscripcionActual?: SuscripcionDetalleDto;
  totalUsuarios: number;
  totalProductos: number;
  totalPedidos: number;
  totalClientes: number;
  whatsAppSesion?: WhatsAppSesionResumenDto;
}

export interface SuscripcionDetalleDto {
  id: number;
  planId: number;
  planNombre: string;
  precioMensual: number;
  fechaInicio: string;
  fechaFin?: string;
  estado: string;
  limiteUsuarios?: number;
  limiteProductos?: number;
}

export interface WhatsAppSesionResumenDto {
  id: number;
  numero?: string;
  estado: string;
  ultimaConexion?: string;
}

export interface TenantCrearDto {
  nombre: string;
  nit?: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  adminEmail: string;
  adminPassword: string;
  adminNombre: string;
  planId: number;
}

export interface TenantActualizarDto {
  nombre: string;
  nit?: string;
  email?: string;
  telefono?: string;
  direccion?: string;
}

export interface TenantCambiarEstadoDto {
  estado: string;
  motivo?: string;
}

// Plan types
export interface PlanListDto {
  id: number;
  nombre: string;
  descripcion?: string;
  precioMensual: number;
  precioAnual?: number;
  limiteUsuarios?: number;
  limiteProductos?: number;
  limiteBodegas?: number;
  activo: boolean;
  totalSuscriptores: number;
  modulos: string[];
}

// Pago types
export interface PagoListDto {
  id: number;
  tenantId: number;
  tenantNombre: string;
  suscripcionId: number;
  planNombre: string;
  monto: number;
  moneda?: string;
  metodoPago?: string;
  referenciaExterna?: string;
  estado: string;
  fechaPago?: string;
  fechaCreacion: string;
}

export interface PagoResumenDto {
  totalRecaudado: number;
  totalPendiente: number;
  cantidadPagosExitosos: number;
  cantidadPagosPendientes: number;
  cantidadPagosFallidos: number;
  mrr: number;
  arr: number;
  porPlan: PagosPorPlanDto[];
  tendenciaMensual: PagoMensualDto[];
}

export interface PagosPorPlanDto {
  planNombre: string;
  cantidadSuscriptores: number;
  ingresoMensual: number;
}

export interface PagoMensualDto {
  anio: number;
  mes: number;
  total: number;
  cantidadPagos: number;
}

// Proxy types
export interface ProxyPoolDto {
  id: number;
  url: string;
  proveedor?: string;
  region?: string;
  estado: string;
  tenantAsignadoId?: number;
  tenantAsignadoNombre?: string;
  latencia?: number;
  errores?: number;
  ultimaValidacion?: string;
  fechaCreacion: string;
}

export interface ProxyPoolCrearDto {
  url: string;
  proveedor?: string;
  region?: string;
}

// WhatsApp types
export interface WhatsAppSesionDto {
  id: number;
  tenantId: number;
  tenantNombre: string;
  numero?: string;
  estado: string;
  proxyId?: number;
  proxyUrl?: string;
  qrcode?: string;
  ultimaConexion?: string;
  ultimoMensaje?: string;
  mensajesEnviados: number;
  mensajesRecibidos: number;
  fechaCreacion: string;
}

export interface WhatsAppEstadisticasDto {
  totalSesiones: number;
  sesionesConectadas: number;
  sesionesDesconectadas: number;
  sesionesConError: number;
  proxiesDisponibles: number;
  proxiesEnUso: number;
  mensajesTotalesHoy: number;
  mensajesTotalesMes: number;
}

// Audit types
export interface AuditLogDto {
  id: number;
  tabla: string;
  registroId?: string;
  accion: string;
  valoresAnteriores?: string;
  valoresNuevos?: string;
  tenantId?: number;
  tenantNombre?: string;
  usuarioId?: number;
  usuarioNombre?: string;
  ip?: string;
  fecha: string;
}

// Dashboard types
export interface DashboardDto {
  mrr: number;
  arr: number;
  tenantsActivos: number;
  tenantsTotales: number;
  usuariosTotales: number;
  pagosPendientes: number;
  montoPendiente: number;
  sesionesWAActivas: number;
  sesionesWATotales: number;
  proxiesDisponibles: number;
  proxiesTotales: number;
  nuevosTenantsMes: number;
  tenantsCanceladosMes: number;
  crecimientoMRR: number;
  actividadReciente: ActividadRecienteDto[];
}

export interface ActividadRecienteDto {
  tipo: string;
  descripcion: string;
  tenantId?: number;
  tenantNombre?: string;
  monto?: number;
  fecha: string;
}

export interface TendenciasDto {
  tenantsNuevosPorDia: MetricaDiariaDto[];
  ingresosPorDia: MetricaDiariaDto[];
  mensajesWAPorDia: MetricaDiariaDto[];
}

export interface MetricaDiariaDto {
  fecha: string;
  valor: number;
}

// Pagination
export interface PaginacionResultado<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface RespuestaDto<T> {
  exito: boolean;
  mensaje?: string;
  data?: T;
  errores?: string[];
}
