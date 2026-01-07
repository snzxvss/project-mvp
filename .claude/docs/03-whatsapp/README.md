# WhatsApp Service

Microservicio separado para WhatsApp via Baileys con pool de proxies gestionado automaticamente.

## Arquitectura

```
┌─────────────────────────────────────────────────────────────────────┐
│                     WHATSAPP SERVICE :3002                           │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                      Session Manager                            │ │
│  │   Tenant 1      Tenant 2      Tenant 3      ...     Tenant N   │ │
│  │   [Socket]      [Socket]      [Socket]              [Socket]   │ │
│  └───────┬────────────┬────────────┬─────────────────────┬────────┘ │
│          │            │            │                     │          │
│  ┌───────▼────────────▼────────────▼─────────────────────▼────────┐ │
│  │                      PROXY POOL                                 │ │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐  │ │
│  │  │ Proxy 1 │ │ Proxy 2 │ │ Proxy 3 │ │ Proxy 4 │ │ Proxy N │  │ │
│  │  │ usado:1 │ │ usado:1 │ │ usado:0 │ │ usado:1 │ │ usado:0 │  │ │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘  │ │
│  │                                                                 │ │
│  │  Asignacion automatica al vincular WhatsApp                    │ │
│  └─────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

## Flujo de Vinculacion (Frontend)

```
┌──────────────────────────────────────────────────────────────────┐
│  CONFIGURACION > WHATSAPP                     [Plan Enterprise]   │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Estado: Sin vincular                                            │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │                                                            │  │
│  │     Escanea el codigo QR con WhatsApp                     │  │
│  │                                                            │  │
│  │              ┌─────────────┐                               │  │
│  │              │ █▀▀▀▀▀▀▀█ │                               │  │
│  │              │ █ QR    █ │                               │  │
│  │              │ █ CODE  █ │                               │  │
│  │              │ █▀▀▀▀▀▀▀█ │                               │  │
│  │              └─────────────┘                               │  │
│  │                                                            │  │
│  │     1. Abre WhatsApp en tu celular                        │  │
│  │     2. Ve a Configuracion > Dispositivos vinculados       │  │
│  │     3. Escanea este codigo                                │  │
│  │                                                            │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  [ Cancelar ]                              [ Regenerar QR ]       │
└──────────────────────────────────────────────────────────────────┘
```

## Flujo Interno (Sistema)

```
1. Cliente va a Configuracion > WhatsApp
2. Frontend verifica plan permite WhatsApp
3. Frontend: POST /wa/session/create { tenantId }
4. WhatsApp Service:
   a. Busca proxy disponible en pool (menos usado)
   b. Asigna proxy al tenant
   c. Crea sesion Baileys con ese proxy
   d. Genera QR
   e. Retorna QR al frontend
5. Cliente escanea QR
6. Baileys confirma conexion
7. Sistema guarda: tenant + proxy asignado + sesion
8. Frontend muestra: "WhatsApp vinculado correctamente"
```

## Pool de Proxies

### Tabla de Configuracion

```sql
CREATE TABLE ProxyPool (
    Id INT PRIMARY KEY IDENTITY,
    Url VARCHAR(200) NOT NULL,        -- socks5://user:pass@ip:port
    Proveedor VARCHAR(50),            -- IPRoyal, Webshare, etc.
    Region VARCHAR(50),               -- Colombia, LATAM, etc.
    Estado VARCHAR(20) DEFAULT 'disponible',  -- disponible, en_uso, error
    TenantAsignado INT REFERENCES Tenants(Id),
    UltimoUso DATETIME,
    Errores INT DEFAULT 0,
    CreadoEn DATETIME DEFAULT GETDATE()
);

-- Indices
CREATE INDEX IX_ProxyPool_Estado ON ProxyPool(Estado);
CREATE INDEX IX_ProxyPool_Tenant ON ProxyPool(TenantAsignado);
```

### Proxy Manager

```typescript
class ProxyPoolManager {
    // Asignar proxy a nuevo tenant
    async assignProxy(tenantId: number): Promise<Proxy> {
        // Buscar proxy disponible con menos uso
        const proxy = await db.query(`
            SELECT TOP 1 * FROM ProxyPool
            WHERE Estado = 'disponible'
            ORDER BY UltimoUso ASC, Errores ASC
        `);

        if (!proxy) {
            throw new Error('No hay proxies disponibles');
        }

        // Marcar como en uso
        await db.query(`
            UPDATE ProxyPool
            SET Estado = 'en_uso',
                TenantAsignado = @tenantId,
                UltimoUso = GETDATE()
            WHERE Id = @proxyId
        `, { tenantId, proxyId: proxy.Id });

        return proxy;
    }

    // Liberar proxy cuando tenant desvincula
    async releaseProxy(tenantId: number): Promise<void> {
        await db.query(`
            UPDATE ProxyPool
            SET Estado = 'disponible',
                TenantAsignado = NULL
            WHERE TenantAsignado = @tenantId
        `, { tenantId });
    }

    // Rotar proxy si hay problemas
    async rotateProxy(tenantId: number): Promise<Proxy> {
        await this.releaseProxy(tenantId);
        return await this.assignProxy(tenantId);
    }

