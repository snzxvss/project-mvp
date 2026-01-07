// Chat Service - Orquesta el flujo del chat con LLM y Tools

import { logger } from '../logger.js';
import { sessionService, crearSesion, obtenerSesion } from '../session/session.service.js';
import { createLLMService, clearLLMServiceCache } from '../llm/llm.factory.js';
import { toolRegistry, obtenerDefinicionesTools } from '../../tools/index.js';
import { buildSystemPrompt, buildWebContext, buildWhatsAppContext } from '../../prompts/system.prompt.js';
import { dotnetClient } from '../api/dotnet.client.js';
import { config } from '../../config/index.js';
import { Canal, Plan } from '../../types/index.js';
import type { LLMMessage, ILLMService } from '../../types/llm.types.js';
import type { ToolContext } from '../../types/tools.types.js';

export interface ChatRequest {
  mensaje: string;
  sessionId: string;
  tenantId: number;
  canal: Canal;
  userId?: number;
  clienteWhatsapp?: string;
}

export interface ChatResponse {
  respuesta: string;
  sessionId: string;
  intentDetectado: string | null;
  accionesEjecutadas: string[];
  usoIa: boolean;
  tokensUsados: number;
}

/**
 * Tipos de intención del mensaje
 */
type TipoIntencion = 'conversacional' | 'consulta_datos' | 'razonamiento';

interface ResultadoClasificacion {
  tipo: TipoIntencion;
  toolSugerida?: string;
  confianza: number;
}

/**
 * Clasifica la intención del mensaje del usuario usando LLM
 */
async function clasificarIntencion(
  llmService: ILLMService,
  mensaje: string,
  _toolsDisponibles: string[]
): Promise<ResultadoClasificacion> {
  const promptClasificacion = `Clasifica este mensaje. Responde SOLO JSON.

MENSAJE: "${mensaje}"

EJEMPLOS:
- "Hola" → {"tipo":"conversacional","toolSugerida":null,"confianza":0.95}
- "Gracias" → {"tipo":"conversacional","toolSugerida":null,"confianza":0.95}
- "Cuáles son los más vendidos?" → {"tipo":"consulta_datos","toolSugerida":"productos_mas_vendidos","confianza":0.95}
- "Qué productos hay?" → {"tipo":"consulta_datos","toolSugerida":"buscar_productos","confianza":0.9}
- "Si vendo 10 más, cuánto sería?" → {"tipo":"razonamiento","toolSugerida":null,"confianza":0.9}
- "Cuánto generaría si vendo X?" → {"tipo":"razonamiento","toolSugerida":null,"confianza":0.9}
- "Y si duplico las ventas?" → {"tipo":"razonamiento","toolSugerida":null,"confianza":0.9}

TIPOS:
- conversacional: saludos, despedidas, agradecimientos
- razonamiento: cálculos, proyecciones, "si...", "cuánto sería", "y si..."
- consulta_datos: pide datos NUEVOS del sistema

JSON:`;

  try {
    const response = await llmService.chat(
      [{ role: 'user', content: promptClasificacion }],
      { temperature: 0, maxTokens: 80 }
    );

    const contenido = response.choices[0]?.message.content?.trim() || '';
    logger.debug(`Clasificador respuesta raw: ${contenido}`);

    // Intentar parsear JSON
    const jsonMatch = contenido.match(/\{[^}]+\}/);
    if (jsonMatch) {
      const resultado = JSON.parse(jsonMatch[0]) as ResultadoClasificacion;
      logger.info(`Clasificacion: tipo=${resultado.tipo}, tool=${resultado.toolSugerida}, confianza=${resultado.confianza}`);
      return resultado;
    } else {
      logger.warn(`Clasificador no retornó JSON válido: ${contenido}`);
    }
  } catch (error) {
    logger.error('Error clasificando intencion:', error);
  }

  // Fallback: asumir consulta de datos para no bloquear funcionalidad
  logger.info('Fallback: asumiendo consulta_datos');
  return { tipo: 'consulta_datos', confianza: 0.5 };
}

// Cache de config LLM
let llmConfigCache: {
  groqApiKey: string | null;
  openAiApiKey: string | null;
  defaultProvider: string;
  defaultModel: string;
} | null = null;
let llmConfigCacheTime = 0;
const LLM_CONFIG_CACHE_TTL = 5 * 60 * 1000; // 5 minutos

/**
 * Obtiene la configuracion LLM desde la BD (con cache)
 */
