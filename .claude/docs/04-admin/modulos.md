# Sistema de Modulos

Los modulos son funcionalidades que se habilitan segun el plan del cliente.

## Modulos Disponibles

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        MODULOS DEL SISTEMA                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐          │
│  │    INVENTARIO   │  │    IA ASISTENTE │  │    WHATSAPP     │          │
│  │    (Core)       │  │                 │  │                 │          │
│  │                 │  │                 │  │                 │          │
│  │  - Productos    │  │  - Chat IA      │  │  - Bot WA       │          │
│  │  - Stock        │  │  - Busquedas    │  │  - Pedidos WA   │          │
│  │  - Movimientos  │  │  - Pedidos voz  │  │  - Notificaciones│         │
│  │  - Alertas      │  │  - Sugerencias  │  │  - Auto-respuestas│        │
│  │  - Reportes     │  │                 │  │                 │          │
│  │                 │  │                 │  │                 │          │
│  │  Incluido en:   │  │  Incluido en:   │  │  Incluido en:   │          │
│  │  TODOS          │  │  Pro, Enterprise│  │  Enterprise     │          │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘          │
│                                                                          │
│  ┌─────────────────┐  ┌─────────────────┐                               │
│  │  MULTI-BODEGA   │  │    CLIENTES     │                               │
│  │                 │  │    (Core)       │                               │
│  │  - Varias       │  │                 │                               │
│  │    ubicaciones  │  │  - Registro     │                               │
│  │  - Transferencias│ │  - Historial    │                               │
│  │  - Stock x bodega│ │  - Contactos    │                               │
│  │                 │  │                 │                               │
│  │  Incluido en:   │  │  Incluido en:   │                               │
│  │  Enterprise     │  │  TODOS          │                               │
│  └─────────────────┘  └─────────────────┘                               │
└─────────────────────────────────────────────────────────────────────────┘
```

## Matriz Plan vs Modulos

| Modulo | Codigo | Gratuito | Pro | Enterprise |
|--------|--------|:--------:|:---:|:----------:|
| Inventario | `inventario` | ✓ | ✓ | ✓ |
| Clientes | `clientes` | ✓ | ✓ | ✓ |
| Pedidos | `pedidos` | ✓ | ✓ | ✓ |
| Reportes Basicos | `reportes_basicos` | ✓ | ✓ | ✓ |
| **IA Asistente** | `ia_asistente` | ✗ | ✓ | ✓ |
| Reportes Avanzados | `reportes_avanzados` | ✗ | ✓ | ✓ |
| **WhatsApp Bot** | `whatsapp` | ✗ | ✗ | ✓ |
| Multi-bodega | `multi_bodega` | ✗ | ✗ | ✓ |

## Modelo de Datos

```sql
-- Definicion de modulos
CREATE TABLE Modulos (
    Id INT PRIMARY KEY IDENTITY,
    Codigo VARCHAR(50) NOT NULL UNIQUE,  -- ia_asistente, whatsapp, etc.
    Nombre VARCHAR(100) NOT NULL,
    Descripcion VARCHAR(500),
    Icono VARCHAR(50),                   -- para mostrar en UI
    RequiereConfiguracion BIT DEFAULT 0, -- si necesita setup adicional
    Activo BIT DEFAULT 1
);

-- Modulos incluidos en cada plan
CREATE TABLE PlanModulos (
    Id INT PRIMARY KEY IDENTITY,
    PlanId INT NOT NULL REFERENCES Planes(Id),
    ModuloId INT NOT NULL REFERENCES Modulos(Id),
    UNIQUE(PlanId, ModuloId)
);