    // Estado del pool
    async getPoolStatus(): Promise<PoolStatus> {
        return await db.query(`
            SELECT
                COUNT(*) as Total,
                SUM(CASE WHEN Estado = 'disponible' THEN 1 ELSE 0 END) as Disponibles,
                SUM(CASE WHEN Estado = 'en_uso' THEN 1 ELSE 0 END) as EnUso,
                SUM(CASE WHEN Estado = 'error' THEN 1 ELSE 0 END) as ConError
            FROM ProxyPool
        `);
    }
}
```

## Session Manager

```typescript
class SessionManager {
    private sessions: Map<number, WASocket> = new Map();
    private proxyPool: ProxyPoolManager;

    // Crear sesion con proxy del pool
    async createSession(tenantId: number): Promise<{ qr: string }> {
        // 1. Obtener proxy del pool
        const proxy = await this.proxyPool.assignProxy(tenantId);

        // 2. Crear socket con ese proxy
        const { state, saveCreds } = await useMultiFileAuthState(
            `./sessions/${tenantId}`
        );

        const socket = makeWASocket({
            auth: state,
            agent: new SocksProxyAgent(proxy.Url),
            browser: ['MVP', 'Chrome', '120.0'],
        });

        // 3. Manejar eventos
        socket.ev.on('creds.update', saveCreds);

        socket.ev.on('connection.update', async (update) => {
            const { connection, qr } = update;

            if (qr) {
                // Enviar QR al frontend via WebSocket/polling
                await this.emitQR(tenantId, qr);
            }

            if (connection === 'open') {
                await this.onConnected(tenantId);
            }

            if (connection === 'close') {
                await this.onDisconnected(tenantId);
            }
        });

        this.sessions.set(tenantId, socket);
        return { qr: 'pending' };  // QR se envia por evento
    }

    // Desconectar y liberar proxy
    async destroySession(tenantId: number): Promise<void> {
        const socket = this.sessions.get(tenantId);
        if (socket) {
            socket.end();
            this.sessions.delete(tenantId);
        }

        // Liberar proxy al pool
        await this.proxyPool.releaseProxy(tenantId);

        // Limpiar archivos de sesion
        await fs.rm(`./sessions/${tenantId}`, { recursive: true });
    }
}
```

## Permisos por Plan

```typescript
// Verificar si plan permite WhatsApp
const PLANES_WHATSAPP = ['pro', 'enterprise'];

async function canUseWhatsApp(tenantId: number): Promise<boolean> {
    const tenant = await getTenant(tenantId);
    return PLANES_WHATSAPP.includes(tenant.Plan);
}

