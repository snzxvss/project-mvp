# Arquitectura del Sistema

## Principios

| Principio | Descripcion |
|-----------|-------------|
| **Modular** | Cada servicio es independiente y desplegable por separado |
| **Monorepo** | Todo el codigo en un solo repositorio |
| **Orquestado** | .NET Aspire arranca todo con F5 |
| **Multi-tenant** | Aislamiento de datos desde el dia 1 |
| **Database-First** | BD es fuente de verdad, EF mapea automaticamente |

## Estructura de Proyectos

```
MVP/
├── MVP.sln
│
├── src/
│   ├── MVP.AppHost/                 # Orquestador Aspire
│   │   ├── Program.cs               # Define todos los servicios
│   │   └── MVP.AppHost.csproj
│   │
│   ├── MVP.ServiceDefaults/         # Extensiones compartidas .NET
│   │   ├── Extensions.cs
│   │   └── MVP.ServiceDefaults.csproj
│   │
│   ├── api/                         # CORE API (.NET 8)
│   │   ├── MVP.API/                 # Capa presentacion
│   │   │   ├── Controllers/
│   │   │   ├── Middleware/
│   │   │   └── Program.cs
│   │   ├── MVP.Core/                # Capa negocio
│   │   │   ├── Services/
│   │   │   ├── DTOs/
│   │   │   └── Interfaces/
│   │   └── MVP.Data/                # Capa datos
│   │       ├── Entities/            # Auto-generado por scaffold
│   │       └── MVPContext.cs        # Auto-generado por scaffold
│   │
│   ├── web/                         # FRONTEND
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── features/
│   │   │   ├── hooks/
│   │   │   └── services/
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   ├── mcp/                         # MCP SERVER
│   │   ├── src/
│   │   │   ├── tools/
│   │   │   ├── services/
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── whatsapp/                    # WHATSAPP SERVICE
│       ├── src/
│       │   ├── handlers/
│       │   ├── queue/
│       │   ├── proxy/
│       │   └── sessions/
│       └── package.json
│
├── database/                        # Scripts SQL
│   ├── schema/
│   └── seeds/
│
└── docker-compose.yml
```

## Orquestador Aspire

**MVP.AppHost/Program.cs:**

```csharp
var builder = DistributedApplication.CreateBuilder(args);

// Infraestructura
var redis = builder.AddRedis("redis");
var sql = builder.AddSqlServer("sql").AddDatabase("mvp");

// API .NET
var api = builder.AddProject<Projects.MVP_API>("api")
    .WithReference(sql)
    .WithReference(redis);

// Frontend React
builder.AddNpmApp("web", "../web", "dev")
    .WithHttpEndpoint(port: 5173)
    .WithReference(api);

// MCP Server
var mcp = builder.AddNpmApp("mcp", "../mcp", "dev")
    .WithHttpEndpoint(port: 3001)
    .WithReference(api)
    .WithReference(redis);

// WhatsApp Service
builder.AddNpmApp("whatsapp", "../whatsapp", "dev")
    .WithHttpEndpoint(port: 3002)
    .WithReference(api)
    .WithReference(mcp)
    .WithReference(redis);

builder.Build().Run();
```

## Comunicacion entre Servicios

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  WhatsApp   │────▶│    MCP      │────▶│   Claude    │
│  :3002      │     │   :3001     │     │    API      │
└──────┬──────┘     └──────┬──────┘     └─────────────┘
       │                   │
       │    REST interno   │
       ▼                   ▼
┌─────────────────────────────────────┐
│         .NET API :5000              │
│   (Unica puerta a base de datos)    │
└─────────────────┬───────────────────┘
                  │
        ┌─────────┴─────────┐
        ▼                   ▼
   SQL Server           Redis
```

| Origen | Destino | Puerto | Protocolo |
|--------|---------|--------|-----------|
| Web | API | 5000 | REST/HTTPS |
| Web | MCP | 3001 | REST/HTTPS |
| MCP | API | 5000 | REST interno |
| MCP | Claude | - | HTTPS |
| WhatsApp | API | 5000 | REST interno |
| WhatsApp | MCP | 3001 | REST interno |

## Flujos de Request

**Web sin IA:**
```
Usuario → React :5173 → API :5000 → SQL Server
```

**Web con IA:**
```
Usuario → React → MCP :3001 → Claude → MCP ejecuta tools → API → SQL
```

**WhatsApp:**
```
Cliente WA → Baileys → WA Service :3002 → MCP → Claude → Response
```

## Puertos

| Servicio | Puerto | Descripcion |
|----------|--------|-------------|
| API .NET | 5000 | Backend principal |
| React | 5173 | Frontend desarrollo |
| MCP | 3001 | Servidor IA |
| WhatsApp | 3002 | Bot WhatsApp |
| SQL Server | 1433 | Base de datos |
| Redis | 6379 | Cache/Sesiones |
| Aspire Dashboard | 15000 | Monitoreo |
