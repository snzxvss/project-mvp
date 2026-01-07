// Tool: resumen_ventas - Obtiene el resumen de ventas y métricas del negocio

import { BaseTool, z, type ToolMetadata, type ToolContext, type ToolResult } from '../base/index.js';
import type { LLMToolParameter } from '../../types/llm.types.js';
import { dotnetClient, type ResumenDashboard } from '../../services/api/dotnet.client.js';

interface ResumenVentasParams {
  // Sin parámetros requeridos
}

export class ResumenVentasTool extends BaseTool<ResumenVentasParams, ResumenDashboard> {
  readonly metadata: ToolMetadata = {
    nombre: 'resumen_ventas',
    descripcion:
      'Obtiene el resumen de ventas del día y del mes, pedidos pendientes, ' +
      'productos con stock bajo, y estadísticas generales del negocio.',
    categoria: 'dashboard',
    disponibleEn: 'ambos',
    planesPermitidos: ['todos'],
  };

  protected readonly paramsSchema = z.object({});

  protected readonly paramsDescription: Record<string, LLMToolParameter> = {};

  protected readonly requiredParams: string[] = [];

  async ejecutar(
    _params: ResumenVentasParams,
    context: ToolContext
  ): Promise<ToolResult<ResumenDashboard>> {
    const response = await dotnetClient.obtenerResumenDashboard(context.tenantId);

    if (!response.exito || !response.data) {
      return this.error(response.mensaje || 'Error al obtener resumen de ventas');
    }

    const respuestaLLM = this.formatearRespuestaLLM(response.data);
    return this.exito(response.data, undefined, respuestaLLM);
  }

  private formatearRespuestaLLM(resumen: ResumenDashboard): string {
    let respuesta = 'Resumen del negocio:\n\n';

    respuesta += `VENTAS:\n`;
    respuesta += `  - Hoy: $${resumen.ventasHoy.toLocaleString()} COP\n`;
    respuesta += `  - Este mes: $${resumen.ventasMes.toLocaleString()} COP\n\n`;

    respuesta += `OPERACIONES:\n`;
    respuesta += `  - Pedidos pendientes: ${resumen.pedidosPendientes}\n`;
    respuesta += `  - Productos con stock bajo: ${resumen.productosBajoStock}\n\n`;

    respuesta += `ESTADÍSTICAS:\n`;
    respuesta += `  - Clientes activos: ${resumen.clientesActivos}\n`;
    respuesta += `  - Productos activos: ${resumen.productosActivos}\n`;

    return respuesta;
  }
}

export default new ResumenVentasTool();
