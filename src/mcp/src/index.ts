// MCP Server - Entry Point
// Cerebro conversacional para WhatsApp Bot y Módulo Asistente IA

import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config, validarConfig } from './config/index.js';
import { logger } from './services/logger.js';
import { inicializarTools } from './tools/index.js';

// Importar rutas
import chatRoutes from './routes/chat.routes.js';
import sessionRoutes from './routes/session.routes.js';
import healthRoutes from './routes/health.routes.js';

// Crear aplicación Express
const app = express();

// Middleware de seguridad
app.use(helmet({
  contentSecurityPolicy: false, // Desactivar para API
}));

// CORS
app.use(cors({
  origin: config.isDev ? '*' : [config.dotnetApiUrl],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-Id'],
  credentials: true,
}));

// Parsear JSON
app.use(express.json({ limit: '10mb' })); // Para imágenes en base64

// Parsear URL encoded
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req: Request, _res: Response, next: NextFunction) => {
  logger.debug(`${req.method} ${req.path}`, {
    query: req.query,
    body: req.method !== 'GET' ? '[body]' : undefined,
  });
  next();
});

// Rutas
app.use('/mcp/chat', chatRoutes);
app.use('/mcp/session', sessionRoutes);
app.use('/mcp', healthRoutes);

// Ruta raíz
app.get('/', (_req: Request, res: Response) => {
  res.json({
    nombre: 'MVP MCP Server',
    version: '1.0.0',
    estado: 'activo',
    endpoints: {
      chat: 'POST /mcp/chat',
      session: 'GET/DELETE /mcp/session/:id',
      usage: 'GET /mcp/usage/:tenantId',
      health: 'GET /mcp/health',
    },
  });
});

// Error handler global
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  logger.error('Error no manejado:', err);

  res.status(500).json({
    exito: false,
    error: config.isDev ? err.message : 'Error interno del servidor',
    stack: config.isDev ? err.stack : undefined,
  });
});

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    exito: false,
    error: 'Endpoint no encontrado',
  });
});

// Función de inicio
async function iniciar(): Promise<void> {
  // Validar configuración
  const erroresConfig = validarConfig();
  if (erroresConfig.length > 0) {
    logger.error('Errores de configuración:', erroresConfig);
    if (config.isProd) {
      process.exit(1);
    }
  }

  // Inicializar registro de tools para el LLM
  inicializarTools();

  // Iniciar servidor
  app.listen(config.port, () => {
    logger.info(`🚀 MCP Server iniciado en puerto ${config.port}`);
    logger.info(`📦 Ambiente: ${config.nodeEnv}`);
    logger.info(`🔗 API .NET: ${config.dotnetApiUrl}`);
    logger.info(`💾 Redis: ${config.redisUrl}`);
    logger.info(`🤖 LLM: ${config.llm.defaultProvider} (${config.llm.defaultModel})`);
  });
}

// Manejo de señales
process.on('SIGTERM', () => {
  logger.info('SIGTERM recibido, cerrando servidor...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT recibido, cerrando servidor...');
  process.exit(0);
});

process.on('uncaughtException', (err) => {
  logger.error('Excepción no capturada:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Promesa rechazada no manejada:', reason);
});

// Iniciar
iniciar().catch((err) => {
  logger.error('Error al iniciar servidor:', err);
  process.exit(1);
});

export default app;
