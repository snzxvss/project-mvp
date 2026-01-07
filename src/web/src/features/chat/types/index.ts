// Tipos del modulo Chat IA

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  toolsUsed?: string[];
  tokensUsados?: number;
}

export interface ChatSession {
  id: string;
  titulo: string;
  creadoEn: Date;
  actualizadoEn: Date;
  mensajesCount: number;
  ultimoMensaje?: string;
}

export interface ChatRequest {
  mensaje: string;
  sessionId: string;
  tenantId: number;
  canal: 'web';
  userId: number;
}

export interface ChatResponse {
  respuesta: string;
  sessionId: string;
  intentDetectado?: string;
  accionesEjecutadas: string[];
  usoIa: boolean;
  tokensUsados?: number;
}

export interface ChatUsage {
  usado: number;
  limite: number;
  porcentajeUsado: number;
}
