// Tool: pedidos_recientes - Obtiene los pedidos más recientes

import { BaseTool, z, type ToolMetadata, type ToolContext, type ToolResult } from '../base/index.js';
import type { LLMToolParameter } from '../../types/llm.types.js';
import { dotnetClient, type PedidoReciente } from '../../services/api/dotnet.client.js';

interface PedidosRecientesParams {
  limite?: number;
}

interface PedidosRecientesResult {
  pedidos: PedidoReciente[];
  total: number;
}

export class PedidosRecientesTool extends BaseTool<PedidosRecientesParams, PedidosRecientesResult> {
  readonly metadata: ToolMetadata = {
    nombre: 'pedidos_recientes',
    descripcion:
      'Obtiene los pedidos más recientes del negocio. ' +
      'Muestra número de pedido, cliente, total, estado y fecha.',
    categoria: 'dashboard',
    disponibleEn: 'ambos',
    planesPermitidos: ['todos'],
  };

  protected readonly paramsSchema = z.object({
    limite: z.number().int().min(1).max(50).optional().default(10),
  });

  protected readonly paramsDescription: Record<string, LLMToolParameter> = {
    limite: {
      type: ['number', 'null'],
      description: 'Cantidad máxima de pedidos a retornar (default: 10, max: 50)',
    },
  };

  protected readonly requiredParams: string[] = [];

  async ejecutar(
    params: PedidosRecientesParams,
    context: ToolContext
  ): Promise<ToolResult<PedidosRecientesResult>> {
    const validParams = this.parseParams(params);
    const limite = validParams.limite ?? 10;

    const response = await dotnetClient.obtenerPedidosRecientes(context.tenantId, limite);

    if (!response.exito || !response.data) {
      return this.error(response.mensaje || 'Error al obtener pedidos recientes');
    }

    const resultado: PedidosRecientesResult = {
      pedidos: response.data,
      total: response.data.length,
    };

    const respuestaLLM = this.formatearRespuestaLLM(resultado);
    return this.exito(resultado, undefined, respuestaLLM);
  }

  private formatearRespuestaLLM(resultado: PedidosRecientesResult): string {
    if (resultado.pedidos.length === 0) {
      return 'No hay pedidos recientes registrados.';
    }

    let respuesta = `Últimos ${resultado.total} pedidos:\n\n`;

    for (const p of resultado.pedidos) {
      const fecha = new Date(p.fecha).toLocaleDateString('es-CO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      respuesta += `#${p.numeroPedido} | ${p.clienteNombre || 'Sin cliente'}\n`;
      respuesta += `  Total: $${p.total.toLocaleString()} COP | Estado: ${p.estado} | ${fecha}\n\n`;
    }

    return respuesta;
  }
}

export default new PedidosRecientesTool();
