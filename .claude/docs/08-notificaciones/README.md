# Sistema de Notificaciones

## Canales

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CANALES DE NOTIFICACIÓN                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐  │
│   │   EMAIL     │    │  WHATSAPP   │    │    PUSH     │    │   IN-APP    │  │
│   │             │    │             │    │             │    │             │  │
│   │ Transacc.   │    │ Pedidos     │    │ Alertas     │    │ Todas       │  │
│   │ Marketing   │    │ Stock       │    │ urgentes    │    │             │  │
│   └─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

| Canal | Tecnología | Uso |
|-------|------------|-----|
| **Email** | SendGrid / AWS SES | Transaccionales, alertas |
| **WhatsApp** | Baileys (propio) | Pedidos, consultas clientes |
| **Push** | Web Push API (nativo) | Alertas urgentes (PWA) |
| **In-App** | SignalR WebSocket | Notificaciones en tiempo real |

**Nota:** Web Push NO funciona en iOS Safari. Usuarios iPhone reciben notificaciones via Email e In-App.

---

## Tipos de Notificaciones

### Emails Transaccionales

| Evento | Destinatario | Template |
|--------|--------------|----------|
| Registro exitoso | Usuario nuevo | `registro-bienvenida` |
| Verificar email | Usuario nuevo | `verificar-email` |
| Recuperar contraseña | Usuario | `recuperar-password` |
| Password cambiado | Usuario | `password-cambiado` |
| Invitación a negocio | Nuevo usuario | `invitacion-negocio` |
| Pedido creado | Cliente (si tiene email) | `pedido-confirmacion` |
| Pedido listo | Cliente | `pedido-listo` |
| Pago exitoso | Admin tenant | `pago-exitoso` |
| Pago fallido | Admin tenant | `pago-fallido` |
| Suscripción por vencer | Admin tenant | `suscripcion-vencer` |
| Stock bajo | Admin/Inventario | `alerta-stock` |

### Notificaciones Push (PWA)

| Evento | Destinatario | Prioridad |
|--------|--------------|-----------|
| Pedido nuevo (WhatsApp) | Vendedores | Alta |
| Stock crítico | Admin/Inventario | Alta |
| Pago recibido | Admin | Normal |

### In-App (WebSocket)

| Evento | Destinatario |
|--------|--------------|
| Pedido nuevo | Vendedores online |
| Mensaje WhatsApp | Usuario asignado |
| Alerta stock | Usuarios con permiso |
| Actualización sistema | Todos |

---

## Arquitectura

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              NOTIFICATION SERVICE                            │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   Evento                    Queue                       Dispatcher           │
│   ┌─────────┐              ┌─────────┐                 ┌─────────┐          │
│   │ Pedido  │──────────────│  Redis  │─────────────────│ Email   │          │
│   │ Creado  │              │  Queue  │                 │ Worker  │          │
│   └─────────┘              └─────────┘                 └─────────┘          │
│                                 │                           │                │
│   ┌─────────┐                   │                      ┌─────────┐          │
│   │ Stock   │───────────────────┤                      │ Push    │          │
│   │ Bajo    │                   │                      │ Worker  │          │
│   └─────────┘                   │                      └─────────┘          │
│                                 │                           │                │
│   ┌─────────┐                   │                      ┌─────────┐          │
│   │ Pago    │───────────────────┘                      │ InApp   │          │
│   │ Status  │                                          │ Worker  │          │
│   └─────────┘                                          └─────────┘          │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Modelo de Datos

