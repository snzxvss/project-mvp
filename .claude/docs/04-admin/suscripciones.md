# Sistema de Suscripciones

## Planes

| Caracteristica | Gratuito | Pro | Enterprise |
|----------------|:--------:|:---:|:----------:|
| **Precio/mes** | $0 | $80,000 | $150,000 |
| Usuarios | 2 | 5 | Ilimitados |
| Productos | 100 | Ilimitados | Ilimitados |
| Inventario | Si | Si | Si |
| Reportes basicos | Si | Si | Si |
| Multi-bodega | No | No | Si |
| IA Vendedores | No | Si | Si |
| WhatsApp Bot | No | No | Si |
| Soporte | Email | Email + Chat | Prioritario |

## Flujo de Suscripcion

```
┌─────────────────────────────────────────────────────────────────────┐
│                      REGISTRO NUEVO CLIENTE                          │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│  1. Registro (email, password, datos empresa)                        │
│     → Crea Tenant con Plan: GRATUITO                                │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│  2. Usa el sistema con limitaciones                                  │
│     - 2 usuarios max                                                │
│     - 100 productos max                                             │
│     - Sin IA, sin WhatsApp                                          │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                    ┌───────────┴───────────┐
                    ▼                       ▼
┌───────────────────────────┐   ┌───────────────────────────┐
│  Quiere upgrade a PRO     │   │  Quiere ENTERPRISE        │
│  $80,000/mes              │   │  $150,000/mes             │
└─────────────┬─────────────┘   └─────────────┬─────────────┘
              │                               │
              └───────────────┬───────────────┘
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│  3. Selecciona plan → Ingresa metodo de pago                        │
│     → API de pagos procesa                                          │
│     → Si exitoso: actualiza plan, desbloquea features               │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│  4. Cobro recurrente mensual                                        │
│     → Cada mes en fecha de inicio                                   │
│     → Si falla: 3 reintentos, luego suspension                      │
└─────────────────────────────────────────────────────────────────────┘
```

## Integracion con Pasarela de Pagos

### Opciones para Colombia

| Pasarela | Comision | Tarjetas | PSE | Recurrencia |
|----------|----------|----------|-----|-------------|
| **Wompi** | 2.9% + $900 | Si | Si | Si |
| **PayU** | 3.49% | Si | Si | Si |
| **ePayco** | 2.99% + $600 | Si | Si | Si |
| **Stripe** | 2.9% + 30¢ | Si | No | Si |

**Recomendado: Wompi** (facil integracion, buena documentacion, soporte recurrencia)

### Flujo con Wompi

```
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│ Frontend│────▶│   API   │────▶│  Wompi  │────▶│  Banco  │
│         │◀────│   .NET  │◀────│   API   │◀────│         │
└─────────┘     └─────────┘     └─────────┘     └─────────┘
     │               │               │
     │  1. Checkout  │               │
     │──────────────▶│               │
     │               │ 2. Crear      │
     │               │    transaccion│
     │               │──────────────▶│
     │               │               │ 3. Procesar
     │               │               │───────────▶
     │               │               │◀───────────
     │               │◀──────────────│ 4. Resultado
     │◀──────────────│ 5. Confirmar  │
     │               │               │
     │               │ 6. Webhook    │
     │               │◀──────────────│ (confirmacion asincrona)
```

### Modelo de Datos

```sql
-- Planes disponibles
CREATE TABLE Planes (
    Id INT PRIMARY KEY IDENTITY,
    Codigo VARCHAR(20) NOT NULL,       -- gratuito, pro, enterprise
    Nombre VARCHAR(100) NOT NULL,
    Precio DECIMAL(18,2) NOT NULL,
    MaxUsuarios INT,                   -- NULL = ilimitado
    MaxProductos INT,                  -- NULL = ilimitado
    TieneIA BIT DEFAULT 0,
    TieneWhatsApp BIT DEFAULT 0,
    TieneMultiBodega BIT DEFAULT 0,
    Activo BIT DEFAULT 1
);

-- Suscripciones de tenants
CREATE TABLE Suscripciones (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    PlanId INT NOT NULL REFERENCES Planes(Id),
    Estado VARCHAR(20) DEFAULT 'activa',  -- activa, suspendida, cancelada
    FechaInicio DATE NOT NULL,
    FechaProximoCobro DATE,
    MetodoPagoId INT,                     -- referencia a Wompi
    WompiSubscriptionId VARCHAR(100),     -- ID en Wompi para recurrencia
    CreadoEn DATETIME DEFAULT GETDATE()
);

-- Historial de pagos
CREATE TABLE Pagos (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    SuscripcionId INT REFERENCES Suscripciones(Id),
    Monto DECIMAL(18,2) NOT NULL,
    Concepto VARCHAR(200),
    Estado VARCHAR(20),                   -- pendiente, exitoso, fallido, reembolsado
    WompiTransactionId VARCHAR(100),
    WompiReference VARCHAR(100),
    MetodoPago VARCHAR(50),               -- tarjeta, pse
    FechaPago DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE()
);

-- Metodos de pago guardados
CREATE TABLE MetodosPago (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Tipo VARCHAR(20),                     -- tarjeta, pse
    Ultimos4 VARCHAR(4),                  -- ****4532
    Marca VARCHAR(20),                    -- visa, mastercard
    WompiSourceId VARCHAR(100),           -- token de Wompi
    Predeterminado BIT DEFAULT 0,
    CreadoEn DATETIME DEFAULT GETDATE()
);
```

