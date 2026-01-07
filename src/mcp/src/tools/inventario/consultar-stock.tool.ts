// Tool: consultar_stock - Verifica disponibilidad de un producto

import { BaseTool, z, type ToolMetadata, type ToolContext, type ToolResult } from '../base/index.js';
import type { LLMToolParameter } from '../../types/llm.types.js';
import { dotnetClient } from '../../services/api/dotnet.client.js';

// Tipo de parámetros
interface ConsultarStockParams {
  productoId: number;
}

// Tipo de resultado
interface ConsultarStockResult {
  productoId: number;
  productoNombre?: string;
  stock: number;
  stockMinimo: number;
  disponible: boolean;
  stockBajo: boolean;
}

export class ConsultarStockTool extends BaseTool<ConsultarStockParams, ConsultarStockResult> {
  readonly metadata: ToolMetadata = {
    nombre: 'consultar_stock',
    descripcion:
      'Verifica la disponibilidad actual de un producto específico. ' +
      'Retorna cantidad disponible, stock mínimo y si hay disponibilidad.',
    categoria: 'inventario',
    disponibleEn: 'ambos',
    planesPermitidos: ['todos'],
  };

  protected readonly paramsSchema = z.object({
    productoId: z.number().int().positive('El ID del producto debe ser positivo'),
  });

  protected readonly paramsDescription: Record<string, LLMToolParameter> = {
    productoId: {
      type: 'number',
      description: 'ID del producto a consultar',
    },
  };

  protected readonly requiredParams = ['productoId'];

  async ejecutar(
    params: ConsultarStockParams,
    context: ToolContext
  ): Promise<ToolResult<ConsultarStockResult>> {
    const validParams = this.parseParams(params);

    // Obtener información del producto primero
    const productoResponse = await dotnetClient.obtenerProducto(
      context.tenantId,
      validParams.productoId
    );

    // Consultar stock
    const stockResponse = await dotnetClient.consultarStock(
      context.tenantId,
      validParams.productoId
    );

    if (!stockResponse.exito || !stockResponse.data) {
      return this.error(stockResponse.mensaje || 'Error al consultar stock');
    }

    const stockData = stockResponse.data;
    const productoNombre = productoResponse.data?.nombre;

    const resultado: ConsultarStockResult = {
      productoId: validParams.productoId,
      productoNombre,
      stock: stockData.stock,
      stockMinimo: stockData.stockMinimo,
      disponible: stockData.disponible,
      stockBajo: stockData.stock <= stockData.stockMinimo && stockData.stock > 0,
    };

    // Formatear respuesta para el LLM
    const respuestaLLM = this.formatearRespuestaLLM(resultado);

    return this.exito(resultado, undefined, respuestaLLM);
  }

  private formatearRespuestaLLM(resultado: ConsultarStockResult): string {
    const nombre = resultado.productoNombre || `Producto #${resultado.productoId}`;

    if (!resultado.disponible) {
      return `${nombre} no está disponible actualmente (stock: 0). ¿Te gustaría que busque alternativas similares?`;
    }

    if (resultado.stockBajo) {
      return `${nombre} tiene stock limitado: ${resultado.stock} unidades disponibles. ` +
        `Te recomiendo hacer tu pedido pronto.`;
    }

    return `${nombre} está disponible. Tenemos ${resultado.stock} unidades en stock. ` +
      `¿Cuántas unidades necesitas?`;
  }
}

export default new ConsultarStockTool();
