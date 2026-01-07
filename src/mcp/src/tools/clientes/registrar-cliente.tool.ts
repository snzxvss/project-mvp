// Tool: registrar_cliente - Registra un nuevo cliente en el sistema

import { BaseTool, z, type ToolMetadata, type ToolContext, type ToolResult } from '../base/index.js';
import type { LLMToolParameter } from '../../types/llm.types.js';
import type { ClienteWhatsApp } from '../../types/index.js';
import { dotnetClient } from '../../services/api/dotnet.client.js';

// Tipo de parámetros
interface RegistrarClienteParams {
  nombre: string;
  telefono: string;
  email?: string;
  direccion?: string;
  nit?: string;
  tipoCliente?: 'persona' | 'empresa';
}

export class RegistrarClienteTool extends BaseTool<RegistrarClienteParams, ClienteWhatsApp> {
  readonly metadata: ToolMetadata = {
    nombre: 'registrar_cliente',
    descripcion:
      'Registra un nuevo cliente en el sistema. ' +
      'El número de WhatsApp se asocia automáticamente si viene de ese canal.',
    categoria: 'clientes',
    disponibleEn: 'ambos', // Disponible en todos los canales
    planesPermitidos: ['todos'], // Disponible en TODOS los planes
  };

  protected readonly paramsSchema = z.object({
    nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
    telefono: z.string().min(7, 'El teléfono debe tener al menos 7 dígitos'),
    email: z.string().email('Email inválido').optional(),
    direccion: z.string().optional(),
    nit: z.string().optional(),
    tipoCliente: z.enum(['persona', 'empresa']).optional(),
  });

  protected readonly paramsDescription: Record<string, LLMToolParameter> = {
    nombre: {
      type: 'string',
      description: 'Nombre completo del cliente',
    },
    telefono: {
      type: 'string',
      description: 'Teléfono principal del cliente',
    },
    email: {
      type: ['string', 'null'],
      description: 'Correo electrónico (opcional)',
    },
    direccion: {
      type: ['string', 'null'],
      description: 'Dirección de entrega (opcional)',
    },
    nit: {
      type: ['string', 'null'],
      description: 'NIT o cédula para facturación (opcional)',
    },
    tipoCliente: {
      type: ['string', 'null'],
      description: 'Tipo de cliente: persona o empresa',
      enum: ['persona', 'empresa'],
    },
  };

  protected readonly requiredParams = ['nombre', 'telefono'];

  async ejecutar(
    params: RegistrarClienteParams,
    context: ToolContext
  ): Promise<ToolResult<ClienteWhatsApp>> {
    const validParams = this.parseParams(params);

    // Verificar si ya existe un cliente con ese teléfono
    const existente = await dotnetClient.buscarCliente(context.tenantId, {
      telefono: validParams.telefono,
    });

    if (existente.exito && existente.data && existente.data.items.length > 0) {
      const clienteExistente = existente.data.items[0];
      return this.exito(
        clienteExistente,
        'Cliente ya registrado',
        `Ya tenemos registrado a ${clienteExistente.nombre} con ese número de teléfono. ` +
          `¿Deseas actualizar sus datos o continuar con la información actual?`
      );
    }

    // Preparar datos del cliente
    const nuevoCliente: Omit<ClienteWhatsApp, 'id' | 'activo' | 'fechaRegistro'> = {
      tenantId: context.tenantId,
      nombre: validParams.nombre,
      telefono: validParams.telefono,
      email: validParams.email,
      direccion: validParams.direccion,
      nit: validParams.nit,
      tipoCliente: validParams.tipoCliente,
      // Si viene de WhatsApp, asociar el número
      numeroWhatsapp: context.session.clienteWhatsapp || validParams.telefono,
    };

    // Registrar cliente
    const response = await dotnetClient.registrarCliente(context.tenantId, nuevoCliente);

    if (!response.exito || !response.data) {
      return this.error(response.mensaje || 'Error al registrar cliente');
    }

    const cliente = response.data;

    // Formatear respuesta para el LLM
    const respuestaLLM = this.formatearRespuestaLLM(cliente);

    return this.exito(cliente, 'Cliente registrado exitosamente', respuestaLLM);
  }

  private formatearRespuestaLLM(cliente: ClienteWhatsApp): string {
    let respuesta = `¡Perfecto! Ya quedaste registrado, ${cliente.nombre}. `;

    if (cliente.direccion) {
      respuesta += `Tu dirección de entrega es: ${cliente.direccion}. `;
    } else {
      respuesta += `Cuando hagas tu primer pedido, me dices tu dirección de entrega. `;
    }

    respuesta += `¿En qué te puedo ayudar hoy?`;

    return respuesta;
  }
}

export default new RegistrarClienteTool();
