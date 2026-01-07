// Health check routes

import { Router, type Request, type Response } from 'express';
import { config } from '../config/index.js';

const router = Router();

// GET /mcp/health - Health check básico
router.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.nodeEnv,
    version: '1.0.0',
    services: {
      redis: 'pending', // TODO: Verificar conexión
      dotnetApi: 'pending', // TODO: Verificar conexión
      llm: config.llm.defaultProvider,
    },
  });
});

// GET /mcp/health/ready - Readiness check
router.get('/health/ready', async (_req: Request, res: Response) => {
  try {
    // TODO: Verificar conexiones a Redis y API .NET
    const checks = {
      redis: true,
      dotnetApi: true,
    };

    const isReady = Object.values(checks).every(Boolean);

    res.status(isReady ? 200 : 503).json({
      ready: isReady,
      checks,
    });
  } catch (error) {
    res.status(503).json({
      ready: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// GET /mcp/health/live - Liveness check
router.get('/health/live', (_req: Request, res: Response) => {
  res.json({
    alive: true,
    timestamp: new Date().toISOString(),
  });
});

export default router;
