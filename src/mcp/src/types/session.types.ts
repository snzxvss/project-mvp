// Tipos para manejo de sesiones (Redis)

import type { Canal, Plan, PedidoItem, ClienteWhatsApp } from './index.js';
import type { LLMMessage } from './llm.types.js';

export interface SessionState {
  // Estado de la máquina de estados para flujo genérico
  estado: SessionFlowState;

  // Datos temporales del flujo
  datosTemporales?: Record<string, unknown>;

  // Intent detectado actualmente
  intentActual?: string;

  // Última intención procesada
  ultimaIntencion?: string;
}

export type SessionFlowState =
  | 'idle'
  | 'esperando_producto'
  | 'esperando_cantidad'
  | 'esperando_confirmacion'
  | 'esperando_datos_cliente'
  | 'esperando_direccion'
  | 'esperando_metodo_pago';

export interface Session {
  id: string;
  tenantId: number;
  canal: Canal;
  plan: Plan;

  // Identificación del usuario/cliente
  userId?: number;               // Para canal web
  clienteId?: number;            // Cliente identificado
  clienteWhatsapp?: string;      // Número de WhatsApp
  clienteInfo?: ClienteWhatsApp; // Info del cliente

  // Estado de la conversación
  state: SessionState;

  // Historial de mensajes (para contexto del LLM)
  mensajes: LLMMessage[];

  // Carrito de compras en construcción
  carrito: CarritoItem[];

  // Tracking de uso
  mensajesIAUsados: number;

  // Timestamps
  creadoEn: Date;
  actualizadoEn: Date;
  expiraEn: Date;
}

export interface CarritoItem extends PedidoItem {
  productoNombre?: string;
  subtotal?: number;
}

export interface SessionCreateParams {
  tenantId: number;
  canal: Canal;
  plan: Plan;
  userId?: number;
  clienteWhatsapp?: string;
}

export interface SessionUpdateParams {
  state?: Partial<SessionState>;
  mensajes?: LLMMessage[];
  carrito?: CarritoItem[];
  clienteId?: number;
  clienteInfo?: ClienteWhatsApp;
  mensajesIAUsados?: number;
}

// Configuración de sesión
export interface SessionConfig {
  ttlSeconds: number;         // Tiempo de vida de la sesión
  maxMensajes: number;        // Máximo mensajes en historial
  maxCarritoItems: number;    // Máximo items en carrito
}

// Interface para el servicio de sesiones
export interface ISessionService {
  crear(params: SessionCreateParams): Promise<Session>;
  obtener(sessionId: string): Promise<Session | null>;
  actualizar(sessionId: string, params: SessionUpdateParams): Promise<Session | null>;
  eliminar(sessionId: string): Promise<boolean>;
  extenderTTL(sessionId: string): Promise<boolean>;

  // Metodos especificos
  agregarMensaje(sessionId: string, mensaje: LLMMessage): Promise<Session | null>;
  agregarItemCarrito(sessionId: string, item: CarritoItem): Promise<Session | null>;
  limpiarCarrito(sessionId: string): Promise<Session | null>;
  actualizarEstado(sessionId: string, estado: SessionFlowState): Promise<Session | null>;
}