async function getLlmConfig() {
  const now = Date.now();

  if (llmConfigCache && (now - llmConfigCacheTime) < LLM_CONFIG_CACHE_TTL) {
    return llmConfigCache;
  }

  try {
    const response = await dotnetClient.obtenerLlmConfig();
    if (response.exito && response.data) {
      llmConfigCache = response.data;
      llmConfigCacheTime = now;
      // Limpiar cache de servicios LLM para usar nuevas keys
      clearLLMServiceCache();
      logger.info('Config LLM cargada desde BD');
      return llmConfigCache;
    }
  } catch (error) {
    logger.error('Error obteniendo config LLM desde BD:', error);
  }

  // Fallback a config de env
  return {
    groqApiKey: config.llm.groqApiKey,
    openAiApiKey: config.llm.openaiApiKey,
    defaultProvider: config.llm.defaultProvider,
    defaultModel: config.llm.defaultModel,
  };
}

/**
 * Obtiene el servicio LLM con las keys de la BD
 */
async function getLLMService(): Promise<ILLMService> {
  const llmConfig = await getLlmConfig();

  const provider = llmConfig.defaultProvider as 'groq' | 'openai';
  const apiKey = provider === 'groq' ? llmConfig.groqApiKey : llmConfig.openAiApiKey;

  if (!apiKey) {
    throw new Error(`API key no configurada para proveedor: ${provider}`);
  }

  return createLLMService({
    provider,
    model: llmConfig.defaultModel,
    apiKey,
  });
}

/**
 * Procesa un mensaje de chat con IA
 */
