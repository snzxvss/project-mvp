// Registro central de todas las tools

import { toolRegistry, registrarTools } from './base/index.js';
import { logger } from '../services/logger.js';

// Importar tools de productos
import buscarProductosTool from './productos/buscar-productos.tool.js';

// Importar tools de inventario
import consultarStockTool from './inventario/consultar-stock.tool.js';

// Importar tools de clientes
import registrarClienteTool from './clientes/registrar-cliente.tool.js';

// Importar tools de dashboard
import productosMasVendidosTool from './dashboard/productos-mas-vendidos.tool.js';
import alertasStockTool from './dashboard/alertas-stock.tool.js';
import resumenVentasTool from './dashboard/resumen-ventas.tool.js';
import pedidosRecientesTool from './dashboard/pedidos-recientes.tool.js';

// Lista de todas las tools disponibles
const allTools = [
  // Productos
  buscarProductosTool,

  // Inventario
  consultarStockTool,

  // Clientes
  registrarClienteTool,

  // Dashboard
  productosMasVendidosTool,
  alertasStockTool,
  resumenVentasTool,
  pedidosRecientesTool,

  // TODO: Agregar las demás tools cuando se implementen:
  // - obtener-producto.tool.ts
  // - listar-categorias.tool.ts
  // - productos-similares.tool.ts
  // - productos-frecuentes.tool.ts
  // - productos-destacados.tool.ts
  // - verificar-disponibilidad.tool.ts
  // - productos-stock-bajo.tool.ts
  // - productos-sin-movimiento.tool.ts
  // - analisis-rotacion.tool.ts
  // - crear-pedido.tool.ts
  // - agregar-item-pedido.tool.ts
  // - ver-carrito.tool.ts
  // - limpiar-carrito.tool.ts
  // - calcular-total.tool.ts
  // - confirmar-pedido.tool.ts
  // - consultar-pedido.tool.ts
  // - historial-pedidos.tool.ts
  // - cancelar-pedido.tool.ts
  // - pedidos-pendientes.tool.ts
  // - buscar-cliente.tool.ts
  // - obtener-cliente.tool.ts
  // - actualizar-cliente.tool.ts
  // - identificar-cliente-wa.tool.ts
  // - clientes-frecuentes.tool.ts
  // - clientes-inactivos.tool.ts
  // - clientes-con-deuda.tool.ts
  // - historial-cliente.tool.ts
  // - segmentar-clientes.tool.ts
  // - estadisticas-ventas.tool.ts
  // - top-productos.tool.ts
  // - top-clientes.tool.ts
  // - comparar-periodos.tool.ts
  // - tendencias-ventas.tool.ts
  // - analisis-margenes.tool.ts
  // - resumen-diario.tool.ts
  // - alertas-negocio.tool.ts
  // - kpis-dashboard.tool.ts
  // - obtener-horarios.tool.ts
  // - obtener-ubicacion.tool.ts
  // - metodos-pago.tool.ts
  // - zonas-entrega.tool.ts
  // - info-negocio.tool.ts
  // - promociones-activas.tool.ts
  // - procesar-imagen-ocr.tool.ts
  // - interpretar-factura.tool.ts
  // - identificar-producto-imagen.tool.ts
  // - recomendar-productos.tool.ts
  // - recomendar-reposicion.tool.ts
  // - sugerir-promocion.tool.ts
  // - analisis-oportunidades.tool.ts
];

/**
 * Inicializa el registro de tools
 */
export function inicializarTools(): void {
  logger.info('Inicializando registro de tools...');

  registrarTools(allTools);

  const stats = toolRegistry.obtenerEstadisticas();
  logger.info(`Tools registradas: ${stats.total}`);
  logger.debug('Tools por categoría:', stats.porCategoria);
}

// Exportar registry y helpers
export { toolRegistry, registrarTools, ejecutarTool, obtenerDefinicionesTools } from './base/index.js';

// Exportar tools individuales para uso directo
export { buscarProductosTool, consultarStockTool, registrarClienteTool };
