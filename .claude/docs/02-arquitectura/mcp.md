# MCP Server

## Qué es

Model Context Protocol (MCP) Server - el puente entre usuarios y Claude.

- Recibe mensajes en lenguaje natural
- Gestiona contexto de conversación
- Define y ejecuta tools
- Orquesta llamadas a Claude API

## Stack

| Tecnología | Uso |
|------------|-----|
| Node.js | Runtime |
| TypeScript | Tipado |
| Express | HTTP server |
| Redis | Sesiones/contexto |

## Endpoints

```
POST   /mcp/message         # Procesar mensaje
GET    /mcp/session/{id}    # Estado de sesión
DELETE /mcp/session/{id}    # Limpiar sesión
GET    /mcp/health          # Health check
```

## Request/Response

```typescript
// Request
interface MCPRequest {
  text: string;
  session_id: string;
  tenant_id: number;
  user_id: number;
  channel: 'web' | 'whatsapp';
  cliente_id?: number;  // Si viene de WA
}

// Response
interface MCPResponse {
  text: string;
  session_id: string;
  intent_detected: string;
  confidence: number;
  actions_taken: string[];
  requires_confirmation?: {
    action: string;
    details: any;
  };
}
```

## Tools Disponibles

```typescript
const tools = [
  {
    name: "buscar_productos",
    description: "Busca productos en el inventario por nombre o código",
    parameters: {
      query: { type: "string", required: true },
      categoria: { type: "string" }
    }
  },
  {
    name: "consultar_stock",
    description: "Obtiene el stock actual de un producto",
    parameters: {
      producto_id: { type: "number", required: true }
    }
  },
  {
    name: "buscar_cliente",
    description: "Busca un cliente por nombre o documento",
    parameters: {
      query: { type: "string", required: true }
    }
  },
  {
    name: "historial_cliente",
    description: "Obtiene historial de pedidos de un cliente",
    parameters: {
      cliente_id: { type: "number", required: true },
      limite: { type: "number", default: 10 }
    }
  },
  {
    name: "crear_pedido",
    description: "Crea un nuevo pedido para un cliente",
    parameters: {
      cliente_id: { type: "number", required: true },
      items: { type: "array", required: true }
    }
  },
  {
    name: "pedido_recurrente",
    description: "Obtiene productos que un cliente suele pedir",
    parameters: {
      cliente_id: { type: "number", required: true }
    }
  }
];
```

## Flujo de Procesamiento

```
1. Usuario: "Cuánto cemento hay?"
2. MCP construye prompt con tools disponibles
3. MCP → Claude API
4. Claude decide: usar tool "buscar_productos" con query "cemento"
5. MCP ejecuta: GET /api/productos/buscar?q=cemento
6. MCP envía resultado a Claude
7. Claude genera respuesta: "Tienes 45 bultos de Cemento Argos..."
8. MCP → Response al usuario
```

## Gestión de Contexto

```typescript
// Redis key: mcp:session:{tenant_id}:{session_id}
interface SessionContext {
  tenant_id: number;
  user_id: number;
  channel: string;
  messages: Message[];      // Historial
  last_intent: string;
  pending_action?: any;     // Acción esperando confirmación
  created_at: Date;
  updated_at: Date;
}

// TTL: 30 minutos de inactividad
```

## Confirmación de Acciones

Acciones que modifican datos requieren confirmación:

```
Usuario: "Cancela el pedido de López"

IA: "Voy a cancelar el pedido #1234 de Ferretería López por $450,000.
     ¿Confirmas? [Sí] [No]"

Usuario: "Sí"

IA: "Pedido #1234 cancelado."
```
