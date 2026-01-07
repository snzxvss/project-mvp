// Middleware de Tenant - Extracción y validación de información del tenant

import type { Request, Response, NextFunction } from 'express';
import type { TenantInfo, Plan } from '../types/index.js';
import { logger } from '../services/logger.js';

// Extender Request para incluir información del tenant
declare global {
  namespace Express {
    interface Request {
      tenant?: TenantInfo;
    }
  }
}

// Cache simple de tenants (en producción usar Redis)
const tenantCache = new Map<number, { info: TenantInfo; expira: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutos

/**
 * Middleware de Tenant
 * Obtiene la información del tenant desde el usuario autenticado
 * o desde el body del request (para comunicación interna)
 */
export function tenantMiddleware(req: Request, res: Response, next: NextFunction): void {
  try {
    // Obtener tenantId del usuario autenticado o del body
    let tenantId: number | undefined;

    if (req.usuario?.tenantId) {
      tenantId = req.usuario.tenantId;
    } else if (req.body?.tenantId) {
      tenantId = req.body.tenantId;
    }

    if (!tenantId) {
      res.status(400).json({
        exito: false,
        error: 'tenantId es requerido',
      });
      return;
    }

    // Buscar en cache
    const cached = tenantCache.get(tenantId);
    if (cached && cached.expira > Date.now()) {
      req.tenant = cached.info;
      return next();
    }

    // TODO: Obtener información real del tenant desde API .NET
    // Por ahora, crear info básica
    const tenantInfo: TenantInfo = {
      id: tenantId,
      nombre: `Tenant ${tenantId}`,
      plan: obtenerPlanDeTenant(tenantId),
      activo: true,
      configuracion: {
        nombreNegocio: `Negocio ${tenantId}`,
        mensajeBienvenida: '¡Hola! ¿En qué puedo ayudarte hoy?',
      },
    };

    // Guardar en cache
    tenantCache.set(tenantId, {
      info: tenantInfo,
      expira: Date.now() + CACHE_TTL,
    });

    req.tenant = tenantInfo;
    logger.debug(`Tenant cargado: ${tenantInfo.nombre} (plan: ${tenantInfo.plan})`);

    next();
  } catch (error) {
    logger.error('Error en tenant middleware:', error);
    res.status(500).json({
      exito: false,
      error: 'Error al obtener información del tenant',
    });
  }
}

/**
 * Determina el plan del tenant
 * TODO: Obtener de la base de datos real
 */
function obtenerPlanDeTenant(tenantId: number): Plan {
  // Lógica temporal basada en ID
  // En producción, esto viene de la BD
  if (tenantId % 3 === 0) return 'enterprise' as Plan;
  if (tenantId % 2 === 0) return 'pro' as Plan;
  return 'gratuito' as Plan;
}

/**
 * Limpiar cache de un tenant específico
 */
export function invalidarCacheTenant(tenantId: number): void {
  tenantCache.delete(tenantId);
}

/**
 * Limpiar todo el cache de tenants
 */
export function limpiarCacheTenants(): void {
  tenantCache.clear();
}

export default tenantMiddleware;