-- Configuracion de modulo por tenant (si aplica)
CREATE TABLE TenantModulos (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    ModuloId INT NOT NULL REFERENCES Modulos(Id),
    Habilitado BIT DEFAULT 1,
    Configuracion NVARCHAR(MAX),         -- JSON con config especifica
    FechaActivacion DATETIME,
    UNIQUE(TenantId, ModuloId)
);
```

## Seed de Modulos

```sql
-- 001-modulos.sql
INSERT INTO Modulos (Codigo, Nombre, Descripcion, RequiereConfiguracion) VALUES
('inventario', 'Inventario', 'Gestion de productos, stock y movimientos', 0),
('clientes', 'Clientes', 'Registro y gestion de clientes', 0),
('pedidos', 'Pedidos', 'Creacion y seguimiento de pedidos', 0),
('reportes_basicos', 'Reportes Basicos', 'Reportes de ventas y stock', 0),
('ia_asistente', 'IA Asistente', 'Asistente con inteligencia artificial para vendedores', 0),
('reportes_avanzados', 'Reportes Avanzados', 'Reportes detallados y exportacion', 0),
('whatsapp', 'WhatsApp Bot', 'Bot de WhatsApp para pedidos y consultas', 1),
('multi_bodega', 'Multi-bodega', 'Gestion de multiples ubicaciones de inventario', 0);

-- Modulos por plan
-- Gratuito
INSERT INTO PlanModulos (PlanId, ModuloId)
SELECT 1, Id FROM Modulos WHERE Codigo IN ('inventario', 'clientes', 'pedidos', 'reportes_basicos');

-- Pro
INSERT INTO PlanModulos (PlanId, ModuloId)
SELECT 2, Id FROM Modulos WHERE Codigo IN ('inventario', 'clientes', 'pedidos', 'reportes_basicos', 'ia_asistente', 'reportes_avanzados');

