// Tipos para integración con LLM (GROQ, OpenAI)

export type LLMProvider = 'groq' | 'openai';

export interface LLMConfig {
  provider: LLMProvider;
  apiKey: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
}

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  name?: string;        // Para mensajes de tool
  toolCallId?: string;  // Para respuestas de tool
}

export interface LLMToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface LLMChoice {
  index: number;
  message: {
    role: 'assistant';
    content: string | null;
    toolCalls?: LLMToolCall[];
  };
  finishReason: 'stop' | 'tool_calls' | 'length' | 'content_filter';
}

export interface LLMResponse {
  id: string;
  model: string;
  choices: LLMChoice[];
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface LLMToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, LLMToolParameter>;
      required?: string[];
    };
  };
}

export interface LLMToolParameter {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object' | string[];
  description: string;
  enum?: string[];
  items?: LLMToolParameter;
  properties?: Record<string, LLMToolParameter>;
}

export interface LLMChatOptions {
  tools?: LLMToolDefinition[];
  toolChoice?: 'auto' | 'none' | { type: 'function'; function: { name: string } };
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

// Interface para el servicio LLM
export interface ILLMService {
  chat(messages: LLMMessage[], options?: LLMChatOptions): Promise<LLMResponse>;
  getProvider(): LLMProvider;
  getModel(): string;
}