```sql
-- Notificaciones enviadas (log)
CREATE TABLE Notificaciones (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    UsuarioId INT REFERENCES Usuarios(Id),      -- NULL si es para cliente externo
    Tipo VARCHAR(50) NOT NULL,                   -- email, push, inapp, whatsapp
    Template VARCHAR(100),                       -- registro-bienvenida, etc.
    Destinatario VARCHAR(300) NOT NULL,          -- email o telefono
    Asunto VARCHAR(500),
    Contenido NVARCHAR(MAX),
    Estado VARCHAR(20) DEFAULT 'pendiente',      -- pendiente, enviado, fallido
    ErrorMensaje VARCHAR(500),
    ProviderMessageId VARCHAR(200),              -- ID de SendGrid/FCM/etc
    Metadata NVARCHAR(MAX),                      -- JSON con datos extra
    CreadoEn DATETIME DEFAULT GETDATE(),
    EnviadoEn DATETIME,

    INDEX IX_Notificaciones_Tenant (TenantId, CreadoEn DESC),
    INDEX IX_Notificaciones_Usuario (UsuarioId, CreadoEn DESC)
);

-- Preferencias de notificación por usuario
CREATE TABLE NotificacionPreferencias (
    Id INT PRIMARY KEY IDENTITY,
    UsuarioId INT NOT NULL REFERENCES Usuarios(Id),
    Canal VARCHAR(20) NOT NULL,                  -- email, push, inapp
    Categoria VARCHAR(50) NOT NULL,              -- pedidos, stock, pagos, sistema
    Habilitado BIT DEFAULT 1,

    UNIQUE(UsuarioId, Canal, Categoria)
);

-- Tokens de push notification (PWA)
CREATE TABLE PushTokens (
    Id INT PRIMARY KEY IDENTITY,
    UsuarioId INT NOT NULL REFERENCES Usuarios(Id),
    Token VARCHAR(500) NOT NULL,
    Dispositivo VARCHAR(100),                    -- Chrome, Firefox, Safari
    UltimoUso DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE(),

    INDEX IX_PushTokens_Usuario (UsuarioId)
);
```

---

## Servicio de Notificaciones

```csharp
// MVP.Core/Services/NotificacionService.cs
public interface INotificacionService
{
    Task EnviarEmailAsync(EmailNotificacion notificacion);
    Task EnviarPushAsync(PushNotificacion notificacion);
    Task EnviarInAppAsync(InAppNotificacion notificacion);
    Task<List<NotificacionDto>> GetHistorialAsync(int usuarioId, int limite = 50);
}

public class NotificacionService : INotificacionService
{
    private readonly IEmailSender _emailSender;
    private readonly IPushSender _pushSender;
    private readonly IHubContext<NotificacionHub> _hubContext;
    private readonly MVPContext _db;
    private readonly IBackgroundJobClient _jobs;

    // Enviar email (encolado)
    public async Task EnviarEmailAsync(EmailNotificacion notificacion)
    {
        // Verificar preferencias
        if (!await UsuarioQuiereNotificacion(notificacion.UsuarioId, "email", notificacion.Categoria))
            return;

        // Guardar en BD
        var entity = new Notificacion
        {
            TenantId = notificacion.TenantId,
            UsuarioId = notificacion.UsuarioId,
            Tipo = "email",
            Template = notificacion.Template,
            Destinatario = notificacion.Email,
            Asunto = notificacion.Asunto,
            Estado = "pendiente"
        };
        _db.Notificaciones.Add(entity);
        await _db.SaveChangesAsync();

        // Encolar para envío asíncrono
        _jobs.Enqueue<EmailWorker>(w => w.EnviarAsync(entity.Id));
    }

    // Enviar push
    public async Task EnviarPushAsync(PushNotificacion notificacion)
    {
        if (!await UsuarioQuiereNotificacion(notificacion.UsuarioId, "push", notificacion.Categoria))
            return;

        var tokens = await _db.PushTokens
            .Where(t => t.UsuarioId == notificacion.UsuarioId)
            .Select(t => t.Token)
            .ToListAsync();

        if (!tokens.Any()) return;

        await _pushSender.EnviarAsync(tokens, new
        {
            title = notificacion.Titulo,
            body = notificacion.Mensaje,
            data = notificacion.Data
        });
    }

    // Enviar in-app (tiempo real)
    public async Task EnviarInAppAsync(InAppNotificacion notificacion)
    {
        // Guardar
        var entity = new Notificacion
        {
            TenantId = notificacion.TenantId,
            UsuarioId = notificacion.UsuarioId,
            Tipo = "inapp",
            Contenido = JsonSerializer.Serialize(notificacion),
            Estado = "enviado"
        };
        _db.Notificaciones.Add(entity);
        await _db.SaveChangesAsync();

        // Enviar via WebSocket
        await _hubContext.Clients
            .User(notificacion.UsuarioId.ToString())
            .SendAsync("Notificacion", new
            {
                id = entity.Id,
                tipo = notificacion.Tipo,
                titulo = notificacion.Titulo,
                mensaje = notificacion.Mensaje,
                url = notificacion.Url,
                fecha = entity.CreadoEn
            });
    }
}
```

