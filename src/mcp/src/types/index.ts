// Tipos principales del MCP Server

export * from './llm.types.js';
export * from './session.types.js';
export * from './tools.types.js';

// Enums
export enum Canal {
  WEB = 'web',
  WHATSAPP = 'whatsapp'
}

export enum Plan {
  GRATUITO = 'gratuito',
  PRO = 'pro',
  ENTERPRISE = 'enterprise'
}

export enum EstadoPedido {
  PENDIENTE = 'pendiente',
  CONFIRMADO = 'confirmado',
  EN_PROCESO = 'en_proceso',
  ENVIADO = 'enviado',
  ENTREGADO = 'entregado',
  CANCELADO = 'cancelado'
}

// Interfaces de Request/Response
export interface ChatRequest {
  mensaje: string;
  sessionId: string;
  tenantId: number;
  canal: Canal;
  userId?: number;           // Para canal web
  clienteWhatsapp?: string;  // Para canal whatsapp
  imagenUrl?: string;        // Para OCR (Enterprise)
}

export interface ChatResponse {
  respuesta: string;
  sessionId: string;
  intentDetectado?: string;
  accionesEjecutadas: string[];
  usoIa: boolean;
  tokensUsados?: number;
  datosAdicionales?: Record<string, unknown>;
}

// Interfaces de Tenant y Usuario
export interface TenantInfo {
  id: number;
  nombre: string;
  plan: Plan;
  activo: boolean;
  configuracion?: TenantConfiguracion;
}

export interface TenantConfiguracion {
  nombreNegocio: string;
  horarioAtencion?: string;
  direccion?: string;
  telefono?: string;
  email?: string;
  zonaEntrega?: string[];
  metodosPago?: string[];
  mensajeBienvenida?: string;
}

export interface UsuarioInfo {
  id: number;
  tenantId: number;
  nombre: string;
  email: string;
  rol: string;
}

// Interface para clientes de WhatsApp
export interface ClienteWhatsApp {
  id?: number;
  tenantId: number;
  nombre: string;
  telefono: string;
  email?: string;
  direccion?: string;
  nit?: string;
  tipoCliente?: 'persona' | 'empresa';
  numeroWhatsapp: string;
  activo: boolean;
  fechaRegistro?: Date;
}

// Interface para productos (coincide con ProductoDto del API)
export interface Producto {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string;
  marca?: string;
  categoriaId?: number;
  categoriaNombre?: string;
  unidadMedida?: string;
  precioCosto: number;
  precioVenta: number;
  porcentajeIVA?: number;
  stockActual: number;
  stockMinimo?: number;
  estado?: string;
  imagenUrl?: string;
  fechaCreacion?: string;
}

// Interface para items de pedido
export interface PedidoItem {
  productoId: number;
  cantidad: number;
  precioUnitario?: number;
  precioEspecial?: number;
  descuento?: number;
}

// Interface para pedidos
export interface Pedido {
  id?: number;
  tenantId: number;
  clienteId: number;
  numeroPedido?: string;
  items: PedidoItem[];
  subtotal: number;
  impuestos: number;
  descuentoTotal?: number;
  total: number;
  estado: EstadoPedido;
  notas?: string;
  direccionEntrega?: string;
  metodoPago?: string;
  fechaEntrega?: Date;
  fechaCreacion?: Date;
}

// Interface para uso de IA (tracking)
export interface UsoIA {
  tenantId: number;
  mes: number;
  anio: number;
  mensajesUsados: number;
  limite: number;
  excedido: boolean;
}

// Interface de respuesta estándar del API .NET
export interface ApiResponse<T> {
  exito: boolean;
  mensaje?: string;
  data?: T;
  errores?: string[];
}

// Interface para paginación
export interface PaginacionResultado<T> {
  items: T[];
  totalItems: number;
  paginaActual: number;
  totalPaginas: number;
  itemsPorPagina: number;
}

// Interface para estadísticas
export interface EstadisticasVentas {
  periodo: string;
  totalVentas: number;
  cantidadPedidos: number;
  ticketPromedio: number;
  comparacionAnterior?: {
    porcentaje: number;
    tendencia: 'alza' | 'baja' | 'estable';
  };
}

// Interface para alertas de negocio
export interface AlertaNegocio {
  tipo: 'stock_bajo' | 'vencimiento' | 'deuda' | 'inactividad' | 'otro';
  prioridad: 'alta' | 'media' | 'baja';
  mensaje: string;
  datos?: Record<string, unknown>;
}
