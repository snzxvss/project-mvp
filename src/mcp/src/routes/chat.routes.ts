// Chat routes - Endpoint principal del MCP

import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { Canal } from '../types/index.js';
import { logger } from '../services/logger.js';
import { chatService } from '../services/chat/chat.service.js';

const router = Router();

// Schema de validacion para el request de chat
const chatRequestSchema = z.object({
  mensaje: z.string().min(1, 'El mensaje es requerido'),
  sessionId: z.string().min(1, 'El sessionId es requerido'),
  tenantId: z.number().int().positive('El tenantId debe ser un numero positivo'),
  canal: z.nativeEnum(Canal),
  userId: z.number().int().positive().optional(),
  clienteWhatsapp: z.string().optional(),
  imagenUrl: z.string().url().optional(),
});

// POST /mcp/chat - Procesar mensaje
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    // Validar request
    const validacion = chatRequestSchema.safeParse(req.body);
    if (!validacion.success) {
      res.status(400).json({
        exito: false,
        errores: validacion.error.errors.map(e => e.message),
      });
      return;
    }

    const chatRequest = validacion.data;
    logger.info(`Chat request: canal=${chatRequest.canal}, tenant=${chatRequest.tenantId}`);

    // Procesar mensaje con el servicio de chat
    const response = await chatService.procesar({
      mensaje: chatRequest.mensaje,
      sessionId: chatRequest.sessionId,
      tenantId: chatRequest.tenantId,
      canal: chatRequest.canal,
      userId: chatRequest.userId,
      clienteWhatsapp: chatRequest.clienteWhatsapp,
    });

    // Envolver en formato RespuestaDto para compatibilidad con frontend
    res.json({
      exito: true,
      data: response,
    });
  } catch (error) {
    logger.error('Error en /chat:', error);
    res.status(500).json({
      exito: false,
      error: error instanceof Error ? error.message : 'Error interno',
    });
  }
});

export default router;