---

## Email Templates

### Estructura de Templates

```
src/api/MVP.Core/
└── Templates/
    └── Email/
        ├── _Layout.html           # Layout base
        ├── registro-bienvenida.html
        ├── verificar-email.html
        ├── recuperar-password.html
        ├── invitacion-negocio.html
        ├── pedido-confirmacion.html
        ├── pago-exitoso.html
        ├── pago-fallido.html
        └── alerta-stock.html
```

### Layout Base

```html
<!-- Templates/Email/_Layout.html -->
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f5f5f5;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .card {
            background: white;
            border-radius: 8px;
            padding: 32px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            margin-bottom: 24px;
        }
        .logo {
            height: 40px;
        }
        .btn {
            display: inline-block;
            padding: 12px 24px;
            background-color: #3b82f6;
            color: white;
            text-decoration: none;
            border-radius: 6px;
            font-weight: 500;
        }
        .btn:hover {
            background-color: #2563eb;
        }
        .footer {
            text-align: center;
            margin-top: 24px;
            color: #666;
            font-size: 14px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                <img src="{{LogoUrl}}" alt="MVP" class="logo">
            </div>

            {{Content}}

        </div>
        <div class="footer">
            <p>{{NombreNegocio}}</p>
            <p>Este email fue enviado porque tienes una cuenta en MVP.</p>
            <p><a href="{{UnsubscribeUrl}}">Configurar notificaciones</a></p>
        </div>
    </div>
</body>
</html>
```

### Template: Verificar Email

```html
<!-- Templates/Email/verificar-email.html -->
<h2>Verifica tu email</h2>

<p>Hola {{Nombre}},</p>

<p>Gracias por registrarte en MVP. Para completar tu registro, verifica tu dirección de email haciendo clic en el botón:</p>

<p style="text-align: center; margin: 32px 0;">
    <a href="{{VerificacionUrl}}" class="btn">Verificar Email</a>
</p>

<p>Si no creaste esta cuenta, puedes ignorar este mensaje.</p>

<p style="color: #666; font-size: 14px;">
    Este enlace expira en 24 horas.
</p>

<p style="color: #666; font-size: 12px; margin-top: 24px;">
    Si el botón no funciona, copia y pega este enlace en tu navegador:<br>
    <a href="{{VerificacionUrl}}">{{VerificacionUrl}}</a>
</p>
```

### Template: Recuperar Contraseña

```html
<!-- Templates/Email/recuperar-password.html -->
<h2>Restablecer contraseña</h2>

<p>Hola {{Nombre}},</p>

<p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en {{NombreNegocio}}.</p>

<p style="text-align: center; margin: 32px 0;">
    <a href="{{ResetUrl}}" class="btn">Restablecer Contraseña</a>
</p>

<p>Si no solicitaste este cambio, ignora este mensaje. Tu contraseña no será modificada.</p>

<p style="color: #666; font-size: 14px;">
    Este enlace expira en 1 hora.
</p>
```

### Template: Pedido Confirmación

```html
<!-- Templates/Email/pedido-confirmacion.html -->
<h2>Pedido Confirmado #{{NumeroPedido}}</h2>

<p>Hola {{NombreCliente}},</p>

<p>Tu pedido ha sido recibido y está siendo procesado.</p>

<div style="background: #f9fafb; padding: 16px; border-radius: 8px; margin: 24px 0;">
    <h3 style="margin-top: 0;">Resumen del Pedido</h3>

    <table style="width: 100%; border-collapse: collapse;">
        <thead>
            <tr style="border-bottom: 1px solid #e5e7eb;">
                <th style="text-align: left; padding: 8px 0;">Producto</th>
                <th style="text-align: right; padding: 8px 0;">Cant.</th>
                <th style="text-align: right; padding: 8px 0;">Precio</th>
            </tr>
        </thead>
        <tbody>
            {{#each Items}}
            <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 8px 0;">{{Nombre}}</td>
                <td style="text-align: right; padding: 8px 0;">{{Cantidad}}</td>
                <td style="text-align: right; padding: 8px 0;">${{Subtotal}}</td>
            </tr>
            {{/each}}
        </tbody>
        <tfoot>
            <tr>
                <td colspan="2" style="text-align: right; padding: 8px 0; font-weight: bold;">Total:</td>
                <td style="text-align: right; padding: 8px 0; font-weight: bold;">${{Total}}</td>
            </tr>
        </tfoot>
    </table>
</div>

<p><strong>Dirección de entrega:</strong><br>{{DireccionEntrega}}</p>

<p style="text-align: center; margin: 24px 0;">
    <a href="{{UrlPedido}}" class="btn">Ver Pedido</a>
</p>

<p>Gracias por tu compra.</p>
```

