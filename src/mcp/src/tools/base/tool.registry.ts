// Registry de Tools - Manejo centralizado de todas las tools

import { logger } from '../../services/logger.js';
import type {
  ITool,
  IToolRegistry,
  ToolContext,
  ToolResult,
  ToolCategory,
} from '../../types/tools.types.js';
import type { LLMToolDefinition } from '../../types/llm.types.js';

/**
 * Implementación del registry de tools
 */
class ToolRegistryImpl implements IToolRegistry {
  private tools: Map<string, ITool> = new Map();
  private toolsByCategory: Map<ToolCategory, Set<string>> = new Map();

  /**
   * Registra una tool en el registry
   */
  registrar(tool: ITool): void {
    const nombre = tool.metadata.nombre;

    if (this.tools.has(nombre)) {
      logger.warn(`Tool ${nombre} ya registrada, será sobrescrita`);
    }

    this.tools.set(nombre, tool);

    // Agregar a categoría
    const categoria = tool.metadata.categoria;
    if (!this.toolsByCategory.has(categoria)) {
      this.toolsByCategory.set(categoria, new Set());
    }
    this.toolsByCategory.get(categoria)!.add(nombre);

    logger.debug(`Tool registrada: ${nombre} (categoría: ${categoria})`);
  }

  /**
   * Obtiene una tool por su nombre
   */
  obtener(nombre: string): ITool | undefined {
    return this.tools.get(nombre);
  }

  /**
   * Obtiene todas las tools de una categoría
   */
  obtenerPorCategoria(categoria: ToolCategory): ITool[] {
    const nombres = this.toolsByCategory.get(categoria);
    if (!nombres) {
      return [];
    }

    return Array.from(nombres)
      .map((nombre) => this.tools.get(nombre))
      .filter((tool): tool is ITool => tool !== undefined);
  }

  /**
   * Obtiene todas las tools disponibles para un contexto dado
   */
  obtenerDisponibles(context: ToolContext): ITool[] {
    return Array.from(this.tools.values()).filter((tool) => tool.estaDisponible(context));
  }

  /**
   * Obtiene las definiciones de tools para el LLM
   */
  obtenerDefiniciones(context: ToolContext): LLMToolDefinition[] {
    const toolsDisponibles = this.obtenerDisponibles(context);
    return toolsDisponibles.map((tool) => tool.getDefinition());
  }

  /**
   * Ejecuta una tool por nombre
   */
  async ejecutar(nombre: string, params: unknown, context: ToolContext): Promise<ToolResult> {
    const tool = this.tools.get(nombre);

    if (!tool) {
      logger.error(`Tool no encontrada: ${nombre}`);
      return {
        exito: false,
        error: `Tool '${nombre}' no encontrada`,
      };
    }

    // Verificar disponibilidad
    if (!tool.estaDisponible(context)) {
      logger.warn(`Tool ${nombre} no disponible para el contexto`);
      return {
        exito: false,
        error: `Tool '${nombre}' no disponible para tu plan o canal actual`,
      };
    }

    // Validar parámetros
    if (!tool.validarParametros(params)) {
      logger.warn(`Parámetros inválidos para tool ${nombre}`);
      return {
        exito: false,
        error: `Parámetros inválidos para tool '${nombre}'`,
      };
    }

    try {
      // Ejecutar tool
      const resultado = await tool.ejecutar(params, context);

      logger.info(
        `Tool ${nombre} ejecutada: ${resultado.exito ? 'éxito' : 'error'}`,
        resultado.exito ? undefined : { error: resultado.error }
      );

      return resultado;
    } catch (error) {
      logger.error(`Error ejecutando tool ${nombre}:`, error);
      return {
        exito: false,
        error: error instanceof Error ? error.message : 'Error desconocido',
      };
    }
  }

  /**
   * Obtiene estadísticas del registry
   */
  obtenerEstadisticas(): {
    total: number;
    porCategoria: Record<string, number>;
    nombres: string[];
  } {
    const porCategoria: Record<string, number> = {};

    for (const [categoria, nombres] of this.toolsByCategory.entries()) {
      porCategoria[categoria] = nombres.size;
    }

    return {
      total: this.tools.size,
      porCategoria,
      nombres: Array.from(this.tools.keys()),
    };
  }

  /**
   * Limpia el registry
   */
  limpiar(): void {
    this.tools.clear();
    this.toolsByCategory.clear();
    logger.info('Tool registry limpiado');
  }
}

// Singleton del registry
export const toolRegistry = new ToolRegistryImpl();

/**
 * Función helper para registrar múltiples tools
 */
export function registrarTools(tools: ITool[]): void {
  for (const tool of tools) {
    toolRegistry.registrar(tool);
  }
}

/**
 * Función helper para ejecutar una tool
 */
export async function ejecutarTool(
  nombre: string,
  params: unknown,
  context: ToolContext
): Promise<ToolResult> {
  return toolRegistry.ejecutar(nombre, params, context);
}

/**
 * Función helper para obtener definiciones disponibles
 */
export function obtenerDefinicionesTools(context: ToolContext): LLMToolDefinition[] {
  return toolRegistry.obtenerDefiniciones(context);
}

export default toolRegistry;
