// Tool: buscar_productos - Busca productos por texto, categoría o características

import { BaseTool, z, type ToolMetadata, type ToolContext, type ToolResult } from '../base/index.js';
import type { LLMToolParameter } from '../../types/llm.types.js';
import type { Producto } from '../../types/index.js';
import { dotnetClient } from '../../services/api/dotnet.client.js';

// Tipo de parámetros
interface BuscarProductosParams {
  query?: string;
  categoriaId?: number;
  precioMin?: number;
  precioMax?: number;
  soloConStock?: boolean;
  limite?: number;
}

// Tipo de resultado
interface BuscarProductosResult {
  productos: Producto[];
  total: number;
}

export class BuscarProductosTool extends BaseTool<BuscarProductosParams, BuscarProductosResult> {
  readonly metadata: ToolMetadata = {
    nombre: 'buscar_productos',
    descripcion:
      'Busca productos en el inventario por nombre, categoría o rango de precio. ' +
      'Retorna lista con nombre, precio y stock disponible.',
    categoria: 'productos',
    disponibleEn: 'ambos',
    planesPermitidos: ['todos'],
  };

  protected readonly paramsSchema = z.object({
    query: z.string().optional().default(''),
    categoriaId: z.number().int().positive().optional(),
    precioMin: z.number().min(0).optional(),
    precioMax: z.number().min(0).optional(),
    soloConStock: z.boolean().optional(),
    limite: z.number().int().min(1).max(50).optional(),
  });

  protected readonly paramsDescription: Record<string, LLMToolParameter> = {
    query: {
      type: ['string', 'null'],
      description: 'Texto a buscar en nombre o descripción. Dejar vacío o null para listar todos los productos.',
    },
    categoriaId: {
      type: ['number', 'null'],
      description: 'ID de categoría para filtrar (opcional)',
    },
    precioMin: {
      type: ['number', 'null'],
      description: 'Precio mínimo para filtrar (opcional)',
    },
    precioMax: {
      type: ['number', 'null'],
      description: 'Precio máximo para filtrar (opcional)',
    },
    soloConStock: {
      type: ['boolean', 'null'],
      description: 'Si es true, solo retorna productos con stock > 0',
    },
    limite: {
      type: ['number', 'null'],
      description: 'Máximo de resultados a retornar (default: 10, max: 50)',
    },
  };

  protected readonly requiredParams: string[] = [];

  async ejecutar(
    params: BuscarProductosParams,
    context: ToolContext
  ): Promise<ToolResult<BuscarProductosResult>> {
    const validParams = this.parseParams(params);

    // Llamar al API
    const response = await dotnetClient.buscarProductos(context.tenantId, {
      query: validParams.query,
      categoriaId: validParams.categoriaId,
      precioMin: validParams.precioMin,
      precioMax: validParams.precioMax,
      soloConStock: validParams.soloConStock,
      limite: validParams.limite || 10,
    });

    // Debug: ver qué devuelve la API
    console.log('[buscar_productos] Response:', JSON.stringify(response, null, 2));

    if (!response.exito || !response.data) {
      return this.error(response.mensaje || 'Error al buscar productos');
    }

    const resultado: BuscarProductosResult = {
      productos: response.data.items || [],
      total: response.data.totalItems || 0,
    };

    // Debug: ver resultado procesado
    console.log('[buscar_productos] Resultado:', { total: resultado.total, cantidadProductos: resultado.productos.length });

    // Formatear respuesta para el LLM
    const respuestaLLM = this.formatearRespuestaLLM(resultado, validParams.query || '');

    return this.exito(resultado, undefined, respuestaLLM);
  }

  private formatearRespuestaLLM(resultado: BuscarProductosResult, query: string): string {
    if (resultado.productos.length === 0) {
      if (!query) {
        return 'No hay productos registrados en el inventario.';
      }
      return `No encontré productos que coincidan con "${query}". ¿Podrías darme más detalles o buscar algo diferente?`;
    }

    let respuesta = query
      ? `Encontré ${resultado.total} producto(s) para "${query}":\n\n`
      : `Hay ${resultado.total} producto(s) en el inventario:\n\n`;

    for (const producto of resultado.productos.slice(0, 5)) {
      const precio = producto.precioVenta;
      const stockInfo = producto.stockActual > 0 ? `(${producto.stockActual} disponibles)` : '(Sin stock)';

      respuesta += `• ${producto.nombre} - $${precio.toLocaleString()} COP ${stockInfo}\n`;
    }

    if (resultado.total > 5) {
      respuesta += `\n...y ${resultado.total - 5} productos más.`;
    }

    return respuesta;
  }
}

export default new BuscarProductosTool();