### Template: Alerta Stock

```html
<!-- Templates/Email/alerta-stock.html -->
<h2 style="color: #dc2626;">Alerta de Stock Bajo</h2>

<p>Los siguientes productos están por debajo del stock mínimo:</p>

<table style="width: 100%; border-collapse: collapse; margin: 24px 0;">
    <thead>
        <tr style="background: #f3f4f6;">
            <th style="text-align: left; padding: 12px;">Producto</th>
            <th style="text-align: center; padding: 12px;">Stock Actual</th>
            <th style="text-align: center; padding: 12px;">Stock Mínimo</th>
        </tr>
    </thead>
    <tbody>
        {{#each Productos}}
        <tr style="border-bottom: 1px solid #e5e7eb;">
            <td style="padding: 12px;">{{Nombre}}</td>
            <td style="text-align: center; padding: 12px; color: #dc2626; font-weight: bold;">{{StockActual}}</td>
            <td style="text-align: center; padding: 12px;">{{StockMinimo}}</td>
        </tr>
        {{/each}}
    </tbody>
</table>

<p style="text-align: center;">
    <a href="{{UrlInventario}}" class="btn">Ver Inventario</a>
</p>
```

---

## Email Worker

```csharp
// MVP.Core/Workers/EmailWorker.cs
public class EmailWorker
{
    private readonly IEmailSender _sender;
    private readonly MVPContext _db;
    private readonly ITemplateRenderer _templates;

    public async Task EnviarAsync(long notificacionId)
    {
        var notificacion = await _db.Notificaciones.FindAsync(notificacionId);
        if (notificacion == null || notificacion.Estado != "pendiente")
            return;

        try
        {
            // Renderizar template
            var contenido = await _templates.RenderAsync(
                notificacion.Template,
                JsonSerializer.Deserialize<Dictionary<string, object>>(notificacion.Metadata)
            );

            // Enviar via SendGrid
            var response = await _sender.SendEmailAsync(new SendGridMessage
            {
                To = notificacion.Destinatario,
                Subject = notificacion.Asunto,
                HtmlContent = contenido
            });

            // Actualizar estado
            notificacion.Estado = "enviado";
            notificacion.ProviderMessageId = response.MessageId;
            notificacion.EnviadoEn = DateTime.Now;
        }
        catch (Exception ex)
        {
            notificacion.Estado = "fallido";
            notificacion.ErrorMensaje = ex.Message;

            // Re-encolar si es error temporal
            if (EsErrorTemporal(ex))
            {
                _jobs.Schedule<EmailWorker>(
                    w => w.EnviarAsync(notificacionId),
                    TimeSpan.FromMinutes(5)
                );
            }
        }

        await _db.SaveChangesAsync();
    }
}
```

---

## Push Notifications (Web Push Nativo)

Web Push API permite enviar notificaciones al navegador incluso cuando la app está cerrada.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         FLUJO WEB PUSH                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   1. Usuario abre app → Pide permiso notificaciones                          │
│                              ↓                                               │
│   2. Usuario acepta → Navegador genera "subscription"                        │
│      (endpoint único + keys de encriptación)                                 │
│                              ↓                                               │
│   3. Frontend envía subscription → API la guarda en BD                       │
│                                                                              │
│   ══════════════════════════════════════════════════════════════════════════│
│                                                                              │
│   Cuando ocurre evento (nuevo pedido, alerta stock):                         │
│                              ↓                                               │
│   4. API usa librería web-push → POST al endpoint del navegador              │
│                              ↓                                               │
│   5. Service Worker recibe → Muestra notificación nativa                     │
│      (aunque pestaña esté cerrada)                                           │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Compatibilidad