-- Enterprise
INSERT INTO PlanModulos (PlanId, ModuloId)
SELECT 3, Id FROM Modulos;  -- Todos los modulos
```

## Servicio de Modulos

```csharp
public class ModulosService
{
    // Verificar si tenant tiene acceso a un modulo
    public async Task<bool> TieneModulo(int tenantId, string moduloCodigo)
    {
        return await _db.Database.SqlQuery<bool>($@"
            SELECT CASE WHEN EXISTS (
                SELECT 1
                FROM Tenants t
                INNER JOIN Suscripciones s ON s.TenantId = t.Id AND s.Estado = 'activa'
                INNER JOIN PlanModulos pm ON pm.PlanId = s.PlanId
                INNER JOIN Modulos m ON m.Id = pm.ModuloId
                WHERE t.Id = {tenantId} AND m.Codigo = {moduloCodigo}
            ) THEN 1 ELSE 0 END
        ").FirstAsync();
    }

    // Obtener todos los modulos de un tenant
    public async Task<List<ModuloDto>> GetModulosTenant(int tenantId)
    {
        return await _db.Database.SqlQuery<ModuloDto>($@"
            SELECT
                m.Codigo,
                m.Nombre,
                m.Descripcion,
                m.Icono,
                CASE WHEN pm.Id IS NOT NULL THEN 1 ELSE 0 END as Habilitado,
                tm.Configuracion
            FROM Modulos m
            LEFT JOIN (
                SELECT pm.ModuloId, pm.Id
                FROM PlanModulos pm
                INNER JOIN Suscripciones s ON s.PlanId = pm.PlanId
                WHERE s.TenantId = {tenantId} AND s.Estado = 'activa'
            ) pm ON pm.ModuloId = m.Id
            LEFT JOIN TenantModulos tm ON tm.TenantId = {tenantId} AND tm.ModuloId = m.Id
            WHERE m.Activo = 1
        ").ToListAsync();
    }

    // Obtener modulos que se desbloquean con upgrade
    public async Task<List<ModuloDto>> GetModulosUpgrade(int tenantId, string nuevoPlanCodigo)
    {
        var modulosActuales = await GetModulosTenant(tenantId);
        var modulosNuevoPlan = await GetModulosPlan(nuevoPlanCodigo);

        return modulosNuevoPlan
            .Where(m => !modulosActuales.Any(ma => ma.Codigo == m.Codigo && ma.Habilitado))
            .ToList();
    }
}
```

## Middleware de Verificacion

```csharp
// Atributo para proteger endpoints por modulo
[AttributeUsage(AttributeTargets.Method | AttributeTargets.Class)]
public class RequiereModuloAttribute : Attribute, IAsyncActionFilter
{
    private readonly string _moduloCodigo;

    public RequiereModuloAttribute(string moduloCodigo)
    {
        _moduloCodigo = moduloCodigo;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var tenantContext = context.HttpContext.RequestServices.GetService<ITenantContext>();
        var modulosService = context.HttpContext.RequestServices.GetService<ModulosService>();

        if (!await modulosService.TieneModulo(tenantContext.TenantId, _moduloCodigo))
        {
            context.Result = new JsonResult(new {
                error = "Modulo no disponible",
                modulo = _moduloCodigo,
                mensaje = "Tu plan actual no incluye esta funcionalidad",
                upgrade = "/configuracion/plan"
            }) { StatusCode = 403 };
            return;
        }

        await next();
    }
}

// Uso en controllers
[ApiController]
[Route("api/[controller]")]
public class IAController : ControllerBase
{
    [HttpPost("chat")]
    [RequiereModulo("ia_asistente")]  // Solo si tiene el modulo IA
    public async Task<IActionResult> Chat([FromBody] ChatRequest request)
    {
        // ...
    }
}

[ApiController]
[Route("api/whatsapp")]
public class WhatsAppController : ControllerBase
{
    [HttpPost("vincular")]
    [RequiereModulo("whatsapp")]  // Solo si tiene el modulo WhatsApp
    public async Task<IActionResult> Vincular()
    {
        // ...
    }
}
```

## Frontend - Verificacion de Modulos

```typescript
// hooks/useModulos.ts
export function useModulos() {
    const { data: modulos } = useQuery(['modulos'], () =>
        api.get('/tenant/modulos')
    );

    const tieneModulo = (codigo: string): boolean => {
        return modulos?.some(m => m.codigo === codigo && m.habilitado) ?? false;
    };

    return { modulos, tieneModulo };
}

// Uso en componentes
function Sidebar() {
    const { tieneModulo } = useModulos();

    return (
        <nav>
            <NavItem to="/inventario" icon="box">Inventario</NavItem>
            <NavItem to="/clientes" icon="users">Clientes</NavItem>
            <NavItem to="/pedidos" icon="clipboard">Pedidos</NavItem>

            {tieneModulo('ia_asistente') && (
                <NavItem to="/ia" icon="sparkles">Asistente IA</NavItem>
            )}

            {tieneModulo('whatsapp') && (
                <NavItem to="/whatsapp" icon="message">WhatsApp</NavItem>
            )}

            {tieneModulo('multi_bodega') && (
                <NavItem to="/bodegas" icon="warehouse">Bodegas</NavItem>
            )}
        </nav>
    );
}

// Componente de bloqueo si no tiene modulo
function ModuloGuard({ modulo, children }) {
    const { tieneModulo } = useModulos();

    if (!tieneModulo(modulo)) {
        return <UpgradePrompt modulo={modulo} />;
    }

    return children;
}

// Uso
function IAPage() {
    return (
        <ModuloGuard modulo="ia_asistente">
            <ChatIA />
        </ModuloGuard>
    );
}
```

## UI - Modulos Bloqueados

```
┌──────────────────────────────────────────────────────────────────────────┐
│                                                                          │
│     ┌──────────────────────────────────────────────────────────────┐    │
│     │                                                              │    │
│     │     🔒  Asistente IA                                        │    │
│     │                                                              │    │
│     │     Esta funcionalidad no esta incluida en tu plan actual.  │    │
│     │                                                              │    │
│     │     Con el Asistente IA podras:                             │    │
│     │     ✓ Consultar stock con lenguaje natural                  │    │
│     │     ✓ Crear pedidos hablando                                │    │
│     │     ✓ Obtener sugerencias inteligentes                      │    │
│     │                                                              │    │
│     │     Disponible en: Pro ($80,000/mes), Enterprise            │    │
│     │                                                              │    │
│     │     [ Ver Planes ]  [ Actualizar Ahora ]                    │    │
│     │                                                              │    │
│     └──────────────────────────────────────────────────────────────┘    │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

## Configuracion de Modulo WhatsApp

El modulo WhatsApp requiere configuracion adicional (vincular numero):

```typescript
// TenantModulos.Configuracion para WhatsApp
interface WhatsAppConfig {
    numero: string;           // +57 300 111 2222
    estado: 'desvinculado' | 'vinculando' | 'conectado' | 'error';
    proxyId: number;          // ID del proxy asignado
    ultimaConexion: string;
    mensajesHoy: number;
}

// Al vincular WhatsApp
async function vincularWhatsApp(tenantId: number) {
    // 1. Verificar que tiene el modulo
    if (!await modulosService.TieneModulo(tenantId, 'whatsapp')) {
        throw new Error('Plan no incluye WhatsApp');
    }

    // 2. Crear/actualizar configuracion del modulo
    await db.query(`
        MERGE TenantModulos AS target
        USING (SELECT @tenantId as TenantId, @moduloId as ModuloId) AS source
        ON target.TenantId = source.TenantId AND target.ModuloId = source.ModuloId
        WHEN MATCHED THEN
            UPDATE SET Configuracion = @config, FechaActivacion = GETDATE()
        WHEN NOT MATCHED THEN
            INSERT (TenantId, ModuloId, Habilitado, Configuracion, FechaActivacion)
            VALUES (@tenantId, @moduloId, 1, @config, GETDATE());
    `, {
        tenantId,
        moduloId: await getModuloId('whatsapp'),
        config: JSON.stringify({ estado: 'vinculando' })
    });

    // 3. Iniciar proceso de vinculacion (QR, proxy, etc.)
    return await whatsappService.crearSesion(tenantId);
}
```

## Detalle: Reportes Basicos vs Avanzados

### Reportes Basicos (Gratuito)

| Reporte | Descripcion |
|---------|-------------|
| Stock actual | Lista de productos con cantidades |
| Alertas stock bajo | Productos bajo minimo |
| Ventas del dia | Resumen simple de hoy |
| Movimientos | Entradas/salidas recientes |

**Caracteristicas:**
- Filtros simples (hoy, esta semana, este mes)
- Solo visualizacion en pantalla
- Sin graficos
- Sin exportacion

### Reportes Avanzados (Pro+)

| Reporte | Descripcion |
|---------|-------------|
| Ventas por periodo | Comparativas mes a mes, año a año |
| Productos mas vendidos | Top 10, 20, con tendencias |
| Clientes top | Ranking por volumen de compra |
| Rotacion de inventario | Que se mueve rapido/lento |
| Rentabilidad | Margen por producto/categoria |
| Historial de precios | Cambios en el tiempo |
| Prediccion de stock | Cuando se agotara (basado en historial) |

**Caracteristicas:**
- Filtros avanzados (rangos personalizados, multiples filtros)
- Exportar a Excel/PDF
- Graficos y visualizaciones
- Comparativas (este mes vs anterior)
- Programar envio por email

### Comparativa Visual

```
BASICO                              AVANZADO
┌─────────────────────┐            ┌─────────────────────────────────┐
│ Stock Actual        │            │ Analisis de Ventas              │
│                     │            │                                 │
│ Cemento      45     │            │ Periodo: [Ene 2025 ▼] vs [Dic] │
│ Arena        120    │            │                                 │
│ Ladrillos   2,500   │            │ Ventas: $12.5M (+15% ↑)        │
│                     │            │ ┌─────────────────────────────┐ │
│ [Solo vista]        │            │ │    Grafico de barras        │ │
│                     │            │ └─────────────────────────────┘ │
└─────────────────────┘            │                                 │
                                   │ Top productos:                  │
                                   │ 1. Cemento - $3.2M (25%)       │
                                   │ 2. Varilla - $2.1M (17%)       │
                                   │                                 │
                                   │ [Excel] [PDF] [Programar]      │
                                   └─────────────────────────────────┘
```

## Flujo Completo

```
1. Tenant se registra
   → Plan: Gratuito
   → Modulos: inventario, clientes, pedidos, reportes_basicos

2. Intenta usar IA
   → Sistema verifica: tieneModulo('ia_asistente')
   → Retorna: false
   → UI muestra: UpgradePrompt

3. Hace upgrade a Pro
   → Pago procesado
   → Plan actualizado
   → Modulos: + ia_asistente, reportes_avanzados

4. Intenta vincular WhatsApp
   → Sistema verifica: tieneModulo('whatsapp')
   → Retorna: false (Pro no incluye WhatsApp)
   → UI muestra: "Disponible en Enterprise"

5. Hace upgrade a Enterprise
   → Pago procesado
   → Plan actualizado
   → Modulos: + whatsapp, multi_bodega

6. Vincula WhatsApp
   → Sistema asigna proxy del pool
   → Genera QR
   → Cliente escanea
   → Configuracion guardada en TenantModulos
```