### Servicio de Suscripciones

```csharp
public class SuscripcionService
{
    private readonly WompiClient _wompi;

    // Crear suscripcion (upgrade de plan)
    public async Task<Result> CrearSuscripcion(int tenantId, string planCodigo, MetodoPagoDto metodoPago)
    {
        var plan = await _db.Planes.FirstAsync(p => p.Codigo == planCodigo);

        // 1. Crear/obtener metodo de pago en Wompi
        var sourceId = await _wompi.CrearMetodoPago(metodoPago);

        // 2. Cobrar primer mes
        var transaccion = await _wompi.Cobrar(new {
            amount_in_cents = (int)(plan.Precio * 100),
            currency = "COP",
            payment_source_id = sourceId,
            reference = $"SUB-{tenantId}-{DateTime.Now:yyyyMMdd}"
        });

        if (transaccion.Status != "APPROVED")
            return Result.Error("Pago rechazado");

        // 3. Crear suscripcion recurrente en Wompi
        var wompiSub = await _wompi.CrearSuscripcion(new {
            payment_source_id = sourceId,
            plan_id = plan.WompiPlanId,  // plan creado en Wompi
        });

        // 4. Guardar en BD
        var suscripcion = new Suscripcion {
            TenantId = tenantId,
            PlanId = plan.Id,
            Estado = "activa",
            FechaInicio = DateTime.Today,
            FechaProximoCobro = DateTime.Today.AddMonths(1),
            WompiSubscriptionId = wompiSub.Id
        };

        // 5. Actualizar tenant con nuevo plan
        var tenant = await _db.Tenants.FindAsync(tenantId);
        tenant.Plan = planCodigo;

        await _db.SaveChangesAsync();
        return Result.Ok(suscripcion);
    }

    // Cancelar suscripcion
    public async Task CancelarSuscripcion(int tenantId)
    {
        var sub = await _db.Suscripciones
            .FirstAsync(s => s.TenantId == tenantId && s.Estado == "activa");

        // Cancelar en Wompi
        await _wompi.CancelarSuscripcion(sub.WompiSubscriptionId);

        // Marcar como cancelada (sigue activa hasta fin de periodo)
        sub.Estado = "cancelada";

        await _db.SaveChangesAsync();
    }
}
```

### Webhook de Pagos

```csharp
[ApiController]
[Route("webhooks")]
public class WebhooksController : ControllerBase
{
    // Wompi envia notificaciones aqui
    [HttpPost("wompi")]
    public async Task<IActionResult> WompiWebhook([FromBody] WompiEvent evento)
    {
        // Verificar firma
        if (!VerificarFirma(evento, Request.Headers["X-Wompi-Signature"]))
            return Unauthorized();

        switch (evento.Type)
        {
            case "transaction.updated":
                await ProcesarTransaccion(evento.Data);
                break;

            case "subscription.updated":
                await ProcesarSuscripcion(evento.Data);
                break;
        }

        return Ok();
    }

    private async Task ProcesarTransaccion(TransaccionData data)
    {
        var pago = await _db.Pagos
            .FirstOrDefaultAsync(p => p.WompiTransactionId == data.Id);

        if (pago == null) return;

        pago.Estado = data.Status switch {
            "APPROVED" => "exitoso",
            "DECLINED" => "fallido",
            "VOIDED" => "reembolsado",
            _ => pago.Estado
        };

        if (data.Status == "APPROVED")
        {
            pago.FechaPago = DateTime.Now;

            // Activar/mantener suscripcion
            var sub = await _db.Suscripciones.FindAsync(pago.SuscripcionId);
            sub.Estado = "activa";
            sub.FechaProximoCobro = DateTime.Today.AddMonths(1);
        }

        if (data.Status == "DECLINED")
        {
            // Notificar al cliente, reintentar
            await _notificaciones.EnviarPagoFallido(pago.TenantId);
        }

        await _db.SaveChangesAsync();
    }
}
```