| Navegador | Soporte |
|-----------|---------|
| Chrome (Desktop/Android) | Si |
| Firefox | Si |
| Edge | Si |
| Safari macOS 13+ | Si |
| Safari iOS | **NO** |

### Frontend - Registrar Push

```typescript
// src/web/src/services/push.ts
export async function registrarPush(): Promise<boolean> {
  // Verificar soporte
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    console.log('Web Push no soportado en este navegador');
    return false;
  }

  try {
    // Pedir permiso
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return false;
    }

    // Obtener Service Worker
    const registration = await navigator.serviceWorker.ready;

    // Suscribirse a push
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(import.meta.env.VITE_VAPID_PUBLIC_KEY)
    });

    // Enviar subscription al backend
    await api.post('/api/push/subscribe', {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: arrayBufferToBase64(subscription.getKey('p256dh')),
        auth: arrayBufferToBase64(subscription.getKey('auth'))
      },
      dispositivo: navigator.userAgent
    });

    return true;
  } catch (error) {
    console.error('Error registrando push:', error);
    return false;
  }
}

// Helpers
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map(char => char.charCodeAt(0)));
}

function arrayBufferToBase64(buffer: ArrayBuffer | null): string {
  if (!buffer) return '';
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}
```

### Service Worker

```javascript
// src/web/public/sw.js

// Recibir notificación push
self.addEventListener('push', (event) => {
  const data = event.data?.json() ?? {
    title: 'Nueva notificación',
    body: '',
    url: '/'
  };

  const options = {
    body: data.body,
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-72.png',
    vibrate: [100, 50, 100],
    tag: data.tag || 'default',        // Agrupa notificaciones similares
    renotify: true,                     // Vibra aunque sea mismo tag
    data: {
      url: data.url || '/'
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Click en notificación
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = event.notification.data.url;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        // Buscar ventana existente
        for (const client of windowClients) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.navigate(url);
            return client.focus();
          }
        }
        // Abrir nueva ventana
        return clients.openWindow(url);
      })
  );
});
```

### Backend - Enviar Push (.NET)

```csharp
// Instalar: dotnet add package WebPush

// MVP.Core/Services/WebPushService.cs
using WebPush;

public class WebPushService : IPushService
{
    private readonly WebPushClient _client;
    private readonly MVPContext _db;
    private readonly ILogger<WebPushService> _logger;

    public WebPushService(IConfiguration config, MVPContext db, ILogger<WebPushService> logger)
    {
        _db = db;
        _logger = logger;

        _client = new WebPushClient();
        _client.SetVapidDetails(
            subject: config["Push:Subject"],           // "mailto:admin@mvp.com"
            publicKey: config["Push:PublicKey"],       // VAPID public key
            privateKey: config["Push:PrivateKey"]      // VAPID private key
        );
    }

    public async Task EnviarAsync(int usuarioId, PushPayload payload)
    {
        var subscriptions = await _db.PushSubscriptions
            .Where(s => s.UsuarioId == usuarioId)
            .ToListAsync();

        foreach (var sub in subscriptions)
        {
            try
            {
                var subscription = new PushSubscription(
                    sub.Endpoint,
                    sub.P256dh,
                    sub.Auth
                );

                var json = JsonSerializer.Serialize(new
                {
                    title = payload.Titulo,
                    body = payload.Mensaje,
                    url = payload.Url,
                    tag = payload.Tag
                });

                await _client.SendNotificationAsync(subscription, json);
            }
            catch (WebPushException ex) when (ex.StatusCode == HttpStatusCode.Gone)
            {
                // Subscription expirada, eliminar
                _db.PushSubscriptions.Remove(sub);
                _logger.LogInformation("Subscription expirada eliminada: {Endpoint}", sub.Endpoint);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error enviando push a {Endpoint}", sub.Endpoint);
            }
        }

        await _db.SaveChangesAsync();
    }

    public async Task EnviarATenantAsync(int tenantId, string rol, PushPayload payload)
    {
        var usuarios = await _db.Usuarios
            .Where(u => u.TenantId == tenantId && u.Rol == rol && u.Estado == "activo")
            .Select(u => u.Id)
            .ToListAsync();

        foreach (var usuarioId in usuarios)
        {
            await EnviarAsync(usuarioId, payload);
        }
    }
}

// DTO
public record PushPayload(
    string Titulo,
    string Mensaje,
    string? Url = null,
    string? Tag = null
);
```

