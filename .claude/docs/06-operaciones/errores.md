# Manejo de Errores

## Principios

1. **El negocio nunca para** - Si IA falla, hay UI tradicional
2. **Fallar rápido** - Timeouts cortos, detección temprana
3. **Nunca perder datos** - Operaciones críticas son transaccionales
4. **Transparencia sin alarmar** - Mensajes claros, sin detalles técnicos

## Errores de IA

### LLM Timeout

**Config**: 10s timeout, 2 reintentos

**Respuesta Web**:
```
"El asistente está tardando. Puedes usar la búsqueda manual."
[Reintentar] [Buscar productos]
```

**Respuesta WhatsApp**:
```
"Disculpa, estoy lento. Dame un minuto o llama al [número]."
```

### LLM No Entiende

**Confianza < 0.4**:
```
"No logré entender. Prueba con:
- 'Stock de cemento'
- 'Pedido para [cliente]'
- 'Historial de [cliente]'"
```

### Modo Sin IA

Si errores consecutivos > 10:
- Activar modo degradado
- UI: Mostrar banner + botones de navegación manual
- WA: "Asistente en mantenimiento, llama al [número]"
- Recovery automático cada 60s

## Errores de Backend

### Base de Datos No Disponible

- 3 reintentos con backoff
- Si falla: 503, "Sistema temporalmente no disponible"
- Alerta crítica a admins

### Validación de Negocio

| Error | Mensaje |
|-------|---------|
| Stock insuficiente | "Solo hay X unidades de [producto]" |
| Cliente no existe | "No encontré al cliente [nombre]" |
| Código duplicado | "Ya existe producto con código [código]" |
| Sin permiso | "No tienes permiso para esta acción" |

## Errores de WhatsApp

### Conexión Perdida

```typescript
if (connection === 'close') {
  if (statusCode !== 401) {
    // Reconectar con backoff
    setTimeout(() => reconnect(), 5000);
  } else {
    // Auth revocada, necesita QR
    notifyAdmin('QR_REQUIRED');
  }
}
```

### Rate Limit WhatsApp

- Pausar envíos
- Encolar mensajes
- Alertar admin
- Reanudar cuando WA permita

## Niveles de Degradación

```
NIVEL 0 - FULL: Todo funcionando
    ↓
NIVEL 1 - DEGRADED_AI: IA lenta/parcial
    ↓
NIVEL 2 - NO_AI: Solo UI tradicional
    ↓
NIVEL 3 - READONLY: Solo consultas
    ↓
NIVEL 4 - MAINTENANCE: No disponible
```

## Patrones de Resiliencia

### Circuit Breaker

```typescript
const circuit = new CircuitBreaker({
  failureThreshold: 5,
  resetTimeout: 30000
});

try {
  return await circuit.execute(() => callLLM(prompt));
} catch (e) {
  if (e instanceof CircuitBreakerOpen) {
    return fallbackResponse();
  }
}
```

### Retry con Backoff

```
Intento 1: Inmediato
Intento 2: +1s
Intento 3: +2s
Intento 4: +4s
Máximo: 4 intentos o 10s total
```
