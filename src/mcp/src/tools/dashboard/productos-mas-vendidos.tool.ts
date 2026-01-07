// Tool: productos_mas_vendidos - Obtiene los productos más vendidos en un período

import { BaseTool, z, type ToolMetadata, type ToolContext, type ToolResult } from '../base/index.js';
import type { LLMToolParameter } from '../../types/llm.types.js';
import { dotnetClient, type ProductoMasVendido } from '../../services/api/dotnet.client.js';

interface ProductosMasVendidosParams {
  dias?: number;
  limite?: number;
}

interface ProductosMasVendidosResult {
  productos: ProductoMasVendido[];
  periodo: string;
}

export class ProductosMasVendidosTool extends BaseTool<ProductosMasVendidosParams, ProductosMasVendidosResult> {
  readonly metadata: ToolMetadata = {
    nombre: 'productos_mas_vendidos',
    descripcion:
      'USA ESTA HERRAMIENTA cuando pregunten por: "productos mas vendidos", "top ventas", "que se vende mas", "ranking de ventas". ' +
      'Retorna los productos con mayor cantidad de ventas en un periodo (dia, semana, mes).',
    categoria: 'dashboard',
    disponibleEn: 'ambos',
    planesPermitidos: ['todos'],
  };

  protected readonly paramsSchema = z.object({
    dias: z.number().int().min(1).max(365).optional().default(30),
    limite: z.number().int().min(1).max(50).optional().default(10),
  });

  protected readonly paramsDescription: Record<string, LLMToolParameter> = {
    dias: {
      type: ['number', 'null'],
      description: 'Número de días a consultar (default: 30). Ej: 7 para última semana, 30 para último mes.',
    },
    limite: {
      type: ['number', 'null'],
      description: 'Cantidad máxima de productos a retornar (default: 10, max: 50)',
    },
  };

  protected readonly requiredParams: string[] = [];

  async ejecutar(
    params: ProductosMasVendidosParams,
    context: ToolContext
  ): Promise<ToolResult<ProductosMasVendidosResult>> {
    const validParams = this.parseParams(params);
    const dias = validParams.dias ?? 30;
    const limite = validParams.limite ?? 10;

    const response = await dotnetClient.obtenerProductosMasVendidos(context.tenantId, dias, limite);

    if (!response.exito || !response.data) {
      return this.error(response.mensaje || 'Error al obtener productos más vendidos');
    }

    const periodo = dias === 7 ? 'última semana' : dias === 30 ? 'último mes' : `últimos ${dias} días`;

    const resultado: ProductosMasVendidosResult = {
      productos: response.data,
      periodo,
    };

    const respuestaLLM = this.formatearRespuestaLLM(resultado);
    return this.exito(resultado, undefined, respuestaLLM);
  }

  private formatearRespuestaLLM(resultado: ProductosMasVendidosResult): string {
    if (resultado.productos.length === 0) {
      return `No hay datos de ventas en el ${resultado.periodo}. No se han registrado ventas en este período.`;
    }

    let respuesta = `Productos más vendidos (${resultado.periodo}):\n\n`;

    for (let i = 0; i < resultado.productos.length; i++) {
      const p = resultado.productos[i];
      respuesta += `${i + 1}. ${p.productoNombre} (${p.productoCodigo})\n`;
      respuesta += `   - Vendidos: ${p.cantidadVendida} unidades\n`;
      respuesta += `   - Total: $${p.totalVentas.toLocaleString()} COP\n`;
    }

    return respuesta;
  }
}

export default new ProductosMasVendidosTool();
