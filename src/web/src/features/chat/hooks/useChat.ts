// Hook personalizado para logica del chat

import { useState, useCallback, useRef, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { chatService } from '../services/chatService';
import type { ChatMessage } from '../types';
import { notificar } from '@/lib/toast';

// Generar UUID simple
function generarId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function useChat() {
  const { usuario } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string>(() => generarId());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll al final cuando llegan mensajes nuevos
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Mutation para enviar mensaje
  const enviarMutation = useMutation({
    mutationFn: async (mensaje: string) => {
      if (!usuario) throw new Error('No autenticado');
      return chatService.enviarMensaje(
        mensaje,
        sessionId,
        usuario.id,
        usuario.tenantId
      );
    },
    onMutate: async (mensaje) => {
      // Agregar mensaje del usuario inmediatamente (optimistic update)
      const userMessage: ChatMessage = {
        id: generarId(),
        sessionId,
        role: 'user',
        content: mensaje,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMessage]);
    },
    onSuccess: (response) => {
      // Actualizar sessionId si el servidor devolvió uno diferente
      if (response.sessionId && response.sessionId !== sessionId) {
        setSessionId(response.sessionId);
      }

      // Agregar respuesta del asistente
      const assistantMessage: ChatMessage = {
        id: generarId(),
        sessionId: response.sessionId || sessionId,
        role: 'assistant',
        content: response.respuesta,
        timestamp: new Date(),
        toolsUsed: response.accionesEjecutadas,
        tokensUsados: response.tokensUsados,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    },
    onError: (error) => {
      console.error('Error al enviar mensaje:', error);
      notificar.error('Error al enviar mensaje. Intenta de nuevo.');
      // Remover ultimo mensaje del usuario si fallo
      setMessages((prev) => prev.slice(0, -1));
    },
  });

  // Iniciar nueva sesion
  const nuevaSesion = useCallback(() => {
    setMessages([]);
    setSessionId(generarId());
  }, []);

  // Limpiar mensajes sin cambiar sesion
  const limpiarMensajes = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    sessionId,
    isLoading: enviarMutation.isPending,
    enviarMensaje: enviarMutation.mutate,
    nuevaSesion,
    limpiarMensajes,
    messagesEndRef,
  };
}
