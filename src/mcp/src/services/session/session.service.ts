// Servicio de Sesiones - Manejo de sesiones con Redis

import Redis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../../config/index.js';
import { logger } from '../logger.js';
import { Canal, Plan } from '../../types/index.js';
import type {
  Session,
  SessionCreateParams,
  SessionUpdateParams,
  SessionConfig,
  SessionFlowState,
  CarritoItem,
  ISessionService,
} from '../../types/session.types.js';
import type { LLMMessage } from '../../types/llm.types.js';

// Configuración de sesión
const sessionConfig: SessionConfig = {
  ttlSeconds: config.session.ttlSeconds,
  maxMensajes: config.session.maxMensajes,
  maxCarritoItems: config.session.maxCarritoItems,
};

// Cliente Redis
let redis: Redis | null = null;

/**
 * Inicializa la conexión a Redis
 */
async function getRedis(): Promise<Redis> {
  if (!redis) {
    redis = new Redis(config.redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        if (times > 3) {
          logger.error('Redis: Máximo de reintentos alcanzado');
          return null;
        }
        return Math.min(times * 200, 2000);
      },
    });

    redis.on('connect', () => {
      logger.info('Redis: Conectado');
    });

    redis.on('error', (err) => {
      logger.error('Redis: Error', err);
    });
  }

  return redis;
}

/**
 * Genera la key de Redis para una sesión
 */
function getSessionKey(sessionId: string): string {
  return `mcp:session:${sessionId}`;
}

/**
 * Crea una nueva sesión
 */
export async function crearSesion(params: SessionCreateParams): Promise<Session> {
  const client = await getRedis();
  const sessionId = uuidv4();
  const ahora = new Date();

  const session: Session = {
    id: sessionId,
    tenantId: params.tenantId,
    canal: params.canal,
    plan: params.plan,
    userId: params.userId,
    clienteWhatsapp: params.clienteWhatsapp,
    state: {
      estado: 'idle',
    },
    mensajes: [],
    carrito: [],
    mensajesIAUsados: 0,
    creadoEn: ahora,
    actualizadoEn: ahora,
    expiraEn: new Date(ahora.getTime() + sessionConfig.ttlSeconds * 1000),
  };

  const key = getSessionKey(sessionId);
  await client.setex(key, sessionConfig.ttlSeconds, JSON.stringify(session));

  logger.debug(`Sesión creada: ${sessionId} (tenant: ${params.tenantId}, canal: ${params.canal})`);

  return session;
}

/**
 * Obtiene una sesión por su ID
 */
export async function obtenerSesion(sessionId: string): Promise<Session | null> {
  const client = await getRedis();
  const key = getSessionKey(sessionId);
  const data = await client.get(key);

  if (!data) {
    return null;
  }

  try {
    const session = JSON.parse(data) as Session;
    // Convertir strings a Date
    session.creadoEn = new Date(session.creadoEn);
    session.actualizadoEn = new Date(session.actualizadoEn);
    session.expiraEn = new Date(session.expiraEn);
    return session;
  } catch (error) {
    logger.error(`Error al parsear sesión ${sessionId}:`, error);
    return null;
  }
}

/**
 * Actualiza una sesión existente
 */
export async function actualizarSesion(
  sessionId: string,
  params: SessionUpdateParams
): Promise<Session | null> {
  const client = await getRedis();
  const session = await obtenerSesion(sessionId);

  if (!session) {
    return null;
  }

  // Actualizar campos
  if (params.state) {
    session.state = { ...session.state, ...params.state };
  }

  if (params.mensajes) {
    // Limitar cantidad de mensajes
    session.mensajes = params.mensajes.slice(-sessionConfig.maxMensajes);
  }

  if (params.carrito) {
    session.carrito = params.carrito.slice(0, sessionConfig.maxCarritoItems);
  }

  if (params.clienteId !== undefined) {
    session.clienteId = params.clienteId;
  }

  if (params.clienteInfo) {
    session.clienteInfo = params.clienteInfo;
  }

  if (params.mensajesIAUsados !== undefined) {
    session.mensajesIAUsados = params.mensajesIAUsados;
  }

  session.actualizadoEn = new Date();

  // Guardar
  const key = getSessionKey(sessionId);
  const ttl = await client.ttl(key);
  await client.setex(key, ttl > 0 ? ttl : sessionConfig.ttlSeconds, JSON.stringify(session));

  return session;
}

