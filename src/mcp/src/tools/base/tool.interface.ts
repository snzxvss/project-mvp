// Interface base para todas las tools

import { z, type ZodSchema } from 'zod';
import { Plan } from '../../types/index.js';
import type {
  ITool,
  ToolMetadata,
  ToolContext,
  ToolResult,
  ToolCategory,
  ToolAvailability,
  ToolPlanRequirement,
} from '../../types/tools.types.js';
import type { LLMToolDefinition, LLMToolParameter } from '../../types/llm.types.js';
import { logger } from '../../services/logger.js';

/**
 * Clase base abstracta para implementar tools
 */
export abstract class BaseTool<TParams = unknown, TResult = unknown>
  implements ITool<TParams, TResult>
{
  abstract readonly metadata: ToolMetadata;

  /**
   * Schema de validación de parámetros (Zod)
   */
  protected abstract readonly paramsSchema: ZodSchema<TParams>;

  /**
   * Descripción de parámetros para el LLM
   */
  protected abstract readonly paramsDescription: Record<string, LLMToolParameter>;

  /**
   * Parámetros requeridos
   */
  protected abstract readonly requiredParams: string[];

  /**
   * Genera la definición de la tool para el LLM
   */
  getDefinition(): LLMToolDefinition {
    return {
      type: 'function',
      function: {
        name: this.metadata.nombre,
        description: this.metadata.descripcion,
        parameters: {
          type: 'object',
          properties: this.paramsDescription,
          required: this.requiredParams,
        },
      },
    };
  }

  /**
   * Valida los parámetros usando el schema Zod
   * Convierte valores null a undefined antes de validar
   */
  validarParametros(params: unknown): params is TParams {
    try {
      const sanitized = this.stripNullValues(params);
      this.paramsSchema.parse(sanitized);
      return true;
    } catch (error) {
      logger.warn(`Validación de parámetros fallida para ${this.metadata.nombre}:`, error);
      return false;
    }
  }

  /**
   * Parsea y valida los parámetros
   * Convierte valores null a undefined antes de validar (Groq/LLM envía null para campos opcionales)
   */
  protected parseParams(params: unknown): TParams {
    const sanitized = this.stripNullValues(params);
    return this.paramsSchema.parse(sanitized);
  }

  /**
   * Convierte valores null a undefined en un objeto
   */
  private stripNullValues(obj: unknown): unknown {
    if (obj === null || obj === undefined) return undefined;
    if (typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(item => this.stripNullValues(item));

    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      result[key] = value === null ? undefined : value;
    }
    return result;
  }

  /**
   * Verifica si la tool está disponible para el contexto dado
   */
  estaDisponible(context: ToolContext): boolean {
    // Verificar canal
    if (this.metadata.disponibleEn !== 'ambos') {
      if (this.metadata.disponibleEn !== context.canal) {
        return false;
      }
    }

    // Verificar plan
    const planesPermitidos = this.metadata.planesPermitidos;
    if (!planesPermitidos.includes('todos')) {
      if (!planesPermitidos.includes(context.plan as ToolPlanRequirement)) {
        return false;
      }
    }

    // Verificar si es Enterprise only
    if (this.metadata.esEnterprise && context.plan !== Plan.ENTERPRISE) {
      return false;
    }

    // Verificar si requiere cliente identificado
    if (this.metadata.requiereCliente && !context.clienteId) {
      return false;
    }

    return true;
  }

  /**
   * Método abstracto para ejecutar la tool
   * Debe ser implementado por cada tool específica
   */
  abstract ejecutar(params: TParams, context: ToolContext): Promise<ToolResult<TResult>>;

  /**
   * Helper para crear una respuesta exitosa
   */
  protected exito<T>(datos: T, mensaje?: string, respuestaLLM?: string): ToolResult<T> {
    return {
      exito: true,
      datos,
      mensaje,
      respuestaLLM,
    };
  }

  /**
   * Helper para crear una respuesta de error
   */
  protected error<T>(error: string, mensaje?: string): ToolResult<T> {
    return {
      exito: false,
      error,
      mensaje,
    };
  }
}

/**
 * Decorador para marcar métodos de ejecución
 */
export function ToolExecution() {
  return function (
    _target: unknown,
    _propertyKey: string,
    descriptor: PropertyDescriptor
  ): PropertyDescriptor {
    const originalMethod = descriptor.value;

    descriptor.value = async function (this: BaseTool, ...args: unknown[]) {
      const startTime = Date.now();
      const toolName = this.metadata?.nombre || 'unknown';

      try {
        logger.debug(`Tool ${toolName} iniciando ejecución`);
        const result = await originalMethod.apply(this, args);
        const duration = Date.now() - startTime;
        logger.debug(`Tool ${toolName} completada en ${duration}ms`);
        return result;
      } catch (error) {
        const duration = Date.now() - startTime;
        logger.error(`Tool ${toolName} falló después de ${duration}ms:`, error);
        throw error;
      }
    };

    return descriptor;
  };
}

// Re-exportar tipos útiles
export { z };
export type {
  ITool,
  ToolMetadata,
  ToolContext,
  ToolResult,
  ToolCategory,
  ToolAvailability,
  ToolPlanRequirement,
};
