// Tool: alertas_stock - Obtiene productos con stock bajo o crítico

import { BaseTool, z, type ToolMetadata, type ToolContext, type ToolResult } from '../base/index.js';
import type { LLMToolParameter } from '../../types/llm.types.js';
import { dotnetClient, type AlertaStock } from '../../services/api/dotnet.client.js';

interface AlertasStockParams {
  // Sin parámetros requeridos
}

interface AlertasStockResult {
  alertas: AlertaStock[];
  totalCriticos: number;
  totalBajos: number;
}

export class AlertasStockTool extends BaseTool<AlertasStockParams, AlertasStockResult> {
  readonly metadata: ToolMetadata = {
    nombre: 'alertas_stock',
    descripcion:
      'Productos con INVENTARIO BAJO o critico que necesitan reabastecimiento. ' +
      'USA SOLO cuando pregunten por: "stock bajo", "productos agotandose", "alertas de inventario". ' +
      'NO usar para preguntas sobre ventas o productos mas vendidos.',
    categoria: 'dashboard',
    disponibleEn: 'ambos',
    planesPermitidos: ['todos'],
  };

  protected readonly paramsSchema = z.object({});

  protected readonly paramsDescription: Record<string, LLMToolParameter> = {};

  protected readonly requiredParams: string[] = [];

  async ejecutar(
    _params: AlertasStockParams,
    context: ToolContext
  ): Promise<ToolResult<AlertasStockResult>> {
    const response = await dotnetClient.obtenerAlertasStock(context.tenantId);

    if (!response.exito || !response.data) {
      return this.error(response.mensaje || 'Error al obtener alertas de stock');
    }

    const alertas = response.data;
    const resultado: AlertasStockResult = {
      alertas,
      totalCriticos: alertas.filter(a => a.severidad === 'critico').length,
      totalBajos: alertas.filter(a => a.severidad === 'bajo').length,
    };

    const respuestaLLM = this.formatearRespuestaLLM(resultado);
    return this.exito(resultado, undefined, respuestaLLM);
  }

  private formatearRespuestaLLM(resultado: AlertasStockResult): string {
    if (resultado.alertas.length === 0) {
      return 'No hay alertas de stock. Todos los productos tienen niveles de inventario adecuados.';
    }

    let respuesta = `Alertas de stock (${resultado.alertas.length} productos):\n\n`;

    if (resultado.totalCriticos > 0) {
      respuesta += `CRÍTICOS (${resultado.totalCriticos}):\n`;
      for (const a of resultado.alertas.filter(x => x.severidad === 'critico')) {
        respuesta += `  - ${a.productoNombre}: ${a.stockActual} unidades (mínimo: ${a.stockMinimo})\n`;
      }
      respuesta += '\n';
    }

    if (resultado.totalBajos > 0) {
      respuesta += `STOCK BAJO (${resultado.totalBajos}):\n`;
      for (const a of resultado.alertas.filter(x => x.severidad === 'bajo')) {
        respuesta += `  - ${a.productoNombre}: ${a.stockActual} unidades (mínimo: ${a.stockMinimo})\n`;
      }
    }

    return respuesta;
  }
}

export default new AlertasStockTool();