### Modelo de Datos

```sql
CREATE TABLE PushSubscriptions (
    Id INT PRIMARY KEY IDENTITY,
    UsuarioId INT NOT NULL REFERENCES Usuarios(Id),
    Endpoint VARCHAR(500) NOT NULL,
    P256dh VARCHAR(200) NOT NULL,
    Auth VARCHAR(100) NOT NULL,
    Dispositivo VARCHAR(200),
    CreadoEn DATETIME DEFAULT GETDATE(),

    UNIQUE(UsuarioId, Endpoint)
);
```

### Generar VAPID Keys

```bash
# Una sola vez, guardar en configuración
npx web-push generate-vapid-keys

# Output:
# Public Key: BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U
# Private Key: UUxI4O8-FbRouADVXc-hK3ltRAc8cfRBJaKCk7FxH8k
```

### Uso - Enviar notificación

```csharp
// Cuando llega pedido por WhatsApp
public async Task OnPedidoCreado(Pedido pedido)
{
    // Notificar a vendedores del tenant
    await _pushService.EnviarATenantAsync(
        pedido.TenantId,
        rol: "vendedor",
        new PushPayload(
            Titulo: $"Nuevo pedido #{pedido.Numero}",
            Mensaje: $"{pedido.Cliente.Nombre} - ${pedido.Total:N0}",
            Url: $"/pedidos/{pedido.Id}",
            Tag: "pedido-nuevo"
        )
    );
}

// Alerta de stock bajo
public async Task OnStockBajo(Producto producto)
{
    await _pushService.EnviarATenantAsync(
        producto.TenantId,
        rol: "inventario",
        new PushPayload(
            Titulo: "Stock bajo",
            Mensaje: $"{producto.Nombre}: {producto.StockActual} unidades",
            Url: "/inventario/alertas",
            Tag: "stock-bajo"
        )
    );
}
```

---

## WebSocket (In-App)

### SignalR Hub

```csharp
// MVP.API/Hubs/NotificacionHub.cs
[Authorize]
public class NotificacionHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var userId = Context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        var tenantId = Context.User.FindFirst("tenant_id")?.Value;

        // Agregar a grupos
        await Groups.AddToGroupAsync(Context.ConnectionId, $"user:{userId}");
        await Groups.AddToGroupAsync(Context.ConnectionId, $"tenant:{tenantId}");

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = Context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        var tenantId = Context.User.FindFirst("tenant_id")?.Value;

        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user:{userId}");
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"tenant:{tenantId}");

        await base.OnDisconnectedAsync(exception);
    }

    // Cliente marca notificación como leída
    public async Task MarcarLeida(long notificacionId)
    {
        // Actualizar en BD...
    }
}
```

### Frontend Connection

```typescript
// src/web/src/hooks/useNotificaciones.ts
import { HubConnectionBuilder, HubConnection } from '@microsoft/signalr';

export function useNotificaciones() {
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const connectionRef = useRef<HubConnection | null>(null);

  useEffect(() => {
    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/notificaciones', {
        accessTokenFactory: () => getAccessToken()
      })
      .withAutomaticReconnect()
      .build();

    connection.on('Notificacion', (notificacion: Notificacion) => {
      setNotificaciones(prev => [notificacion, ...prev]);
      setNoLeidas(prev => prev + 1);

      // Mostrar toast
      toast({
        title: notificacion.titulo,
        description: notificacion.mensaje,
        action: notificacion.url ? (
          <Link href={notificacion.url}>Ver</Link>
        ) : undefined
      });
    });

    connection.start();
    connectionRef.current = connection;

    return () => {
      connection.stop();
    };
  }, []);

  const marcarLeida = async (id: number) => {
    await connectionRef.current?.invoke('MarcarLeida', id);
    setNoLeidas(prev => Math.max(0, prev - 1));
  };

  return { notificaciones, noLeidas, marcarLeida };
}
```

### Componente de Notificaciones

