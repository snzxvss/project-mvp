// Servicio para comunicacion con MCP Server

import axios from 'axios';
import type { RespuestaDto } from '@/types';
import type { ChatResponse, ChatSession, ChatUsage } from '../types';

const MCP_BASE = '/mcp';

// Cliente axios separado para MCP
const mcpApi = axios.create({
  baseURL: MCP_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token JWT
mcpApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const chatService = {
  /**
   * Envia un mensaje al MCP Server
   */
  async enviarMensaje(
    mensaje: string,
    sessionId: string,
    userId: number,
    tenantId: number
  ): Promise<ChatResponse> {
    const response = await mcpApi.post<RespuestaDto<ChatResponse>>('/chat', {
      mensaje,
      sessionId,
      tenantId,
      canal: 'web',
      userId,
    });

    if (!response.data.exito || !response.data.data) {
      throw new Error(response.data.mensaje || 'Error al enviar mensaje');
    }

    return response.data.data;
  },

  /**
   * Obtiene informacion de una sesion
   */
  async obtenerSesion(sessionId: string): Promise<ChatSession | null> {
    try {
      const response = await mcpApi.get<RespuestaDto<ChatSession>>(`/session/${sessionId}`);
      return response.data.data || null;
    } catch {
      return null;
    }
  },

  /**
   * Elimina una sesion
   */
  async eliminarSesion(sessionId: string): Promise<void> {
    await mcpApi.delete(`/session/${sessionId}`);
  },

  /**
   * Obtiene el uso de IA del mes actual
   */
  async obtenerUso(tenantId: number): Promise<ChatUsage> {
    const response = await mcpApi.get<RespuestaDto<ChatUsage>>(`/usage/${tenantId}`);

    if (!response.data.data) {
      return { usado: 0, limite: 500, porcentajeUsado: 0 };
    }

    return response.data.data;
  },

  /**
   * Verifica el estado del MCP Server
   */
  async verificarEstado(): Promise<boolean> {
    try {
      const response = await mcpApi.get('/health');
      return response.status === 200;
    } catch {
      return false;
    }
  },
};
