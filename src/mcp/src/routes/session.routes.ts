// Session routes - Manejo de sesiones

import { Router, type Request, type Response } from 'express';
import { logger } from '../services/logger.js';

const router = Router();

// GET /mcp/session/:id - Obtener estado de sesión
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    logger.debug(`Obteniendo sesión: ${id}`);

    // TODO: Implementar con SessionService
    res.json({
      exito: true,
      data: {
        id,
        estado: 'activa',
        mensaje: '[En desarrollo] Sesión encontrada',
      },
    });
  } catch (error) {
    logger.error('Error en GET /session:', error);
    res.status(500).json({
      exito: false,
      error: error instanceof Error ? error.message : 'Error interno',
    });
  }
});

// DELETE /mcp/session/:id - Eliminar/limpiar sesión
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    logger.debug(`Eliminando sesión: ${id}`);

    // TODO: Implementar con SessionService
    res.json({
      exito: true,
      mensaje: 'Sesión eliminada correctamente',
    });
  } catch (error) {
    logger.error('Error en DELETE /session:', error);
    res.status(500).json({
      exito: false,
      error: error instanceof Error ? error.message : 'Error interno',
    });
  }
});

// GET /mcp/usage/:tenantId - Obtener uso de IA del tenant
router.get('/usage/:tenantId', async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = parseInt(req.params.tenantId, 10);
    if (isNaN(tenantId)) {
      res.status(400).json({
        exito: false,
        error: 'tenantId debe ser un número válido',
      });
      return;
    }

    logger.debug(`Obteniendo uso de IA para tenant: ${tenantId}`);

    // TODO: Implementar tracking de uso
    const mesActual = new Date().getMonth() + 1;
    const anioActual = new Date().getFullYear();

    res.json({
      exito: true,
      data: {
        tenantId,
        mes: mesActual,
        anio: anioActual,
        mensajesUsados: 0,
        limite: 500,
        excedido: false,
        porcentajeUsado: 0,
      },
    });
  } catch (error) {
    logger.error('Error en GET /usage:', error);
    res.status(500).json({
      exito: false,
      error: error instanceof Error ? error.message : 'Error interno',
    });
  }
});

export default router;
