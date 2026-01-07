// Configuración centralizada del MCP Server

import dotenv from 'dotenv';
import type { LLMProvider } from '../types/llm.types.js';

// Cargar variables de entorno
dotenv.config();

interface Config {
  // Server
  port: number;
  nodeEnv: string;
  isDev: boolean;
  isProd: boolean;

  // API Backend .NET
  dotnetApiUrl: string;

  // Redis
  redisUrl: string;

  // JWT
  jwtSecret: string;

  // LLM
  llm: {
    defaultProvider: LLMProvider;
    defaultModel: string;
    groqApiKey: string | null;
    openaiApiKey: string | null;
    temperature: number;
    maxTokens: number;
  };

  // Session
  session: {
    ttlSeconds: number;
    maxMensajes: number;
    maxCarritoItems: number;
  };

  // Logging
  logLevel: string;

  // Límites por plan
  limites: {
    pro: {
      mensajesIAPorMes: number;
    };
    enterprise: {
      mensajesIAPorMes: number; // -1 = ilimitado
    };
  };
}

function getEnvString(key: string, defaultValue: string = ''): string {
  return process.env[key] || defaultValue;
}

function getEnvNumber(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (!value) return defaultValue;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

function _getEnvBoolean(key: string, defaultValue: boolean): boolean {
  const value = process.env[key];
  if (!value) return defaultValue;
  return value.toLowerCase() === 'true';
}

// Re-exportar para uso futuro (evita error de variable no usada)
export const getEnvBoolean = _getEnvBoolean;

export const config: Config = {
  // Server
  port: getEnvNumber('PORT', 3001),
  nodeEnv: getEnvString('NODE_ENV', 'development'),
  isDev: getEnvString('NODE_ENV', 'development') === 'development',
  isProd: getEnvString('NODE_ENV', 'development') === 'production',

  // API Backend .NET
  dotnetApiUrl: getEnvString('DOTNET_API_URL', 'http://localhost:60316'),

  // Redis
  redisUrl: getEnvString('REDIS_URL', 'redis://localhost:6379'),

  // JWT
  jwtSecret: getEnvString('JWT_SECRET', 'MvpSecretKey2024!@#$%^&*()_+SuperSecure123456789'),

  // LLM
  llm: {
    defaultProvider: (getEnvString('DEFAULT_LLM_PROVIDER', 'groq') as LLMProvider),
    defaultModel: getEnvString('DEFAULT_LLM_MODEL', 'llama-3.1-70b-versatile'),
    groqApiKey: getEnvString('GROQ_API_KEY') || null,
    openaiApiKey: getEnvString('OPENAI_API_KEY') || null,
    temperature: 0.7,
    maxTokens: 1024,
  },

  // Session
  session: {
    ttlSeconds: 60 * 60, // 1 hora
    maxMensajes: 20,     // Máximo 20 mensajes en historial
    maxCarritoItems: 50, // Máximo 50 items en carrito
  },

  // Logging
  logLevel: getEnvString('LOG_LEVEL', 'debug'),

  // Límites por plan
  limites: {
    pro: {
      mensajesIAPorMes: 500,
    },
    enterprise: {
      mensajesIAPorMes: -1, // Ilimitado
    },
  },
};

// Validar configuración crítica
export function validarConfig(): string[] {
  const errores: string[] = [];

  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    errores.push('JWT_SECRET debe tener al menos 32 caracteres');
  }

  if (!config.dotnetApiUrl) {
    errores.push('DOTNET_API_URL es requerido');
  }

  if (!config.redisUrl) {
    errores.push('REDIS_URL es requerido');
  }

  return errores;
}

export default config;