// Middleware en endpoint
app.post('/wa/session/create', async (req, res) => {
    const { tenantId } = req.body;

    if (!await canUseWhatsApp(tenantId)) {
        return res.status(403).json({
            error: 'Plan no incluye WhatsApp',
            upgrade: '/planes'
        });
    }

    // Continuar con creacion...
});
```

## Endpoints

```
POST   /wa/session/create    # Iniciar vinculacion (genera QR)
GET    /wa/session/qr        # Obtener QR actual (polling)
GET    /wa/session/status    # Estado de conexion
DELETE /wa/session           # Desvincular WhatsApp
POST   /wa/send              # Enviar mensaje
GET    /wa/health            # Health check
```

## Frontend - Componente React

```typescript
// features/settings/WhatsAppConfig.tsx
function WhatsAppConfig() {
    const { tenant } = useTenant();
    const [status, setStatus] = useState<'none' | 'scanning' | 'connected'>('none');
    const [qr, setQr] = useState<string | null>(null);

    // Verificar plan
    if (!['pro', 'enterprise'].includes(tenant.plan)) {
        return <UpgradePlanBanner feature="WhatsApp" />;
    }

    const startLinking = async () => {
        setStatus('scanning');
        await api.post('/wa/session/create');
        pollForQR();
    };

    const pollForQR = async () => {
        const interval = setInterval(async () => {
            const res = await api.get('/wa/session/status');

            if (res.qr) setQr(res.qr);
            if (res.status === 'connected') {
                setStatus('connected');
                clearInterval(interval);
            }
        }, 2000);
    };

    const unlink = async () => {
        await api.delete('/wa/session');
        setStatus('none');
        setQr(null);
    };

    return (
        <Card>
            <CardHeader>
                <h2>WhatsApp</h2>
            </CardHeader>
            <CardContent>
                {status === 'none' && (
                    <Button onClick={startLinking}>
                        Vincular WhatsApp
                    </Button>
                )}

                {status === 'scanning' && qr && (
                    <QRCode value={qr} size={256} />
                )}

                {status === 'connected' && (
                    <div>
                        <Badge color="green">Conectado</Badge>
                        <p>{tenant.whatsappNumero}</p>
                        <Button variant="danger" onClick={unlink}>
                            Desvincular
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
```

## Configuracion Admin (Pool)

```
┌──────────────────────────────────────────────────────────────────┐
│  ADMIN > PROXY POOL                                               │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Estado del Pool:                                                │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐    │
│  │ Total: 50  │ │ Libres: 32 │ │ En uso: 16 │ │ Error: 2   │    │
│  └────────────┘ └────────────┘ └────────────┘ └────────────┘    │
│                                                                   │
│  [ + Agregar Proxies ]  [ Importar CSV ]  [ Validar Todos ]      │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │ IP            │ Proveedor │ Estado     │ Tenant    │ Acc  │  │
│  ├────────────────────────────────────────────────────────────┤  │
│  │ 1.2.3.4:1080  │ IPRoyal   │ En uso     │ Ferret... │ [X]  │  │
│  │ 5.6.7.8:1080  │ IPRoyal   │ Disponible │ -         │ [X]  │  │
│  │ 9.10.11.12    │ Webshare  │ Error      │ -         │ [!]  │  │
│  └────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

## Variables de Entorno

```bash
REDIS_URL=redis://localhost:6379
API_URL=http://localhost:5000
MCP_URL=http://localhost:3001
PORT=3002

# Pool minimo recomendado
MIN_PROXIES_AVAILABLE=5  # Alerta si bajan de este numero
```

---

## Flujo de Mensajes

### Arquitectura de Procesamiento

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        FLUJO DE MENSAJE ENTRANTE                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐              │
│  │ WhatsApp │───▶│ Baileys  │───▶│ Message  │───▶│  Queue   │              │
│  │  User    │    │ Socket   │    │ Handler  │    │  (Bull)  │              │
│  └──────────┘    └──────────┘    └──────────┘    └────┬─────┘              │
│                                                       │                     │
│                                    ┌──────────────────┴──────────────────┐  │
│                                    │                                     │  │
│                                    ▼                                     ▼  │
│                             ┌─────────────┐                      ┌──────────┐│
│                             │ Es comando? │──── Si ──────────────▶│ Comando ││
│                             │ (/menu, etc)│                       │ Handler ││
│                             └──────┬──────┘                      └──────────┘│
│                                    │ No                                      │
│                                    ▼                                         │
│                             ┌─────────────┐     ┌──────────┐                │
│                             │    MCP      │────▶│  Claude  │                │
│                             │   Server    │◀────│   API    │                │
│                             └──────┬──────┘     └──────────┘                │
│                                    │                                         │
│                                    ▼                                         │
│                             ┌─────────────┐     ┌──────────┐                │
│                             │  Ejecutar   │────▶│   API    │                │
│                             │   Tools     │◀────│  .NET    │                │
│                             └──────┬──────┘     └──────────┘                │
│                                    │                                         │
│                                    ▼                                         │
│  ┌──────────┐    ┌──────────┐    ┌─────────────┐                           │
│  │ WhatsApp │◀───│ Baileys  │◀───│  Respuesta  │                           │
│  │  User    │    │  Send    │    │  Formateada │                           │
│  └──────────┘    └──────────┘    └─────────────┘                           │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Message Handler

```typescript
class MessageHandler {
    private mcp: MCPClient;
    private queue: Queue;

    async handleIncoming(tenantId: number, message: WAMessage) {
        const { remoteJid, text, type } = extractMessageInfo(message);

        // 1. Guardar mensaje en BD
        const conversacion = await this.getOrCreateConversacion(tenantId, remoteJid);
        await this.guardarMensaje(conversacion.id, 'entrante', text, type);

        // 2. Encolar para procesamiento (evita bloqueos)
        await this.queue.add('process-message', {
            tenantId,
            conversacionId: conversacion.id,
            mensaje: text,
            tipo: type,
            remoteJid
        }, {
            attempts: 3,
            backoff: { type: 'exponential', delay: 1000 }
        });
    }

    async processMessage(job: Job) {
        const { tenantId, conversacionId, mensaje, remoteJid } = job.data;

        // 3. Verificar rate limit
        if (await this.excedioRateLimit(tenantId)) {
            return; // No responder si esta limitado
        }

        // 4. Verificar si es comando
        if (mensaje.startsWith('/')) {
            return await this.handleComando(tenantId, remoteJid, mensaje);
        }

        // 5. Procesar con IA (MCP)
        const respuesta = await this.mcp.processMessage({
            text: mensaje,
            tenant_id: tenantId,
            channel: 'whatsapp',
            session_id: conversacionId.toString(),
            cliente_whatsapp: remoteJid
        });

        // 6. Enviar respuesta
        await this.enviarMensaje(tenantId, remoteJid, respuesta.text);

        // 7. Guardar respuesta en BD
        await this.guardarMensaje(conversacionId, 'saliente', respuesta.text, 'texto');
    }
}
```

---

## Comandos del Bot

### Lista de Comandos

| Comando | Descripcion | Ejemplo |
|---------|-------------|---------|
| `/menu` | Muestra menu principal | /menu |
| `/productos` | Buscar productos | /productos cemento |
| `/stock [codigo]` | Consultar stock | /stock CEM001 |
| `/precio [codigo]` | Consultar precio | /precio CEM001 |
| `/pedido` | Iniciar nuevo pedido | /pedido |
| `/mispedidos` | Ver mis pedidos | /mispedidos |
| `/estado [numero]` | Estado de pedido | /estado PED-2025-00001 |
| `/ayuda` | Mostrar ayuda | /ayuda |
| `/humano` | Solicitar atencion humana | /humano |

### Respuestas de Comandos

**/menu**
```
Hola! Soy el asistente de [Nombre Negocio].

Puedo ayudarte con:
1. Consultar productos y precios
2. Verificar disponibilidad
3. Hacer pedidos
4. Revisar estado de pedidos

Escribe lo que necesitas o usa estos comandos:
/productos - Buscar productos
/pedido - Hacer un pedido
/mispedidos - Ver tus pedidos
/ayuda - Mas opciones
```

**/productos [busqueda]**
```
Encontre 3 productos:

1. Cemento Argos x 50kg
   Codigo: CEM001
   Precio: $32,000
   Stock: 45 unidades

2. Cemento Holcim x 50kg
   Codigo: CEM002
   Precio: $31,500
   Stock: 28 unidades

3. Cemento Blanco x 25kg
   Codigo: CEM003
   Precio: $45,000
   Stock: 12 unidades

Para agregar a tu pedido, escribe:
"Quiero 5 bultos del CEM001"
```

**/stock [codigo]**
```
Cemento Argos x 50kg (CEM001)
Stock disponible: 45 unidades
Stock minimo: 20 unidades
Estado: Disponible
```

**/mispedidos**
```
Tus ultimos pedidos:

1. PED-2025-00042 - 15 Ene
   Estado: Entregado
   Total: $320,000

2. PED-2025-00038 - 10 Ene
   Estado: En camino
   Total: $185,000

3. PED-2025-00031 - 5 Ene
   Estado: Entregado
   Total: $450,000

Para ver detalles: /estado PED-2025-XXXXX
```

**/humano**
```
Entendido, voy a notificar a un asesor.

Te contactaran pronto al numero que nos escribes.
Horario de atencion: Lun-Sab 8am-6pm

Mientras tanto, puedo seguir ayudandote con consultas.
```

### Command Handler

```typescript
class CommandHandler {
    private commands: Map<string, CommandFunction> = new Map([
        ['/menu', this.menuCommand],
        ['/productos', this.productosCommand],
        ['/stock', this.stockCommand],
        ['/precio', this.precioCommand],
        ['/pedido', this.pedidoCommand],
        ['/mispedidos', this.misPedidosCommand],
        ['/estado', this.estadoCommand],
        ['/ayuda', this.ayudaCommand],
        ['/humano', this.humanoCommand],
    ]);

    async handle(tenantId: number, remoteJid: string, mensaje: string) {
        const [comando, ...args] = mensaje.split(' ');
        const handler = this.commands.get(comando.toLowerCase());

        if (!handler) {
            return await this.enviarMensaje(tenantId, remoteJid,
                'Comando no reconocido. Escribe /ayuda para ver opciones.');
        }

        return await handler.call(this, tenantId, remoteJid, args.join(' '));
    }

    private async productosCommand(tenantId: number, remoteJid: string, busqueda: string) {
        if (!busqueda) {
            return await this.enviarMensaje(tenantId, remoteJid,
                'Escribe que producto buscas.\nEjemplo: /productos cemento');
        }

        const productos = await api.get(`/productos/buscar?q=${busqueda}&tenantId=${tenantId}`);

        if (productos.length === 0) {
            return await this.enviarMensaje(tenantId, remoteJid,
                `No encontre productos con "${busqueda}".\nIntenta con otro termino.`);
        }

        const respuesta = this.formatearProductos(productos);
        return await this.enviarMensaje(tenantId, remoteJid, respuesta);
    }
}
```

---

## Flujo de Pedido via WhatsApp

### Conversacion Completa

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     FLUJO CREAR PEDIDO VIA WHATSAPP                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  CLIENTE                           BOT                                       │
│  ───────                           ───                                       │
│                                                                              │
│  "Hola, quiero hacer un pedido"                                             │
│                                    "Hola Juan! Con gusto te ayudo.          │
│                                     ¿Que productos necesitas?"               │
│                                                                              │
│  "Necesito 10 bultos de cemento                                             │
│   y 5 varillas de 1/2"                                                      │
│                                    "Perfecto, encontre estos productos:     │
│                                                                              │
│                                     1. Cemento Argos x 50kg                 │
│                                        10 x $32,000 = $320,000              │
│                                                                              │
│                                     2. Varilla 1/2" x 6m                    │
│                                        5 x $18,500 = $92,500                │
│                                                                              │
│                                     Subtotal: $412,500                      │
│                                     IVA (19%): $78,375                      │
│                                     Total: $490,875                         │
│                                                                              │
│                                     ¿Confirmas el pedido?                   │
│                                     Responde SI o NO"                       │
│                                                                              │
│  "Si"                                                                       │
│                                    "Pedido creado!                          │
│                                                                              │
│                                     Numero: PED-2025-00043                  │
│                                     Total: $490,875                         │
│                                     Estado: Pendiente de pago               │
│                                                                              │
│                                     Metodos de pago:                        │
│                                     - Efectivo contra entrega              │
│                                     - Transferencia a Bancolombia          │
│                                       Cuenta: 123-456789-00                │
│                                                                              │
│                                     Te avisaremos cuando este listo         │
│                                     para entrega. Gracias!"                 │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Estado de Conversacion (Redis)

```typescript
interface ConversationState {
    tenantId: number;
    clienteId: number;
    fase: 'idle' | 'creando_pedido' | 'confirmando' | 'esperando_pago';
    pedidoTemporal?: {
        items: Array<{
            productoId: number;
            nombre: string;
            cantidad: number;
            precio: number;
        }>;
        subtotal: number;
        iva: number;
        total: number;
    };
    ultimaInteraccion: Date;
}

// Key: wa:conversation:{tenantId}:{remoteJid}
// TTL: 30 minutos de inactividad
```

### Proceso de Pedido

```typescript
class PedidoWhatsAppHandler {
    async procesarMensajePedido(
        tenantId: number,
        remoteJid: string,
        mensaje: string,
        state: ConversationState
    ) {
        switch (state.fase) {
            case 'idle':
                // Usuario quiere hacer pedido
                return await this.iniciarPedido(tenantId, remoteJid);

            case 'creando_pedido':
                // Procesar productos que menciona
                return await this.agregarProductos(tenantId, remoteJid, mensaje, state);

            case 'confirmando':
                // Esperando SI/NO
                return await this.confirmarPedido(tenantId, remoteJid, mensaje, state);

            case 'esperando_pago':
                // Verificar si envio comprobante
                return await this.verificarPago(tenantId, remoteJid, mensaje, state);
        }
    }

    private async agregarProductos(
        tenantId: number,
        remoteJid: string,
        mensaje: string,
        state: ConversationState
    ) {
        // 1. Usar MCP para interpretar el mensaje
        const interpretation = await this.mcp.processMessage({
            text: mensaje,
            tenant_id: tenantId,
            channel: 'whatsapp',
            context: 'extraccion_productos'
        });

        // 2. MCP retorna productos identificados
        // Ejemplo: [{ nombre: "cemento", cantidad: 10 }, { nombre: "varilla 1/2", cantidad: 5 }]
        const productosInterpretados = interpretation.productos;

        // 3. Buscar productos reales en BD
        const productosEncontrados = [];
        for (const p of productosInterpretados) {
            const producto = await api.get(
                `/productos/buscar-mejor?q=${p.nombre}&tenantId=${tenantId}`
            );
            if (producto) {
                productosEncontrados.push({
                    ...producto,
                    cantidad: p.cantidad
                });
            }
        }

        // 4. Verificar stock
        for (const p of productosEncontrados) {
            if (p.stockActual < p.cantidad) {
                await this.enviarMensaje(tenantId, remoteJid,
                    `Solo tenemos ${p.stockActual} unidades de ${p.nombre}. ` +
                    `¿Quieres ${p.stockActual} en vez de ${p.cantidad}?`
                );
                return;
            }
        }

        // 5. Calcular totales
        const subtotal = productosEncontrados.reduce(
            (sum, p) => sum + (p.precioVenta * p.cantidad), 0
        );
        const iva = subtotal * 0.19;
        const total = subtotal + iva;

        // 6. Guardar estado temporal
        state.fase = 'confirmando';
        state.pedidoTemporal = {
            items: productosEncontrados,
            subtotal,
            iva,
            total
        };
        await this.saveState(tenantId, remoteJid, state);

        // 7. Enviar resumen para confirmacion
        const resumen = this.formatearResumenPedido(state.pedidoTemporal);
        await this.enviarMensaje(tenantId, remoteJid,
            resumen + '\n\n¿Confirmas el pedido?\nResponde SI o NO'
        );
    }

    private async confirmarPedido(
        tenantId: number,
        remoteJid: string,
        mensaje: string,
        state: ConversationState
    ) {
        const respuesta = mensaje.toLowerCase().trim();

        if (respuesta === 'si' || respuesta === 'sí' || respuesta === 'confirmo') {
            // Crear pedido real en BD
            const pedido = await api.post('/pedidos', {
                tenantId,
                clienteId: state.clienteId,
                canal: 'whatsapp',
                items: state.pedidoTemporal.items.map(i => ({
                    productoId: i.productoId,
                    cantidad: i.cantidad,
                    precioUnitario: i.precioVenta
                }))
            });

            // Limpiar estado
            state.fase = 'idle';
            state.pedidoTemporal = null;
            await this.saveState(tenantId, remoteJid, state);

            // Enviar confirmacion
            await this.enviarMensaje(tenantId, remoteJid,
                `Pedido creado!\n\n` +
                `Numero: ${pedido.numero}\n` +
                `Total: ${this.formatearMoneda(pedido.total)}\n\n` +
                `Te avisaremos cuando este listo. Gracias!`
            );

        } else if (respuesta === 'no' || respuesta === 'cancelar') {
            state.fase = 'idle';
            state.pedidoTemporal = null;
            await this.saveState(tenantId, remoteJid, state);

            await this.enviarMensaje(tenantId, remoteJid,
                'Pedido cancelado. ¿En que mas puedo ayudarte?'
            );

        } else {
            await this.enviarMensaje(tenantId, remoteJid,
                'Por favor responde SI para confirmar o NO para cancelar.'
            );
        }
    }
}
```

---

## Multimedia

### Enviar Imagen de Producto

```typescript
async function enviarImagenProducto(
    tenantId: number,
    remoteJid: string,
    producto: Producto
) {
    const socket = sessions.get(tenantId);

    if (producto.imagen) {
        // Enviar imagen con caption
        await socket.sendMessage(remoteJid, {
            image: { url: producto.imagen },
            caption: `*${producto.nombre}*\n` +
                     `Codigo: ${producto.codigo}\n` +
                     `Precio: ${formatearMoneda(producto.precioVenta)}\n` +
                     `Stock: ${producto.stockActual} ${producto.unidadMedida}`
        });
    } else {
        // Solo texto si no hay imagen
        await socket.sendMessage(remoteJid, {
            text: `*${producto.nombre}*\n` +
                  `Codigo: ${producto.codigo}\n` +
                  `Precio: ${formatearMoneda(producto.precioVenta)}\n` +
                  `Stock: ${producto.stockActual} ${producto.unidadMedida}`
        });
    }
}
```

### Recibir Comprobante de Pago

```typescript
async function handleMediaMessage(
    tenantId: number,
    remoteJid: string,
    message: WAMessage
) {
    const state = await getConversationState(tenantId, remoteJid);

    // Si esta esperando comprobante de pago
    if (state.fase === 'esperando_pago') {
        if (message.message?.imageMessage) {
            // Descargar imagen
            const buffer = await downloadMediaMessage(message, 'buffer');

            // Guardar comprobante
            const url = await storage.upload(
                `comprobantes/${tenantId}/${state.pedidoId}.jpg`,
                buffer
            );

            // Actualizar pedido
            await api.patch(`/pedidos/${state.pedidoId}`, {
                comprobanteUrl: url,
                estadoPago: 'pendiente_verificacion'
            });

            // Notificar al admin del tenant
            await notificarAdmin(tenantId,
                `Nuevo comprobante de pago para pedido ${state.pedidoNumero}`
            );

            await enviarMensaje(tenantId, remoteJid,
                'Recibimos tu comprobante. Lo verificaremos y te confirmaremos pronto.'
            );

            state.fase = 'idle';
            await saveState(tenantId, remoteJid, state);
        }
    }
}
```

### Enviar Catalogo (Lista de Productos)

```typescript
async function enviarCatalogo(
    tenantId: number,
    remoteJid: string,
    categoria?: string
) {
    const socket = sessions.get(tenantId);

    // Obtener productos
    const productos = await api.get(
        `/productos?tenantId=${tenantId}&categoria=${categoria}&limite=10`
    );

    // WhatsApp permite listas interactivas
    await socket.sendMessage(remoteJid, {
        text: `Catalogo${categoria ? ` - ${categoria}` : ''}`,
        footer: 'Selecciona un producto para ver detalles',
        buttons: productos.slice(0, 3).map(p => ({
            buttonId: `producto_${p.id}`,
            buttonText: { displayText: `${p.nombre} - ${formatearMoneda(p.precioVenta)}` },
            type: 1
        }))
    });

    // O como lista de seleccion (mejor UX)
    await socket.sendMessage(remoteJid, {
        listMessage: {
            title: 'Nuestros Productos',
            description: 'Selecciona para ver detalles y agregar al pedido',
            buttonText: 'Ver productos',
            sections: [{
                title: categoria || 'Todos',
                rows: productos.map(p => ({
                    rowId: `producto_${p.id}`,
                    title: p.nombre,
                    description: `${formatearMoneda(p.precioVenta)} - Stock: ${p.stockActual}`
                }))
            }]
        }
    });
}
```

---

## Templates de Mensajes

### Mensaje de Bienvenida (Primera vez)

```typescript
const TEMPLATE_BIENVENIDA = (nombreNegocio: string, nombreCliente: string) => `
Hola ${nombreCliente}! Bienvenido a *${nombreNegocio}*.

Soy tu asistente virtual y puedo ayudarte con:
- Consultar productos y precios
- Verificar disponibilidad
- Hacer pedidos
- Revisar estado de tus pedidos

Escribe lo que necesitas o usa /menu para ver opciones.
`;
```

### Confirmacion de Pedido

```typescript
const TEMPLATE_PEDIDO_CONFIRMADO = (pedido: Pedido) => `
*Pedido Confirmado*

Numero: ${pedido.numero}
Fecha: ${formatearFecha(pedido.creadoEn)}

${pedido.items.map(i =>
    `- ${i.cantidad}x ${i.nombre}: ${formatearMoneda(i.subtotal)}`
).join('\n')}

Subtotal: ${formatearMoneda(pedido.subtotal)}
IVA: ${formatearMoneda(pedido.iva)}
*Total: ${formatearMoneda(pedido.total)}*

Estado: ${pedido.estado}

Te notificaremos cuando este listo para entrega.
`;
```

### Notificacion de Estado

```typescript
const TEMPLATE_CAMBIO_ESTADO = (pedido: Pedido) => {
    const estados = {
        'confirmado': 'Tu pedido fue confirmado y esta siendo preparado.',
        'despachado': 'Tu pedido va en camino! Llegara pronto.',
        'entregado': 'Tu pedido fue entregado. Gracias por tu compra!',
        'cancelado': 'Tu pedido fue cancelado. Si tienes dudas, contactanos.'
    };

    return `
*Actualizacion de Pedido*

Numero: ${pedido.numero}
${estados[pedido.estado]}

${pedido.estado === 'despachado' && pedido.fechaEntregaEstimada
    ? `Llegada estimada: ${formatearFecha(pedido.fechaEntregaEstimada)}`
    : ''
}
`;
};
```

### Alerta de Stock Bajo

```typescript
const TEMPLATE_STOCK_BAJO = (producto: Producto) => `
*Alerta de Stock*

El producto ${producto.nombre} tiene stock bajo.
Stock actual: ${producto.stockActual} ${producto.unidadMedida}
Stock minimo: ${producto.stockMinimo}

Revisa el inventario en la app.
`;
```

### Recordatorio de Pago Pendiente

```typescript
const TEMPLATE_PAGO_PENDIENTE = (pedido: Pedido) => `
Hola! Te recordamos que tu pedido ${pedido.numero} esta pendiente de pago.

Total: ${formatearMoneda(pedido.total)}

Puedes pagar por:
- Transferencia a Bancolombia: 123-456789-00
- Efectivo contra entrega

Envia tu comprobante por este chat o responde si necesitas ayuda.
`;
```

---

## Reconexion Automatica

### Manejo de Desconexiones

```typescript
class ReconnectionManager {
    private reconnectAttempts: Map<number, number> = new Map();
    private maxAttempts = 5;
    private baseDelay = 5000; // 5 segundos

    async handleDisconnect(tenantId: number, statusCode: number) {
        const attempts = this.reconnectAttempts.get(tenantId) || 0;

        // 401 = Auth revocada, necesita nuevo QR
        if (statusCode === 401) {
            await this.notificarQRRequerido(tenantId);
            return;
        }

        // 408 = Timeout, 515 = Restart required
        if ([408, 515].includes(statusCode)) {
            if (attempts < this.maxAttempts) {
                const delay = this.baseDelay * Math.pow(2, attempts); // Exponential backoff
                console.log(`Reconectando tenant ${tenantId} en ${delay}ms (intento ${attempts + 1})`);

                setTimeout(async () => {
                    try {
                        await this.reconectar(tenantId);
                        this.reconnectAttempts.delete(tenantId);
                    } catch (error) {
                        this.reconnectAttempts.set(tenantId, attempts + 1);
                        await this.handleDisconnect(tenantId, 408);
                    }
                }, delay);
            } else {
                // Maximo de intentos alcanzado
                await this.notificarFalloConexion(tenantId);
                this.reconnectAttempts.delete(tenantId);
            }
        }
    }

    private async reconectar(tenantId: number) {
        // Obtener sesion guardada
        const sesion = await db.query(
            'SELECT * FROM WhatsAppSesiones WHERE TenantId = @tenantId',
            { tenantId }
        );

        if (!sesion || !sesion.sessionData) {
            throw new Error('No hay sesion guardada');
        }

        // Recrear socket con datos guardados
        const proxy = await db.query(
            'SELECT * FROM ProxyPool WHERE Id = @proxyId',
            { proxyId: sesion.proxyId }
        );

        const socket = makeWASocket({
            auth: JSON.parse(sesion.sessionData),
            agent: new SocksProxyAgent(proxy.url),
            browser: ['MVP', 'Chrome', '120.0'],
        });

        sessions.set(tenantId, socket);

        // Actualizar estado
        await db.query(`
            UPDATE WhatsAppSesiones
            SET Estado = 'conectado', UltimaConexion = GETDATE(), ErrorMensaje = NULL
            WHERE TenantId = @tenantId
        `, { tenantId });
    }

    private async notificarQRRequerido(tenantId: number) {
        // Actualizar BD
        await db.query(`
            UPDATE WhatsAppSesiones
            SET Estado = 'desconectado', ErrorMensaje = 'Sesion expirada, requiere nuevo QR'
            WHERE TenantId = @tenantId
        `, { tenantId });

        // Notificar al admin del tenant
        const admin = await db.query(`
            SELECT Email FROM Usuarios WHERE TenantId = @tenantId AND Rol = 'admin'
        `, { tenantId });

        await enviarEmail(admin.email, {
            subject: 'WhatsApp requiere reconexion',
            body: 'Tu WhatsApp se desconecto. Ingresa a Configuracion > WhatsApp para reconectar.'
        });

        // Crear notificacion en app
        await db.query(`
            INSERT INTO Notificaciones (TenantId, Tipo, Titulo, Mensaje, Url)
            VALUES (@tenantId, 'whatsapp_desconectado', 'WhatsApp desconectado',
                    'Tu WhatsApp necesita reconectarse', '/configuracion/whatsapp')
        `, { tenantId });
    }
}
```

### Health Check Periodico

```typescript
class WhatsAppHealthCheck {
    private interval = 60000; // 1 minuto

    start() {
        setInterval(async () => {
            const sesiones = await db.query(`
                SELECT TenantId FROM WhatsAppSesiones WHERE Estado = 'conectado'
            `);

            for (const sesion of sesiones) {
                await this.checkSession(sesion.tenantId);
            }
        }, this.interval);
    }

    private async checkSession(tenantId: number) {
        const socket = sessions.get(tenantId);

        if (!socket) {
            // Socket no existe en memoria, reconectar
            await reconnectionManager.reconectar(tenantId);
            return;
        }

        // Verificar estado del socket
        if (socket.user) {
            // Conexion OK, actualizar timestamp
            await db.query(`
                UPDATE WhatsAppSesiones
                SET UltimaConexion = GETDATE()
                WHERE TenantId = @tenantId
            `, { tenantId });
        } else {
            // Socket existe pero no conectado
            await reconnectionManager.handleDisconnect(tenantId, 408);
        }
    }
}
```

---

## Mensajes de Error al Usuario

| Situacion | Mensaje |
|-----------|---------|
| Producto no encontrado | "No encontre ese producto. Intenta con otro nombre o usa /productos para buscar." |
| Stock insuficiente | "Solo tenemos X unidades de [producto]. ¿Quieres esa cantidad?" |
| Error al crear pedido | "Hubo un problema creando tu pedido. Intentalo de nuevo o escribe /humano para ayuda." |
| IA no entiende | "No logre entender tu mensaje. Puedes ser mas especifico o usar /menu para ver opciones." |
| Servicio no disponible | "El servicio esta temporalmente no disponible. Intentalo en unos minutos." |
| Rate limit | "Estas enviando muchos mensajes. Espera un momento antes de continuar." |
| Fuera de horario | "Nuestro horario es Lun-Sab 8am-6pm. Dejanos tu mensaje y te respondemos manana." |

### Codigo de Errores

```typescript
const ERROR_MESSAGES = {
    PRODUCT_NOT_FOUND: {
        es: 'No encontre ese producto. Usa /productos para buscar.',
        code: 'WA001'
    },
    INSUFFICIENT_STOCK: {
        es: (available: number, product: string) =>
            `Solo tenemos ${available} unidades de ${product}. ¿Quieres esa cantidad?`,
        code: 'WA002'
    },
    ORDER_FAILED: {
        es: 'Hubo un problema con tu pedido. Intenta de nuevo o escribe /humano.',
        code: 'WA003'
    },
    AI_CONFUSED: {
        es: 'No entendi tu mensaje. Intenta de otra forma o usa /menu.',
        code: 'WA004'
    },
    SERVICE_UNAVAILABLE: {
        es: 'Servicio no disponible. Intentalo en unos minutos.',
        code: 'WA005'
    },
    RATE_LIMITED: {
        es: 'Demasiados mensajes. Espera un momento.',
        code: 'WA006'
    },
    OUTSIDE_HOURS: {
        es: (hours: string) =>
            `Horario de atencion: ${hours}. Te respondemos pronto.`,
        code: 'WA007'
    }
};
```

---

## Rate Limiting WhatsApp

### Configuracion

| Limite | Valor | Descripcion |
|--------|-------|-------------|
| Mensajes por hora | 30 | Por tenant |
| Mensajes por minuto | 10 | Rafaga maxima |
| Reconexiones por hora | 5 | Evitar ban |

### Implementacion

```typescript
class WhatsAppRateLimiter {
    private redis: Redis;

    async canSend(tenantId: number): Promise<boolean> {
        const hourKey = `wa:ratelimit:hour:${tenantId}`;
        const minuteKey = `wa:ratelimit:minute:${tenantId}`;

        const [hourCount, minuteCount] = await Promise.all([
            this.redis.get(hourKey),
            this.redis.get(minuteKey)
        ]);

        if (parseInt(hourCount || '0') >= 30) return false;
        if (parseInt(minuteCount || '0') >= 10) return false;

        return true;
    }

    async recordSend(tenantId: number): Promise<void> {
        const hourKey = `wa:ratelimit:hour:${tenantId}`;
        const minuteKey = `wa:ratelimit:minute:${tenantId}`;

        const multi = this.redis.multi();

        multi.incr(hourKey);
        multi.expire(hourKey, 3600); // 1 hora

        multi.incr(minuteKey);
        multi.expire(minuteKey, 60); // 1 minuto

        await multi.exec();
    }

    async getRemainingQuota(tenantId: number): Promise<{ hour: number; minute: number }> {
        const hourKey = `wa:ratelimit:hour:${tenantId}`;
        const minuteKey = `wa:ratelimit:minute:${tenantId}`;

        const [hourCount, minuteCount] = await Promise.all([
            this.redis.get(hourKey),
            this.redis.get(minuteKey)
        ]);

        return {
            hour: 30 - parseInt(hourCount || '0'),
            minute: 10 - parseInt(minuteCount || '0')
        };
    }
}
```

---

## Endpoints Completos

| Metodo | Endpoint | Descripcion |
|--------|----------|-------------|
| POST | /wa/session/create | Iniciar vinculacion (genera QR) |
| GET | /wa/session/qr | Obtener QR actual |
| GET | /wa/session/status | Estado de conexion |
| DELETE | /wa/session | Desvincular WhatsApp |
| POST | /wa/send | Enviar mensaje |
| POST | /wa/send-image | Enviar imagen |
| GET | /wa/conversations | Listar conversaciones |
| GET | /wa/conversations/:id/messages | Mensajes de conversacion |
| POST | /wa/conversations/:id/read | Marcar como leida |
| GET | /wa/stats | Estadisticas de uso |
| GET | /wa/health | Health check |