## Frontend - Upgrade de Plan

```typescript
// features/settings/PlanUpgrade.tsx
function PlanUpgrade() {
    const { tenant } = useTenant();
    const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
    const [showPayment, setShowPayment] = useState(false);

    const planes = [
        { codigo: 'pro', nombre: 'Pro', precio: 80000 },
        { codigo: 'enterprise', nombre: 'Enterprise', precio: 150000 }
    ];

    const handleUpgrade = async (metodoPago: MetodoPago) => {
        const result = await api.post('/suscripciones/upgrade', {
            planCodigo: selectedPlan,
            metodoPago
        });

        if (result.success) {
            toast.success('Plan actualizado!');
            router.push('/dashboard');
        }
    };

    return (
        <div>
            <h1>Mejora tu plan</h1>

            <div className="grid grid-cols-2 gap-4">
                {planes.map(plan => (
                    <PlanCard
                        key={plan.codigo}
                        plan={plan}
                        selected={selectedPlan === plan.codigo}
                        onSelect={() => setSelectedPlan(plan.codigo)}
                        currentPlan={tenant.plan}
                    />
                ))}
            </div>

            {selectedPlan && (
                <Button onClick={() => setShowPayment(true)}>
                    Continuar al pago
                </Button>
            )}

            {showPayment && (
                <PaymentModal
                    plan={planes.find(p => p.codigo === selectedPlan)}
                    onPay={handleUpgrade}
                    onClose={() => setShowPayment(false)}
                />
            )}
        </div>
    );
}
```

## Wompi Widget de Pago

```typescript
// components/WompiCheckout.tsx
function WompiCheckout({ amount, onSuccess, onError }) {
    useEffect(() => {
        // Cargar SDK de Wompi
        const script = document.createElement('script');
        script.src = 'https://checkout.wompi.co/widget.js';
        document.body.appendChild(script);
    }, []);

    const handleClick = () => {
        const checkout = new WidgetCheckout({
            currency: 'COP',
            amountInCents: amount * 100,
            reference: `REF-${Date.now()}`,
            publicKey: process.env.WOMPI_PUBLIC_KEY,
            redirectUrl: window.location.origin + '/pago/resultado'
        });

        checkout.open((result) => {
            if (result.transaction.status === 'APPROVED') {
                onSuccess(result);
            } else {
                onError(result);
            }
        });
    };

    return (
        <Button onClick={handleClick}>
            Pagar ${amount.toLocaleString()}
        </Button>
    );
}
```

## Verificacion de Limites

```csharp
public class LimitesService
{
    public async Task<bool> PuedeCrearUsuario(int tenantId)
    {
        var tenant = await GetTenantConPlan(tenantId);
        var usuariosActuales = await _db.Usuarios.CountAsync(u => u.TenantId == tenantId);

        return tenant.Plan.MaxUsuarios == null || usuariosActuales < tenant.Plan.MaxUsuarios;
    }

    public async Task<bool> PuedeCrearProducto(int tenantId)
    {
        var tenant = await GetTenantConPlan(tenantId);
        var productosActuales = await _db.Productos.CountAsync(p => p.TenantId == tenantId);

        return tenant.Plan.MaxProductos == null || productosActuales < tenant.Plan.MaxProductos;
    }

    public async Task<bool> PuedeUsarIA(int tenantId)
    {
        var tenant = await GetTenantConPlan(tenantId);
        return tenant.Plan.TieneIA;
    }

    public async Task<bool> PuedeUsarWhatsApp(int tenantId)
    {
        var tenant = await GetTenantConPlan(tenantId);
        return tenant.Plan.TieneWhatsApp;
    }
}
```

## Variables de Entorno

```bash
# Wompi
WOMPI_PUBLIC_KEY=pub_prod_xxxxx
WOMPI_PRIVATE_KEY=prv_prod_xxxxx
WOMPI_EVENTS_SECRET=xxxxx  # Para verificar webhooks
WOMPI_INTEGRITY_SECRET=xxxxx

# URLs
WOMPI_API_URL=https://production.wompi.co/v1
WEBHOOK_URL=https://tu-dominio.com/webhooks/wompi
```
