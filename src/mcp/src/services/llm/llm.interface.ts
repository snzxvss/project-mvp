// Interface común para servicios LLM

import type {
  LLMProvider,
  LLMMessage,
  LLMResponse,
  LLMChatOptions,
  ILLMService,
} from '../../types/llm.types.js';

/**
 * Clase base abstracta para servicios LLM
 */
export abstract class BaseLLMService implements ILLMService {
  protected provider: LLMProvider;
  protected model: string;
  protected apiKey: string;

  constructor(provider: LLMProvider, model: string, apiKey: string) {
    this.provider = provider;
    this.model = model;
    this.apiKey = apiKey;
  }

  /**
   * Método principal de chat - debe ser implementado por cada proveedor
   */
  abstract chat(messages: LLMMessage[], options?: LLMChatOptions): Promise<LLMResponse>;

  /**
   * Retorna el proveedor
   */
  getProvider(): LLMProvider {
    return this.provider;
  }

  /**
   * Retorna el modelo
   */
  getModel(): string {
    return this.model;
  }

  /**
   * Valida que la API key esté configurada
   */
  protected validateApiKey(): void {
    if (!this.apiKey) {
      throw new Error(`API key no configurada para ${this.provider}`);
    }
  }

  /**
   * Formatea los mensajes para el proveedor específico
   * Por defecto retorna los mensajes sin cambios
   */
  protected formatMessages(messages: LLMMessage[]): unknown[] {
    return messages;
  }
}

export type { ILLMService };