export async function procesarChat(request: ChatRequest): Promise<ChatResponse> {
  const { mensaje, sessionId, tenantId, canal, userId, clienteWhatsapp } = request;

  try {
    // 1. Obtener o crear sesion
    let session = await obtenerSesion(sessionId);

    if (!session) {
      // Crear nueva sesion
      session = await crearSesion({
        tenantId,
        canal,
        plan: Plan.GRATUITO, // TODO: obtener del tenant
        userId,
        clienteWhatsapp,
      });
      logger.info(`Nueva sesion creada: ${session.id}`);
    }

    // 2. Obtener info del tenant para el prompt
    const tenantInfo = await dotnetClient.obtenerTenantInfo(tenantId);
    const tenantNombre = tenantInfo.data?.nombre || `Tenant ${tenantId}`;

    // 3. Agregar mensaje del usuario a la sesion y actualizar local
    session = await sessionService.agregarMensaje(session.id, {
      role: 'user',
      content: mensaje,
    }) || session;

    logger.debug(`Historial de mensajes: ${session.mensajes.length} mensajes`);

    // 4. Construir mensajes para el LLM
    const systemPrompt = buildSystemPrompt({
      tenantNombre,
      plan: session.plan,
      canal: canal === Canal.WHATSAPP ? 'whatsapp' : 'web',
      usuarioNombre: undefined, // TODO: obtener nombre del usuario
    });

    // Agregar contexto adicional segun canal
    const contextExtra = canal === Canal.WHATSAPP ? buildWhatsAppContext() : buildWebContext();

    const messages: LLMMessage[] = [
      { role: 'system', content: systemPrompt + contextExtra },
      ...session.mensajes,
    ];

    // 5. Obtener definiciones de tools disponibles
    const toolContext: ToolContext = {
      session,
      tenantId,
      canal,
      plan: session.plan as Plan,
      userId,
      clienteId: session.clienteId,
    };

    const toolDefinitions = obtenerDefinicionesTools(toolContext);
    logger.info(`Tools disponibles para LLM: ${toolDefinitions.length}`, {
      tools: toolDefinitions.map(t => t.function.name),
      contexto: { canal, plan: session.plan },
    });

    // 6. Obtener servicio LLM
    const llmService = await getLLMService();

    // 6.1 Clasificar intención del mensaje
    const toolNames = toolDefinitions.map(t => t.function.name);
    const clasificacion = await clasificarIntencion(llmService, mensaje, toolNames);

    // 6.2 Si es conversacional o razonamiento, responder sin tools
    if (clasificacion.tipo === 'conversacional' || clasificacion.tipo === 'razonamiento') {
      logger.info(`Mensaje ${clasificacion.tipo} detectado, respondiendo sin tools`);
      const response = await llmService.chat(messages, {
        tools: [],
        toolChoice: 'none',
        temperature: 0.7,
        maxTokens: 1024,
      });

      const respuestaFinal = response.choices[0]?.message.content || '¡Hola! ¿En qué puedo ayudarte?';

      await sessionService.agregarMensaje(session.id, {
        role: 'assistant',
        content: respuestaFinal,
      });

      await sessionService.actualizar(session.id, {
        mensajesIAUsados: (session.mensajesIAUsados || 0) + 1,
      });

      return {
        respuesta: respuestaFinal,
        sessionId: session.id,
        intentDetectado: clasificacion.tipo,
        accionesEjecutadas: [],
        usoIa: true,
        tokensUsados: response.usage.totalTokens,
      };
    }

    // 6.3 Es consulta de datos - usar tools
    // Agregar hint al sistema si el clasificador sugirió una tool
    if (clasificacion.toolSugerida && clasificacion.confianza >= 0.7) {
      const hintMessage = `[SISTEMA: Para esta consulta, usa la herramienta "${clasificacion.toolSugerida}"]`;
      messages[0].content = messages[0].content + '\n\n' + hintMessage;
      logger.info(`Hint agregado: usar ${clasificacion.toolSugerida}`);
    }

    let response = await llmService.chat(messages, {
      tools: toolDefinitions,
      toolChoice: 'auto',
      temperature: 0.5, // Menos aleatorio para mejor selección de tools
      maxTokens: 1024,
    });

    let tokensUsados = response.usage.totalTokens;
    const accionesEjecutadas: string[] = [];
    let iteraciones = 0;
    const MAX_ITERACIONES = 3; // Reducido de 5 a 3
    const toolCallsHistory: string[] = []; // Para detectar llamadas repetidas
    let forzarRespuestaFinal = false;

    // 7. Loop de tools mientras el LLM las solicite
    while (
      response.choices[0]?.finishReason === 'tool_calls' &&
      response.choices[0]?.message.toolCalls &&
      iteraciones < MAX_ITERACIONES &&
      !forzarRespuestaFinal
    ) {
      iteraciones++;
      const toolCalls = response.choices[0].message.toolCalls;
      const toolName = toolCalls[0]?.function.name;

      logger.info(`LLM solicita ${toolCalls.length} tool calls (iteracion ${iteraciones}): ${toolName}`);

      // Agregar mensaje del asistente al historial (el contenido puede ser vacio cuando hay tool calls)
      if (response.choices[0].message.content) {
        messages.push({
          role: 'assistant',
          content: response.choices[0].message.content,
        });
      }

      // Ejecutar cada tool
      for (const toolCall of toolCalls) {
        const currentToolName = toolCall.function.name;
        let params: unknown;

        try {
          params = JSON.parse(toolCall.function.arguments);
        } catch {
          params = {};
        }

        // Detectar llamadas repetidas (misma tool + params similares)
        const toolCallSignature = `${currentToolName}:${JSON.stringify(params)}`;
        if (toolCallsHistory.includes(toolCallSignature)) {
          logger.warn(`Tool call repetida detectada: ${currentToolName}, forzando respuesta final`);
          forzarRespuestaFinal = true;
          break;
        }
        toolCallsHistory.push(toolCallSignature);

        logger.info(`Ejecutando tool: ${currentToolName}`, params);
        accionesEjecutadas.push(currentToolName);

        const result = await toolRegistry.ejecutar(currentToolName, params, toolContext);

        // Agregar resultado al historial
        messages.push({
          role: 'tool',
          content: JSON.stringify(result),
          toolCallId: toolCall.id,
        });
      }

      if (forzarRespuestaFinal) {
        break;
      }

      // Llamar al LLM de nuevo con los resultados
      // Después de la primera iteración, forzar respuesta sin más tools
      const nextToolChoice = iteraciones >= 1 ? 'none' : 'auto';

      response = await llmService.chat(messages, {
        tools: toolDefinitions,
        toolChoice: nextToolChoice as 'auto' | 'none',
        temperature: 0.7,
        maxTokens: 1024,
      });

      tokensUsados += response.usage.totalTokens;
    }

    // Si se forzó respuesta final o el LLM sigue pidiendo tools, hacer una última llamada sin tools
    if (forzarRespuestaFinal || response.choices[0]?.finishReason === 'tool_calls') {
      logger.info('Forzando respuesta final sin más tool calls');
      response = await llmService.chat(messages, {
        tools: [],
        toolChoice: 'none',
        temperature: 0.7,
        maxTokens: 1024,
      });
      tokensUsados += response.usage.totalTokens;
    }

    // 8. Obtener respuesta final
    const respuestaFinal = response.choices[0]?.message.content ||
      'No encontré información. El inventario puede estar vacío o el término de búsqueda no coincide con ningún producto.';

    // 9. Guardar respuesta del asistente en la sesion
    await sessionService.agregarMensaje(session.id, {
      role: 'assistant',
      content: respuestaFinal,
    });

    // 10. Actualizar contador de mensajes IA
    await sessionService.actualizar(session.id, {
      mensajesIAUsados: (session.mensajesIAUsados || 0) + 1,
    });

    logger.info(`Chat procesado: ${tokensUsados} tokens, ${accionesEjecutadas.length} tools`);

    return {
      respuesta: respuestaFinal,
      sessionId: session.id,
      intentDetectado: null, // TODO: detectar intent
      accionesEjecutadas,
      usoIa: true,
      tokensUsados,
    };

  } catch (error) {
    logger.error('Error procesando chat:', error);

    // Retornar error amigable
    return {
      respuesta: 'Lo siento, ocurrio un error al procesar tu mensaje. Por favor intenta de nuevo en unos momentos.',
      sessionId,
      intentDetectado: null,
      accionesEjecutadas: [],
      usoIa: false,
      tokensUsados: 0,
    };
  }
}

export const chatService = {
  procesar: procesarChat,
};

export default chatService;
