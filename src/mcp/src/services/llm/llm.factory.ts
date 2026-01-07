// Factory para crear instancias de servicios LLM

import { config } from '../../config/index.js';
import { logger } from '../logger.js';
import { GroqService } from './groq.service.js';
import { OpenAIService } from './openai.service.js';
import type { ILLMService, LLMProvider, LLMConfig } from '../../types/llm.types.js';

// Cache de instancias de servicios LLM
const serviceCache = new Map<string, ILLMService>();

/**
 * Genera una key única para el cache
 */
function getCacheKey(provider: LLMProvider, model: string): string {
  return `${provider}:${model}`;
}

/**
 * Crea una instancia del servicio LLM según la configuración
 */
export function createLLMService(llmConfig?: Partial<LLMConfig>): ILLMService {
  const provider = llmConfig?.provider || config.llm.defaultProvider;
  const model = llmConfig?.model || config.llm.defaultModel;

  // Verificar cache
  const cacheKey = getCacheKey(provider, model);
  const cached = serviceCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let service: ILLMService;

  switch (provider) {
    case 'groq': {
      const apiKey = llmConfig?.apiKey || config.llm.groqApiKey;
      if (!apiKey) {
        throw new Error('GROQ API key no configurada');
      }
      service = new GroqService(apiKey, model);
      break;
    }

    case 'openai': {
      const apiKey = llmConfig?.apiKey || config.llm.openaiApiKey;
      if (!apiKey) {
        throw new Error('OpenAI API key no configurada');
      }
      service = new OpenAIService(apiKey, model);
      break;
    }

    default:
      throw new Error(`Proveedor LLM no soportado: ${provider}`);
  }

  // Guardar en cache
  serviceCache.set(cacheKey, service);

  logger.info(`LLM Service creado: ${provider} (${model})`);

  return service;
}

/**
 * Obtiene el servicio LLM por defecto
 */
export function getDefaultLLMService(): ILLMService {
  return createLLMService();
}

/**
 * Obtiene un servicio LLM específico de GROQ
 */
export function getGroqService(model?: string): ILLMService {
  return createLLMService({
    provider: 'groq',
    model: model || config.llm.defaultModel,
    apiKey: config.llm.groqApiKey || undefined,
  });
}

/**
 * Obtiene un servicio LLM específico de OpenAI
 */
export function getOpenAIService(model?: string): ILLMService {
  return createLLMService({
    provider: 'openai',
    model: model || 'gpt-4',
    apiKey: config.llm.openaiApiKey || undefined,
  });
}

/**
 * Limpia el cache de servicios
 */
export function clearLLMServiceCache(): void {
  serviceCache.clear();
}

/**
 * Verifica si un proveedor está disponible (tiene API key configurada)
 */
export function isProviderAvailable(provider: LLMProvider): boolean {
  switch (provider) {
    case 'groq':
      return !!config.llm.groqApiKey;
    case 'openai':
      return !!config.llm.openaiApiKey;
    default:
      return false;
  }
}

/**
 * Obtiene la lista de proveedores disponibles
 */
export function getAvailableProviders(): LLMProvider[] {
  const providers: LLMProvider[] = [];

  if (isProviderAvailable('groq')) {
    providers.push('groq');
  }

  if (isProviderAvailable('openai')) {
    providers.push('openai');
  }

  return providers;
}

// Exportar factory
export const llmFactory = {
  createService: createLLMService,
  getDefault: getDefaultLLMService,
  getGroq: getGroqService,
  getOpenAI: getOpenAIService,
  clearCache: clearLLMServiceCache,
  isAvailable: isProviderAvailable,
  getAvailable: getAvailableProviders,
};

export default llmFactory;
