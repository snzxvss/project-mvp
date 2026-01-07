# MVP

Sistema de gestion de inventario multi-tenant con capacidades de IA para PYMEs en Colombia.

## Requisitos

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js 20+](https://nodejs.org/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (solo para Redis)
- **SQL Server** (instalacion local)

## Arquitectura de Desarrollo

```
┌─────────────────────────────────────────────────────────────┐
│                    TU MAQUINA LOCAL                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   SQL Server (local)          Docker                        │
│   ┌─────────────────┐         ┌─────────────────┐          │
│   │  localhost:1433 │         │  Redis :6379    │          │
│   │  Database: MVP  │         │  (contenedor)   │          │
│   └────────┬────────┘         └────────┬────────┘          │
│            │                           │                    │
│            └───────────┬───────────────┘                    │
│                        │                                    │
│                        ▼                                    │
│              ┌─────────────────┐                           │
│              │    MVP.API      │                           │
│              │  localhost:5000 │                           │
│              └─────────────────┘                           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Inicio Rapido

### 1. Clonar y restaurar

```bash
git clone <repo-url>
cd MVP
dotnet restore
```

### 2. Iniciar Redis (Docker)

```bash
docker-compose up -d
```

Esto inicia:
- **Redis** en `localhost:6379`
- **Redis Commander** (UI) en `http://localhost:8081`

### 3. Crear base de datos

Ejecutar scripts en SQL Server Management Studio o sqlcmd:

```bash
# Ejecutar scripts SQL en orden
sqlcmd -S localhost -E -i database/01-create-database.sql
sqlcmd -S localhost -E -d MVP -i database/02-tables-system.sql
# ... etc
```

### 4. Ejecutar aplicacion

```bash
# Opcion 1: Desde Visual Studio - F5 en MVP.AppHost
# Opcion 2: Desde terminal
dotnet run --project src/MVP.AppHost
```

### 5. Acceder

| Servicio | URL |
|----------|-----|
| API (Swagger) | http://localhost:5000/swagger |
| Redis Commander | http://localhost:8081 |

## Estructura del Proyecto

```
MVP/
├── src/
│   ├── MVP.AppHost/         # Orquestador .NET Aspire
│   ├── MVP.ServiceDefaults/ # Configuraciones compartidas
│   ├── api/
│   │   ├── MVP.API/         # Controllers, Middleware
│   │   ├── MVP.Core/        # Servicios, DTOs
│   │   └── MVP.Data/        # Entity Framework
│   ├── web/                 # React + Vite
│   └── mcp/                 # MCP Server (Node.js)
├── database/                # Scripts SQL
├── .claude/                 # Documentacion para agentes IA
├── docker-compose.yml       # Solo Redis
└── MVP.sln
```

## Comandos Utiles

```bash
# Iniciar Redis
docker-compose up -d

# Detener Redis
docker-compose down

# Ver logs de Redis
docker logs -f mvp-redis

# Build completo
dotnet build

# Ejecutar API directamente (sin Aspire)
dotnet run --project src/api/MVP.API
```

## Connection Strings

**SQL Server (local):**
```
Server=localhost;Database=MVP;Trusted_Connection=True;TrustServerCertificate=True;
```

**Redis (Docker):**
```
localhost:6379
```

## Documentacion

Ver carpeta `.claude/docs/` para documentacion tecnica completa.

## Stack Tecnologico

| Componente | Tecnologia |
|------------|------------|
| Backend | .NET 8 + EF Core |
| Frontend | React 18 + Vite + Tailwind |
| MCP Server | Node.js + Claude API |
| Base de Datos | SQL Server (local) |
| Cache | Redis (Docker) |

## Licencia

Propietario - Todos los derechos reservados.