```typescript
// src/web/src/components/NotificacionesDropdown.tsx
function NotificacionesDropdown() {
  const { notificaciones, noLeidas, marcarLeida } = useNotificaciones();

  return (
    <Dropdown>
      <DropdownTrigger>
        <Button variant="ghost" className="relative">
          <BellIcon />
          {noLeidas > 0 && (
            <Badge className="absolute -top-1 -right-1">
              {noLeidas}
            </Badge>
          )}
        </Button>
      </DropdownTrigger>

      <DropdownContent className="w-80 max-h-96 overflow-y-auto">
        <DropdownHeader>
          <span>Notificaciones</span>
          {noLeidas > 0 && (
            <Button variant="link" size="sm">
              Marcar todas como leídas
            </Button>
          )}
        </DropdownHeader>

        {notificaciones.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            No hay notificaciones
          </div>
        ) : (
          notificaciones.map(n => (
            <DropdownItem
              key={n.id}
              className={n.leida ? 'opacity-60' : ''}
              onClick={() => {
                marcarLeida(n.id);
                if (n.url) router.push(n.url);
              }}
            >
              <div className="flex gap-3">
                <NotificacionIcon tipo={n.tipo} />
                <div>
                  <p className="font-medium">{n.titulo}</p>
                  <p className="text-sm text-gray-500">{n.mensaje}</p>
                  <p className="text-xs text-gray-400">
                    {formatDistanceToNow(n.fecha)}
                  </p>
                </div>
              </div>
            </DropdownItem>
          ))
        )}

        <DropdownFooter>
          <Link href="/notificaciones">Ver todas</Link>
        </DropdownFooter>
      </DropdownContent>
    </Dropdown>
  );
}
```

---

## Preferencias de Usuario

```typescript
// src/web/src/features/settings/NotificacionesSettings.tsx
function NotificacionesSettings() {
  const { data: preferencias, mutate } = usePreferencias();

  const categorias = [
    { codigo: 'pedidos', nombre: 'Pedidos', descripcion: 'Nuevos pedidos y actualizaciones' },
    { codigo: 'stock', nombre: 'Inventario', descripcion: 'Alertas de stock bajo' },
    { codigo: 'pagos', nombre: 'Pagos', descripcion: 'Confirmaciones y problemas de pago' },
    { codigo: 'sistema', nombre: 'Sistema', descripcion: 'Actualizaciones y mantenimiento' }
  ];

  const canales = ['email', 'push', 'inapp'];

  return (
    <div className="space-y-6">
      <h2>Preferencias de Notificaciones</h2>

      <table className="w-full">
        <thead>
          <tr>
            <th>Categoría</th>
            <th>Email</th>
            <th>Push</th>
            <th>In-App</th>
          </tr>
        </thead>
        <tbody>
          {categorias.map(cat => (
            <tr key={cat.codigo}>
              <td>
                <div>{cat.nombre}</div>
                <div className="text-sm text-gray-500">{cat.descripcion}</div>
              </td>
              {canales.map(canal => (
                <td key={canal}>
                  <Switch
                    checked={preferencias?.[cat.codigo]?.[canal] ?? true}
                    onChange={(checked) => {
                      mutate({
                        categoria: cat.codigo,
                        canal,
                        habilitado: checked
                      });
                    }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

---

## Configuración

### Variables de Entorno

```bash
# Email - SendGrid
SENDGRID_API_KEY=SG.xxxxx
SENDGRID_FROM_EMAIL=noreply@mvp.com
SENDGRID_FROM_NAME=MVP

# Email - AWS SES (alternativa)
AWS_SES_REGION=us-east-1
AWS_SES_ACCESS_KEY=xxxxx
AWS_SES_SECRET_KEY=xxxxx

# Web Push (VAPID)
# Generar con: npx web-push generate-vapid-keys
PUSH_VAPID_SUBJECT=mailto:admin@mvp.com
PUSH_VAPID_PUBLIC_KEY=BEl62iUYgUivxIkv69yViEuiBIa...
PUSH_VAPID_PRIVATE_KEY=UUxI4O8-FbRouADVXc-hK3ltRAc...

# Frontend necesita solo la pública
VITE_VAPID_PUBLIC_KEY=BEl62iUYgUivxIkv69yViEuiBIa...
```

### Rate Limits

| Canal | Límite |
|-------|--------|
| Email | 100/hora por tenant |
| Push | 1000/hora por tenant |
| In-App | Sin límite |
| WhatsApp | Ver docs WhatsApp |
