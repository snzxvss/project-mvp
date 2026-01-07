// Cliente HTTP para comunicación con API .NET

import axios, { type AxiosInstance, type AxiosError } from 'axios';
import { config } from '../../config/index.js';
import { logger } from '../logger.js';
import type {
  ApiResponse,
  PaginacionResultado,
  Producto,
  ClienteWhatsApp,
  Pedido,
  EstadisticasVentas,
  TenantInfo,
  AlertaNegocio,
} from '../../types/index.js';

// Cliente Axios configurado
let apiClient: AxiosInstance | null = null;

/**
 * Obtiene el cliente Axios configurado
 */
function getClient(): AxiosInstance {
  if (!apiClient) {
    apiClient = axios.create({
      baseURL: config.dotnetApiUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Api-Key': config.jwtSecret, // Para comunicación interna
      },
    });

    // Interceptor de request para logging
    apiClient.interceptors.request.use(
      (req) => {
        logger.debug(`API .NET Request: ${req.method?.toUpperCase()} ${req.url}`);
        return req;
      },
      (error) => {
        logger.error('API .NET Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Interceptor de response
    apiClient.interceptors.response.use(
      (res) => {
        logger.debug(`API .NET Response: ${res.status} ${res.config.url}`);
        return res;
      },
      (error: AxiosError) => {
        const errorMessage = error.response?.data || error.message;
        logger.error(`API .NET Error: ${error.config?.url}`, errorMessage);
        return Promise.reject(error);
      }
    );
  }

  return apiClient;
}

/**
 * Maneja errores de la API
 */
function handleError<T>(error: unknown): ApiResponse<T> {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiResponse<T>>;
    return {
      exito: false,
      mensaje: axiosError.response?.data?.mensaje || axiosError.message,
      errores: axiosError.response?.data?.errores || [axiosError.message],
    };
  }

  return {
    exito: false,
    mensaje: error instanceof Error ? error.message : 'Error desconocido',
    errores: ['Error de comunicación con API'],
  };
}

// ============================================
// PRODUCTOS
// ============================================

export async function buscarProductos(
  tenantId: number,
  params: {
    query?: string;
    categoriaId?: number;
    precioMin?: number;
    precioMax?: number;
    soloConStock?: boolean;
    limite?: number;
    offset?: number;
  }
): Promise<ApiResponse<PaginacionResultado<Producto>>> {
  try {
    const client = getClient();
    // Usar endpoint interno que no requiere JWT
    const response = await client.get(`/api/internal/tenant/${tenantId}/productos`, {
      params: {
        busqueda: params.query,
        categoriaId: params.categoriaId,
        pageSize: params.limite || 10,
        pageNumber: params.offset ? Math.floor(params.offset / (params.limite || 10)) + 1 : 1,
      },
    });

    // Mapear nombres de propiedades de .NET a MCP
    const dotnetData = response.data;
    if (dotnetData.exito && dotnetData.data) {
      const rawData = dotnetData.data as {
        items: Producto[];
        totalCount: number;
        pageNumber: number;
        pageSize: number;
        totalPages: number;
      };
      return {
        exito: true,
        data: {
          items: rawData.items || [],
          totalItems: rawData.totalCount || 0,
          paginaActual: rawData.pageNumber || 1,
          totalPaginas: rawData.totalPages || 1,
          itemsPorPagina: rawData.pageSize || 10,
        },
      };
    }
    return dotnetData;
  } catch (error) {
    return handleError(error);
  }
}

export async function obtenerProducto(
  tenantId: number,
  productoId: number
): Promise<ApiResponse<Producto>> {
  try {
    const client = getClient();
    // Usar endpoint interno que no requiere JWT
    const response = await client.get(`/api/internal/tenant/${tenantId}/productos/${productoId}`);
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function consultarStock(
  tenantId: number,
  productoId: number
): Promise<ApiResponse<{ productoId: number; stock: number; stockMinimo: number; disponible: boolean }>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/productos/${productoId}/stock`, {
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function listarCategorias(
  tenantId: number
): Promise<ApiResponse<Array<{ id: number; nombre: string; productosCount?: number }>>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/categorias`, {
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

// ============================================
// CLIENTES
// ============================================

export async function buscarCliente(
  tenantId: number,
  params: { query?: string; telefono?: string; nit?: string }
): Promise<ApiResponse<PaginacionResultado<ClienteWhatsApp>>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/clientes`, {
      params,
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function obtenerCliente(
  tenantId: number,
  clienteId: number
): Promise<ApiResponse<ClienteWhatsApp>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/clientes/${clienteId}`, {
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function buscarClientePorWhatsApp(
  tenantId: number,
  numeroWhatsapp: string
): Promise<ApiResponse<ClienteWhatsApp | null>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/clientes/whatsapp/${encodeURIComponent(numeroWhatsapp)}`, {
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    // Si es 404, retornar null (cliente no encontrado)
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return { exito: true, data: null };
    }
    return handleError(error);
  }
}

export async function registrarCliente(
  tenantId: number,
  cliente: Omit<ClienteWhatsApp, 'id' | 'activo' | 'fechaRegistro'>
): Promise<ApiResponse<ClienteWhatsApp>> {
  try {
    const client = getClient();
    // Usar endpoint interno que no requiere JWT
    const response = await client.post(`/api/internal/tenant/${tenantId}/clientes`, cliente);
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function actualizarCliente(
  tenantId: number,
  clienteId: number,
  datos: Partial<ClienteWhatsApp>
): Promise<ApiResponse<ClienteWhatsApp>> {
  try {
    const client = getClient();
    const response = await client.put(`/api/clientes/${clienteId}`, datos, {
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

// ============================================
// PEDIDOS
// ============================================

export async function crearPedido(
  tenantId: number,
  pedido: Omit<Pedido, 'id' | 'numeroPedido' | 'fechaCreacion'>
): Promise<ApiResponse<Pedido>> {
  try {
    const client = getClient();
    const response = await client.post(`/api/pedidos`, pedido, {
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function obtenerPedido(
  tenantId: number,
  pedidoId: number
): Promise<ApiResponse<Pedido>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/pedidos/${pedidoId}`, {
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function obtenerPedidoPorNumero(
  tenantId: number,
  numeroPedido: string
): Promise<ApiResponse<Pedido>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/pedidos/numero/${encodeURIComponent(numeroPedido)}`, {
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function listarPedidosCliente(
  tenantId: number,
  clienteId: number,
  params?: { limite?: number; estado?: string }
): Promise<ApiResponse<PaginacionResultado<Pedido>>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/clientes/${clienteId}/pedidos`, {
      params,
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function cancelarPedido(
  tenantId: number,
  pedidoId: number,
  motivo?: string
): Promise<ApiResponse<Pedido>> {
  try {
    const client = getClient();
    const response = await client.post(`/api/pedidos/${pedidoId}/cancelar`, { motivo }, {
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

// ============================================
// ESTADÍSTICAS
// ============================================

export async function obtenerEstadisticasVentas(
  tenantId: number,
  params: {
    fechaInicio: string;
    fechaFin: string;
    agruparPor?: string;
    categoriaId?: number;
    vendedorId?: number;
  }
): Promise<ApiResponse<EstadisticasVentas>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/estadisticas/ventas`, {
      params,
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function obtenerTopProductos(
  tenantId: number,
  params?: { periodo?: string; limite?: number; por?: 'cantidad' | 'valor' }
): Promise<ApiResponse<Array<{ producto: Producto; total: number; cantidad: number }>>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/estadisticas/top-productos`, {
      params,
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function obtenerAlertasNegocio(
  tenantId: number
): Promise<ApiResponse<AlertaNegocio[]>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/alertas`, {
      headers: { 'X-Tenant-Id': tenantId.toString() },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

// ============================================
// TENANT / CONFIGURACIÓN
// ============================================

export async function obtenerTenantInfo(tenantId: number): Promise<ApiResponse<TenantInfo>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/internal/tenant/${tenantId}`);
    return { exito: true, data: response.data };
  } catch (error) {
    return handleError(error);
  }
}

export async function obtenerConfiguracionGlobal(
  clave: string
): Promise<ApiResponse<{ clave: string; valor: string }>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/configuracion/${encodeURIComponent(clave)}`);
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

// ============================================
// LLM CONFIGURATION
// ============================================

export interface LlmConfigInternal {
  groqApiKey: string | null;
  openAiApiKey: string | null;
  defaultProvider: string;
  defaultModel: string;
}

export async function obtenerLlmConfig(): Promise<ApiResponse<LlmConfigInternal>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/internal/llm-config`);
    return { exito: true, data: response.data };
  } catch (error) {
    return handleError(error);
  }
}

// ============================================
// DASHBOARD (Endpoints internos)
// ============================================

export interface ProductoMasVendido {
  productoId: number;
  productoCodigo: string;
  productoNombre: string;
  cantidadVendida: number;
  totalVentas: number;
}

export interface AlertaStock {
  productoId: number;
  productoCodigo: string;
  productoNombre: string;
  stockActual: number;
  stockMinimo: number;
  severidad: string;
}

export interface ResumenDashboard {
  ventasHoy: number;
  ventasMes: number;
  pedidosPendientes: number;
  productosBajoStock: number;
  clientesActivos: number;
  productosActivos: number;
}

export interface PedidoReciente {
  id: number;
  numeroPedido: string;
  clienteNombre?: string;
  total: number;
  estado: string;
  fecha: string;
}

export async function obtenerProductosMasVendidos(
  tenantId: number,
  dias: number = 30,
  limite: number = 10
): Promise<ApiResponse<ProductoMasVendido[]>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/internal/tenant/${tenantId}/dashboard/productos-mas-vendidos`, {
      params: { dias, limite },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function obtenerAlertasStock(
  tenantId: number
): Promise<ApiResponse<AlertaStock[]>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/internal/tenant/${tenantId}/dashboard/alertas-stock`);
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function obtenerResumenDashboard(
  tenantId: number
): Promise<ApiResponse<ResumenDashboard>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/internal/tenant/${tenantId}/dashboard/resumen`);
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

export async function obtenerPedidosRecientes(
  tenantId: number,
  limite: number = 10
): Promise<ApiResponse<PedidoReciente[]>> {
  try {
    const client = getClient();
    const response = await client.get(`/api/internal/tenant/${tenantId}/dashboard/pedidos-recientes`, {
      params: { limite },
    });
    return response.data;
  } catch (error) {
    return handleError(error);
  }
}

// Exportar cliente como objeto
export const dotnetClient = {
  // Productos
  buscarProductos,
  obtenerProducto,
  consultarStock,
  listarCategorias,

  // Clientes
  buscarCliente,
  obtenerCliente,
  buscarClientePorWhatsApp,
  registrarCliente,
  actualizarCliente,

  // Pedidos
  crearPedido,
  obtenerPedido,
  obtenerPedidoPorNumero,
  listarPedidosCliente,
  cancelarPedido,

  // Estadísticas
  obtenerEstadisticasVentas,
  obtenerTopProductos,
  obtenerAlertasNegocio,

  // Tenant
  obtenerTenantInfo,
  obtenerConfiguracionGlobal,

  // LLM
  obtenerLlmConfig,

  // Dashboard (interno)
  obtenerProductosMasVendidos,
  obtenerAlertasStock,
  obtenerResumenDashboard,
  obtenerPedidosRecientes,
};

export default dotnetClient;
