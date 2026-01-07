// Servicio de GROQ para LLM

import Groq from 'groq-sdk';
import { BaseLLMService } from './llm.interface.js';
import { logger } from '../logger.js';
import type {
  LLMMessage,
  LLMResponse,
  LLMChatOptions,
  LLMToolDefinition,
  LLMChoice,
} from '../../types/llm.types.js';

// Tipos simplificados para GROQ SDK
type GroqMessage = {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_call_id?: string;
};

type GroqTool = {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
};

/**
 * Servicio de GROQ
 * Usa modelos como llama-3.1-70b-versatile, mixtral-8x7b-32768, etc.
 */
export class GroqService extends BaseLLMService {
  private client: Groq;

  constructor(apiKey: string, model: string = 'llama-3.1-70b-versatile') {
    super('groq', model, apiKey);
    this.validateApiKey();
    this.client = new Groq({ apiKey });
  }

  /**
   * Realiza una llamada de chat al modelo
   */
  async chat(messages: LLMMessage[], options?: LLMChatOptions): Promise<LLMResponse> {
    try {
      logger.debug(`GROQ chat: ${messages.length} mensajes, modelo: ${this.model}`);

      // Formatear mensajes para GROQ
      const groqMessages = this.formatMessagesForGroq(messages);

      // Preparar parametros
      const params: {
        model: string;
        messages: GroqMessage[];
        temperature: number;
        max_tokens: number;
        tools?: GroqTool[];
        tool_choice?: 'none' | 'auto';
      } = {
        model: this.model,
        messages: groqMessages,
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 1024,
      };

      // Agregar tools si estan definidos
      if (options?.tools && options.tools.length > 0) {
        params.tools = this.formatToolsForGroq(options.tools);
        params.tool_choice = options.toolChoice === 'none' ? 'none' : 'auto';
        logger.debug(`GROQ tools enviadas: ${params.tools.length}`, {
          toolNames: params.tools.map(t => t.function.name),
          toolChoice: params.tool_choice,
        });
      } else {
        logger.debug('GROQ: No se enviaron tools');
      }

      // Llamar a GROQ (sin streaming)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const response = await this.client.chat.completions.create({
        ...params,
        stream: false,
      } as any);

      // Formatear respuesta
      const llmResponse = this.formatResponse(response);

      logger.debug(
        `GROQ respuesta: ${llmResponse.usage.totalTokens} tokens, ` +
        `finish: ${llmResponse.choices[0]?.finishReason}`
      );

      return llmResponse;
    } catch (error) {
      logger.error('Error en GROQ chat:', error);
      throw error;
    }
  }

  /**
   * Formatea mensajes para GROQ
   */
  private formatMessagesForGroq(messages: LLMMessage[]): GroqMessage[] {
    return messages.map((msg) => {
      const baseMsg: GroqMessage = {
        role: msg.role as 'system' | 'user' | 'assistant' | 'tool',
        content: msg.content,
      };

      // Agregar campos adicionales para mensajes de tool
      if (msg.role === 'tool' && msg.toolCallId) {
        baseMsg.tool_call_id = msg.toolCallId;
      }

      return baseMsg;
    });
  }

  /**
   * Formatea tools para GROQ
   */
  private formatToolsForGroq(tools: LLMToolDefinition[]): GroqTool[] {
    return tools.map((tool) => ({
      type: 'function' as const,
      function: {
        name: tool.function.name,
        description: tool.function.description,
        parameters: tool.function.parameters as Record<string, unknown>,
      },
    }));
  }

  /**
   * Formatea la respuesta de GROQ al formato estandar
   */
  private formatResponse(response: Groq.Chat.ChatCompletion): LLMResponse {
    const choices: LLMChoice[] = response.choices.map((choice) => ({
      index: choice.index,
      message: {
        role: 'assistant' as const,
        content: choice.message.content ?? '',
        toolCalls: choice.message.tool_calls?.map((tc) => ({
          id: tc.id ?? '',
          type: 'function' as const,
          function: {
            name: tc.function?.name ?? '',
            arguments: tc.function?.arguments ?? '',
          },
        })),
      },
      finishReason: this.mapFinishReason(choice.finish_reason),
    }));

    return {
      id: response.id ?? '',
      model: response.model ?? this.model,
      choices,
      usage: {
        promptTokens: response.usage?.prompt_tokens ?? 0,
        completionTokens: response.usage?.completion_tokens ?? 0,
        totalTokens: response.usage?.total_tokens ?? 0,
      },
    };
  }

  /**
   * Mapea el finish_reason de GROQ al formato estandar
   */
  private mapFinishReason(reason: string | null): LLMChoice['finishReason'] {
    switch (reason) {
      case 'stop':
        return 'stop';
      case 'tool_calls':
        return 'tool_calls';
      case 'length':
        return 'length';
      case 'content_filter':
        return 'content_filter';
      default:
        return 'stop';
    }
  }
}

export default GroqService;
