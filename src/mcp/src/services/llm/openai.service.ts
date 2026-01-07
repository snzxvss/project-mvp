// Servicio de OpenAI para LLM (Stub - implementación futura)

import OpenAI from 'openai';
import { BaseLLMService } from './llm.interface.js';
import { logger } from '../logger.js';
import type {
  LLMMessage,
  LLMResponse,
  LLMChatOptions,
  LLMToolDefinition,
  LLMChoice,
} from '../../types/llm.types.js';

/**
 * Servicio de OpenAI
 * Usa modelos como gpt-4, gpt-3.5-turbo, etc.
 */
export class OpenAIService extends BaseLLMService {
  private client: OpenAI;

  constructor(apiKey: string, model: string = 'gpt-4') {
    super('openai', model, apiKey);
    this.validateApiKey();
    this.client = new OpenAI({ apiKey });
  }

  /**
   * Realiza una llamada de chat al modelo
   */
  async chat(messages: LLMMessage[], options?: LLMChatOptions): Promise<LLMResponse> {
    try {
      logger.debug(`OpenAI chat: ${messages.length} mensajes, modelo: ${this.model}`);

      // Formatear mensajes para OpenAI
      const openaiMessages = this.formatMessagesForOpenAI(messages);

      // Preparar parámetros
      const params: OpenAI.Chat.ChatCompletionCreateParams = {
        model: this.model,
        messages: openaiMessages,
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 1024,
      };

      // Agregar tools si están definidos
      if (options?.tools && options.tools.length > 0) {
        params.tools = this.formatToolsForOpenAI(options.tools);
        params.tool_choice = options.toolChoice === 'none' ? 'none' : 'auto';
      }

      // Llamar a OpenAI
      const response = await this.client.chat.completions.create(params);

      // Formatear respuesta
      const llmResponse = this.formatResponse(response);

      logger.debug(
        `OpenAI respuesta: ${llmResponse.usage.totalTokens} tokens, ` +
        `finish: ${llmResponse.choices[0]?.finishReason}`
      );

      return llmResponse;
    } catch (error) {
      logger.error('Error en OpenAI chat:', error);
      throw error;
    }
  }

  /**
   * Formatea mensajes para OpenAI
   */
  private formatMessagesForOpenAI(messages: LLMMessage[]): OpenAI.Chat.ChatCompletionMessageParam[] {
    return messages.map((msg) => {
      if (msg.role === 'tool' && msg.toolCallId) {
        return {
          role: 'tool' as const,
          content: msg.content,
          tool_call_id: msg.toolCallId,
        };
      }

      if (msg.role === 'system') {
        return {
          role: 'system' as const,
          content: msg.content,
        };
      }

      if (msg.role === 'assistant') {
        return {
          role: 'assistant' as const,
          content: msg.content,
        };
      }

      return {
        role: 'user' as const,
        content: msg.content,
      };
    });
  }

  /**
   * Formatea tools para OpenAI
   */
  private formatToolsForOpenAI(tools: LLMToolDefinition[]): OpenAI.Chat.ChatCompletionTool[] {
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
   * Formatea la respuesta de OpenAI al formato estándar
   */
  private formatResponse(response: OpenAI.Chat.ChatCompletion): LLMResponse {
    const choices: LLMChoice[] = response.choices.map((choice) => ({
      index: choice.index,
      message: {
        role: 'assistant' as const,
        content: choice.message.content,
        toolCalls: choice.message.tool_calls?.map((tc) => ({
          id: tc.id,
          type: 'function' as const,
          function: {
            name: tc.function.name,
            arguments: tc.function.arguments,
          },
        })),
      },
      finishReason: this.mapFinishReason(choice.finish_reason),
    }));

    return {
      id: response.id,
      model: response.model,
      choices,
      usage: {
        promptTokens: response.usage?.prompt_tokens ?? 0,
        completionTokens: response.usage?.completion_tokens ?? 0,
        totalTokens: response.usage?.total_tokens ?? 0,
      },
    };
  }

  /**
   * Mapea el finish_reason de OpenAI al formato estándar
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

export default OpenAIService;
