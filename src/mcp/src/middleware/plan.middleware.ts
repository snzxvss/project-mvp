// Middleware de Plan - Verificación de plan y límites de uso

import type { Request, Response, NextFunction } from 'express';
import { Plan, Canal, type UsoIA } from '../types/index.js';
import { config } from '../config/index.js';
import { logger } from '../services/logger.js';

// Extender Request para incluir información de uso
declare global {
  namespace Express {
    interface Request {
      usoIA?: UsoIA;
      puedeUsarIA?: boolean;
      procesoConIA?: boolean;
    }
  }
}

// Cache de uso de IA por tenant (en producción usar Redis)
const usoCache = new Map<string, UsoIA>();

/**
 * Obtiene la key de cache para el mes actual
 */
function getCacheKey(tenantId: number): string {
  const fecha = new Date();
  return `${tenantId}-${fecha.getFullYear()}-${fecha.getMonth() + 1}`;
}

/**
 * Middleware de Plan
 * Verifica los límites de uso de IA según el plan del tenant
 */
export function planMiddleware(req: Request, res: Response, next: NextFunction): void {
  try {
    const tenant = req.tenant;
    if (!tenant) {
      res.status(400).json({
        exito: false,
        error: 'Información del tenant no disponible',
      });
      return;
    }

    const canal = (req.body?.canal as Canal) || Canal.WEB;
    const plan = tenant.plan;

    // Obtener uso actual del mes
    const cacheKey = getCacheKey(tenant.id);
    let uso = usoCache.get(cacheKey);

    if (!uso) {
      // Inicializar uso para este mes
      uso = {
        tenantId: tenant.id,
        mes: new Date().getMonth() + 1,
        anio: new Date().getFullYear(),
        mensajesUsados: 0,
        limite: obtenerLimiteMensajes(plan),
        excedido: false,
      };
      usoCache.set(cacheKey, uso);
    }

    // Verificar si puede usar IA
    let puedeUsarIA = false;

    switch (plan) {
      case Plan.GRATUITO:
        // Plan Gratuito: Solo procesador genérico en WhatsApp, sin IA
        puedeUsarIA = canal === Canal.WEB ? false : false;
        break;

      case Plan.PRO:
        // Plan Pro: IA con límite de 500 mensajes/mes
        if (canal === Canal.WEB) {
          // Web siempre tiene IA (si tiene acceso)
          puedeUsarIA = !uso.excedido && uso.mensajesUsados < uso.limite;
        } else {
          // WhatsApp con IA limitada
          puedeUsarIA = !uso.excedido && uso.mensajesUsados < uso.limite;
        }
        break;

      case Plan.ENTERPRISE:
        // Enterprise: IA sin límite
        puedeUsarIA = true;
        break;
    }

    // Agregar información al request
    req.usoIA = uso;
    req.puedeUsarIA = puedeUsarIA;

    logger.debug(
      `Plan check: tenant=${tenant.id}, plan=${plan}, canal=${canal}, ` +
      `uso=${uso.mensajesUsados}/${uso.limite}, puedeUsarIA=${puedeUsarIA}`
    );

    next();
  } catch (error) {
    logger.error('Error en plan middleware:', error);
    res.status(500).json({
      exito: false,
      error: 'Error al verificar plan',
    });
  }
}

/**
 * Obtiene el límite de mensajes según el plan
 */
function obtenerLimiteMensajes(plan: Plan): number {
  switch (plan) {
    case Plan.GRATUITO:
      return 0; // Sin IA
    case Plan.PRO:
      return config.limites.pro.mensajesIAPorMes;
    case Plan.ENTERPRISE:
      return -1; // Ilimitado
    default:
      return 0;
  }
}

/**
 * Incrementa el contador de uso de IA
 * Llamar después de procesar un mensaje con IA
 */
export function incrementarUsoIA(tenantId: number, _tokens?: number): UsoIA | null {
  const cacheKey = getCacheKey(tenantId);
  const uso = usoCache.get(cacheKey);

  if (!uso) {
    logger.warn(`No se encontró uso para tenant ${tenantId}`);
    return null;
  }

  uso.mensajesUsados++;

  // Verificar si excedió el límite (solo si tiene límite)
  if (uso.limite > 0 && uso.mensajesUsados >= uso.limite) {
    uso.excedido = true;
  }

  usoCache.set(cacheKey, uso);

  logger.debug(`Uso incrementado: tenant=${tenantId}, uso=${uso.mensajesUsados}/${uso.limite}`);

  return uso;
}

/**
 * Obtiene el uso actual de un tenant
 */
export function obtenerUsoIA(tenantId: number): UsoIA | null {
  const cacheKey = getCacheKey(tenantId);
  return usoCache.get(cacheKey) || null;
}

/**
 * Resetea el uso de un tenant (para pruebas o inicio de mes)
 */
export function resetearUsoIA(tenantId: number): void {
  const cacheKey = getCacheKey(tenantId);
  usoCache.delete(cacheKey);
}

/**
 * Verifica si un plan tiene acceso al módulo web IA
 */
export function tieneAccesoModuloWebIA(plan: Plan): boolean {
  return plan === Plan.PRO || plan === Plan.ENTERPRISE;
}

/**
 * Verifica si un plan tiene acceso a OCR
 */
export function tieneAccesoOCR(plan: Plan): boolean {
  return plan === Plan.ENTERPRISE;
}

/**
 * Verifica si un plan tiene acceso a recomendaciones avanzadas
 */
export function tieneAccesoRecomendaciones(plan: Plan): boolean {
  return plan === Plan.ENTERPRISE;
}

/**
 * Obtiene las capacidades disponibles según el plan
 */
export function obtenerCapacidadesPlan(plan: Plan): {
  whatsappIA: boolean;
  moduloWebIA: boolean;
  ocr: boolean;
  recomendaciones: boolean;
  registroClientes: boolean;
  limiteIA: number;
} {
  return {
    whatsappIA: plan !== Plan.GRATUITO,
    moduloWebIA: tieneAccesoModuloWebIA(plan),
    ocr: tieneAccesoOCR(plan),
    recomendaciones: tieneAccesoRecomendaciones(plan),
    registroClientes: true, // Todos los planes pueden registrar clientes
    limiteIA: obtenerLimiteMensajes(plan),
  };
}

export default planMiddleware;
