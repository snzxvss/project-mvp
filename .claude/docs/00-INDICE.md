# MVP - Documentacion Tecnica

Sistema modular multi-tenant con IA.

## Estructura del Proyecto

```
MVP/
├── MVP.sln
├── src/
│   ├── MVP.AppHost/             # Orquestador .NET Aspire (F5 arranca todo)
│   ├── MVP.ServiceDefaults/     # Configuraciones compartidas
│   ├── api/                     # API .NET 8 (3 capas)
│   │   ├── MVP.API/             # Controllers, Middleware
│   │   ├── MVP.Core/            # Servicios, DTOs
│   │   └── MVP.Data/            # EF Core (auto-scaffold)
│   ├── web/                     # Frontend React + Vite
│   ├── mcp/                     # MCP Server (Node.js)
│   └── whatsapp/                # WhatsApp Service (Node.js + Baileys)
├── database/                    # Scripts SQL manuales
└── docker-compose.yml           # SQL Server + Redis
```

## Arquitectura

```
┌─────────────────────────────────────────────────────────────────────┐
│                           CLIENTES                                   │
│              Web (PC/Mobile Responsive)      WhatsApp                │
└─────────────────────┬───────────────────────────┬───────────────────┘
                      │                           │
                      ▼                           ▼
┌─────────────────────────────────────┐  ┌────────────────────────────┐
│           MODULO CORE               │  │   MICROSERVICIO WHATSAPP   │
│                                     │  │                            │
│  ┌───────────┐  ┌───────────────┐  │  │  ┌──────────────────────┐  │
│  │  React    │  │  MCP Server   │  │  │  │  Node.js + Baileys   │  │
│  │  :5173    │  │  :3001        │  │  │  │  :3002               │  │
│  └─────┬─────┘  └───────┬───────┘  │  │  └──────────┬───────────┘  │
│        │                │          │  │             │              │
│        ▼                ▼          │  │             │              │
│  ┌─────────────────────────────┐  │  │  ┌──────────▼───────────┐  │
│  │      .NET API :5000         │◄─┼──┼──┤   Proxy Manager      │  │
│  │      EF Core + LINQ         │  │  │  │   (IP por tenant)    │  │
│  └──────────────┬──────────────┘  │  │  └──────────────────────┘  │
└─────────────────┼─────────────────┘  └────────────────────────────┘
                  │
        ┌─────────┴─────────┐
        ▼                   ▼
   SQL Server           Redis
     :1433              :6379
```

## Stack Tecnologico

| Componente | Tecnologia |
|------------|------------|
| Orquestador | .NET Aspire |
| Frontend | React 18 + Vite + TypeScript + Tailwind |
| API | .NET 8 + Entity Framework Core (Database-First) |
| Acceso Datos | LINQ (sin SQL crudo, sin migraciones) |
| MCP Server | Node.js + TypeScript + Express |
| WhatsApp | Node.js + Baileys + Bull Queue + Proxies |
| Base Datos | SQL Server (scripts manuales) |
| Cache | Redis |
| LLM | Claude API |

## Documentacion

### Arquitectura
- [Estructura del Sistema](02-arquitectura/README.md)
- [API Backend .NET](02-arquitectura/backend.md)
- [Frontend React](02-arquitectura/frontend.md)
- [MCP Server](02-arquitectura/mcp.md)
- [Base de Datos](02-arquitectura/database.md)
- [API OpenAPI/Swagger](02-arquitectura/api-openapi.md)

### WhatsApp Service
- [Arquitectura, Bot y Flujos](03-whatsapp/README.md)

### Super Admin
- [Dashboard y Gestion](04-admin/README.md)
- [Suscripciones y Pagos](04-admin/suscripciones.md)
- [Sistema de Modulos](04-admin/modulos.md)

### Seguridad
- [Auth, OAuth, Permisos y Multi-tenant](05-seguridad/README.md)

### Operaciones
- [Manejo de Errores](06-operaciones/errores.md)
- [Despliegue](06-operaciones/despliegue.md)
- [CI/CD Pipeline](06-operaciones/cicd.md)
- [Monitoreo y Alertas](06-operaciones/monitoreo.md)

### Testing
- [Estrategia de Testing](07-testing/README.md)

### Notificaciones
- [Sistema de Notificaciones](08-notificaciones/README.md)

### Usuario Final
- [Manual de Usuario](09-manual-usuario/README.md)

## Ejecucion

```bash
# Desarrollo (F5 en Visual Studio o)
dotnet run --project src/MVP.AppHost

# Esto arranca automaticamente:
# - SQL Server (container)
# - Redis (container)
# - API .NET (:5000)
# - Frontend React (:5173)
# - MCP Server (:3001)
# - WhatsApp Service (:3002)

# Dashboard Aspire (monitoreo)
https://localhost:15000
```
