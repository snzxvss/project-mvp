// Middleware de autenticación - Validación de JWT

import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { logger } from '../services/logger.js';

// Extender Request para incluir usuario autenticado
declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioJWT;
      esInterno?: boolean;
    }
  }
}

export interface UsuarioJWT {
  id: number;
  tenantId: number;
  email: string;
  nombre: string;
  rol: string;
  exp?: number;
  iat?: number;
}

// Headers para comunicación interna (desde API .NET)
const INTERNAL_API_KEY_HEADER = 'X-Internal-Api-Key';
const TENANT_ID_HEADER = 'X-Tenant-Id';

/**
 * Middleware de autenticación
 * Valida el token JWT del header Authorization
 * También acepta comunicación interna desde la API .NET
 */
export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  try {
    // Verificar si es comunicación interna desde API .NET
    const internalApiKey = req.headers[INTERNAL_API_KEY_HEADER.toLowerCase()];
    if (internalApiKey && internalApiKey === config.jwtSecret) {
      req.esInterno = true;
      const tenantId = req.headers[TENANT_ID_HEADER.toLowerCase()];
      if (tenantId) {
        req.usuario = {
          id: 0,
          tenantId: parseInt(tenantId as string, 10),
          email: 'internal@system',
          nombre: 'Sistema Interno',
          rol: 'system',
        };
      }
      return next();
    }

    // Obtener token del header Authorization
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({
        exito: false,
        error: 'Token de autorización requerido',
      });
      return;
    }

    // Formato esperado: "Bearer <token>"
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      res.status(401).json({
        exito: false,
        error: 'Formato de token inválido. Use: Bearer <token>',
      });
      return;
    }

    const token = parts[1];

    // Verificar y decodificar token
    const decoded = jwt.verify(token, config.jwtSecret) as UsuarioJWT;

    // Validar campos requeridos
    if (!decoded.id || !decoded.tenantId) {
      res.status(401).json({
        exito: false,
        error: 'Token inválido: campos requeridos faltantes',
      });
      return;
    }

    // Agregar usuario al request
    req.usuario = decoded;
    logger.debug(`Usuario autenticado: ${decoded.email} (tenant: ${decoded.tenantId})`);

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        exito: false,
        error: 'Token expirado',
      });
      return;
    }

    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        exito: false,
        error: 'Token inválido',
      });
      return;
    }

    logger.error('Error en auth middleware:', error);
    res.status(500).json({
      exito: false,
      error: 'Error de autenticación',
    });
  }
}

/**
 * Middleware opcional de autenticación
 * No falla si no hay token, pero lo valida si existe
 */
export function authOptionalMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next();
  }

  // Si hay header, validar el token
  authMiddleware(req, res, next);
}

export default authMiddleware;
