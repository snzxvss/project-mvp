// Tipos para el sistema de Tools

import type { Canal, Plan } from './index.js';
import type { LLMToolDefinition } from './llm.types.js';
import type { Session } from './session.types.js';

// Categorías de tools
export type ToolCategory =
  | 'productos'
  | 'inventario'
  | 'pedidos'
  | 'clientes'
  | 'estadisticas'
  | 'negocio'
  | 'ocr'
  | 'recomendaciones'
  | 'dashboard';

// Canales donde la tool está disponible
export type ToolAvailability = Canal | 'ambos';

// Planes que pueden usar la tool
export type ToolPlanRequirement = Plan | 'todos';

// Contexto de ejecución de una tool
export interface ToolContext {
  session: Session;
  tenantId: number;
  canal: Canal;
  plan: Plan;
  userId?: number;
  clienteId?: number;
}

// Resultado de ejecución de una tool
export interface ToolResult<T = unknown> {
  exito: boolean;
  datos?: T;
  mensaje?: string;
  error?: string;
  // Para respuestas formateadas para el LLM
  respuestaLLM?: string;
}

// Metadata de una tool
export interface ToolMetadata {
  nombre: string;
  descripcion: string;
  categoria: ToolCategory;
  disponibleEn: ToolAvailability;
  planesPermitidos: ToolPlanRequirement[];
  requiereCliente?: boolean;
  esEnterprise?: boolean;
}

// Interface base para todas las tools
export interface ITool<TParams = unknown, TResult = unknown> {
  readonly metadata: ToolMetadata;

  // Definición para el LLM
  getDefinition(): LLMToolDefinition;

  // Validar parámetros
  validarParametros(params: unknown): params is TParams;

  // Ejecutar la tool
  ejecutar(params: TParams, context: ToolContext): Promise<ToolResult<TResult>>;

  // Verificar si la tool está disponible para el contexto
  estaDisponible(context: ToolContext): boolean;
}

// Tipo para parámetros de búsqueda
export interface BusquedaParams {
  query?: string;
  limite?: number;
  offset?: number;
}

// Tipo para parámetros con periodo
export interface PeriodoParams {
  fechaInicio?: string;
  fechaFin?: string;
  periodo?: 'dia' | 'semana' | 'mes' | 'anio';
}

// Tipos específicos de parámetros por tool

export interface BuscarProductosParams extends BusquedaParams {
  categoriaId?: number;
  precioMin?: number;
  precioMax?: number;
  soloConStock?: boolean;
}

export interface ConsultarStockParams {
  productoId: number;
}

export interface VerificarDisponibilidadParams {
  productoId: number;
  cantidad: number;
}

export interface CrearPedidoParams {
  clienteId: number;
  items: Array<{
    productoId: number;
    cantidad: number;
    precioEspecial?: number;
  }>;
  notas?: string;
  direccionEntrega?: string;
  fechaEntrega?: string;
}

export interface BuscarClienteParams extends BusquedaParams {
  telefono?: string;
  nit?: string;
}

export interface RegistrarClienteParams {
  nombre: string;
  telefono: string;
  email?: string;
  direccion?: string;
  nit?: string;
  tipoCliente?: 'persona' | 'empresa';
}

export interface EstadisticasVentasParams extends PeriodoParams {
  agruparPor?: 'dia' | 'semana' | 'mes';
  categoriaId?: number;
  vendedorId?: number;
}

export interface TopProductosParams extends PeriodoParams {
  limite?: number;
  por?: 'cantidad' | 'valor';
}

export interface ClientesFrecuentesParams extends PeriodoParams {
  limite?: number;
}

export interface ClientesInactivosParams {
  dias: number;
  limite?: number;
}

export interface ProcesarImagenOCRParams {
  imagenUrl: string;
  tipo?: 'general' | 'factura_proveedor' | 'lista_productos' | 'documento';
}

export interface RecomendarProductosParams {
  clienteId: number;
  limite?: number;
}

// Registry de tools
export interface IToolRegistry {
  registrar(tool: ITool): void;
  obtener(nombre: string): ITool | undefined;
  obtenerPorCategoria(categoria: ToolCategory): ITool[];
  obtenerDisponibles(context: ToolContext): ITool[];
  obtenerDefiniciones(context: ToolContext): LLMToolDefinition[];
  ejecutar(nombre: string, params: unknown, context: ToolContext): Promise<ToolResult>;
}