/**
 * Elimina una sesión
 */
export async function eliminarSesion(sessionId: string): Promise<boolean> {
  const client = await getRedis();
  const key = getSessionKey(sessionId);
  const result = await client.del(key);
  return result > 0;
}

/**
 * Extiende el TTL de una sesión
 */
export async function extenderTTL(sessionId: string): Promise<boolean> {
  const client = await getRedis();
  const key = getSessionKey(sessionId);
  const result = await client.expire(key, sessionConfig.ttlSeconds);
  return result === 1;
}

/**
 * Agrega un mensaje al historial de la sesión
 */
export async function agregarMensaje(
  sessionId: string,
  mensaje: LLMMessage
): Promise<Session | null> {
  const session = await obtenerSesion(sessionId);
  if (!session) {
    return null;
  }

  session.mensajes.push(mensaje);

  // Limitar cantidad de mensajes
  if (session.mensajes.length > sessionConfig.maxMensajes) {
    // Mantener el primer mensaje (system) y los últimos N-1
    const systemMsg = session.mensajes[0];
    if (systemMsg?.role === 'system') {
      session.mensajes = [systemMsg, ...session.mensajes.slice(-(sessionConfig.maxMensajes - 1))];
    } else {
      session.mensajes = session.mensajes.slice(-sessionConfig.maxMensajes);
    }
  }

  return actualizarSesion(sessionId, { mensajes: session.mensajes });
}

/**
 * Agrega un item al carrito
 */
export async function agregarItemCarrito(
  sessionId: string,
  item: CarritoItem
): Promise<Session | null> {
  const session = await obtenerSesion(sessionId);
  if (!session) {
    return null;
  }

  // Buscar si el producto ya está en el carrito
  const existente = session.carrito.find((i) => i.productoId === item.productoId);
  if (existente) {
    existente.cantidad += item.cantidad;
    existente.subtotal = (existente.precioUnitario || 0) * existente.cantidad;
  } else {
    item.subtotal = (item.precioUnitario || 0) * item.cantidad;
    session.carrito.push(item);
  }

  return actualizarSesion(sessionId, { carrito: session.carrito });
}

/**
 * Limpia el carrito de la sesión
 */
export async function limpiarCarrito(sessionId: string): Promise<Session | null> {
  return actualizarSesion(sessionId, { carrito: [] });
}

/**
 * Actualiza el estado del flujo de la sesión
 */
export async function actualizarEstado(
  sessionId: string,
  estado: SessionFlowState
): Promise<Session | null> {
  return actualizarSesion(sessionId, {
    state: { estado },
  });
}

/**
 * Obtiene o crea una sesión para un cliente de WhatsApp
 */
export async function obtenerOCrearSesionWhatsApp(
  tenantId: number,
  clienteWhatsapp: string,
  plan: Plan
): Promise<Session> {
  const client = await getRedis();

  // Buscar sesión existente por número de WhatsApp
  const pattern = `mcp:session:*`;
  const keys = await client.keys(pattern);

  for (const key of keys) {
    const data = await client.get(key);
    if (data) {
      try {
        const session = JSON.parse(data) as Session;
        if (session.tenantId === tenantId && session.clienteWhatsapp === clienteWhatsapp) {
          // Extender TTL y retornar
          await extenderTTL(session.id);
          session.creadoEn = new Date(session.creadoEn);
          session.actualizadoEn = new Date(session.actualizadoEn);
          session.expiraEn = new Date(session.expiraEn);
          return session;
        }
      } catch {
        // Ignorar errores de parseo
      }
    }
  }

  // Crear nueva sesión
  return crearSesion({
    tenantId,
    canal: Canal.WHATSAPP,
    plan,
    clienteWhatsapp,
  });
}

// Exportar servicio completo
export const sessionService: ISessionService = {
  crear: crearSesion,
  obtener: obtenerSesion,
  actualizar: actualizarSesion,
  eliminar: eliminarSesion,
  extenderTTL,
  agregarMensaje,
  agregarItemCarrito,
  limpiarCarrito,
  actualizarEstado,
};

export default sessionService;
