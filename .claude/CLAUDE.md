# MVP

Sistema de gestion de inventario multi-tenant con capacidades de IA.

---

## Stack Tecnologico

| Componente | Tecnologia |
|------------|------------|
| Orquestador | .NET Aspire |
| Backend | .NET 8 + Entity Framework Core (Database-First) |
| Frontend | React 18 + Vite + TypeScript + Tailwind |
| MCP Server | Node.js + TypeScript + Claude API |
| WhatsApp | Node.js + Baileys (Post-MVP) |
| Base de Datos | SQL Server |
| Cache | Redis |
| Pagos | Wompi (Colombia) |

---

## Estructura del Proyecto

```
MVP/
├── .claude/                    # Configuracion para agentes IA
│   ├── CLAUDE.md               # Este archivo (indice principal)
│   ├── docs/                   # Documentacion tecnica completa
│   │   ├── 00-INDICE.md
│   │   ├── 02-arquitectura/
│   │   ├── 03-whatsapp/
│   │   ├── 04-admin/
│   │   ├── 05-seguridad/
│   │   ├── 06-operaciones/
│   │   ├── 07-testing/
│   │   ├── 08-notificaciones/
│   │   └── 09-manual-usuario/
│   ├── plans/                  # Planes de implementacion
│   │   └── PLAN-IMPLEMENTACION.md
│   └── context/                # Contexto adicional para agentes
│
├── src/                        # Codigo fuente
│   ├── MVP.AppHost/            # Orquestador .NET Aspire
│   ├── MVP.ServiceDefaults/    # Configuraciones compartidas
│   ├── api/                    # Backend .NET
│   │   ├── MVP.API/            # Controllers, Middleware
│   │   ├── MVP.Core/           # Servicios, DTOs
│   │   └── MVP.Data/           # Entity Framework
│   ├── web/                    # Frontend React
│   ├── mcp/                    # MCP Server (Node.js)
│   └── whatsapp/               # WhatsApp Service (Post-MVP)
│
├── database/                   # Scripts SQL
│
├── MVP.sln                     # Solucion Visual Studio
├── docker-compose.yml          # SQL Server + Redis
└── README.md
```

---

## Documentacion

### Arquitectura
- [Indice General](docs/00-INDICE.md)
- [Estructura del Sistema](docs/02-arquitectura/README.md)
- [Backend .NET](docs/02-arquitectura/backend.md)
- [Frontend React](docs/02-arquitectura/frontend.md)
- [MCP Server](docs/02-arquitectura/mcp.md)
- [Base de Datos](docs/02-arquitectura/database.md)
- [API OpenAPI](docs/02-arquitectura/api-openapi.md)

### Modulos
- [WhatsApp Service](docs/03-whatsapp/README.md)
- [Admin/Multi-tenant](docs/04-admin/README.md)
- [Suscripciones](docs/04-admin/suscripciones.md)
- [Sistema de Modulos](docs/04-admin/modulos.md)

### Seguridad y Operaciones
- [Seguridad y Auth](docs/05-seguridad/README.md)
- [Manejo de Errores](docs/06-operaciones/errores.md)
- [Despliegue](docs/06-operaciones/despliegue.md)
- [CI/CD](docs/06-operaciones/cicd.md)
- [Monitoreo](docs/06-operaciones/monitoreo.md)

### Otros
- [Testing](docs/07-testing/README.md)
- [Notificaciones](docs/08-notificaciones/README.md)
- [Manual de Usuario](docs/09-manual-usuario/README.md)

---

## Plan de Implementacion

Ver [PLAN-IMPLEMENTACION.md](plans/PLAN-IMPLEMENTACION.md) para la lista completa de tareas por fases.

### Fases

| # | Fase | Tareas | Estado |
|---|------|--------|--------|
| 0 | Infraestructura | 8 | Pendiente |
| 1 | Base de Datos | 12 | Pendiente |
| 2 | Backend API | 25 | Pendiente |
| 3 | Frontend | 22 | Pendiente |
| 4 | MCP Server | 10 | Pendiente |
| 5 | Integracion | 8 | Pendiente |
| 6 | Testing | 10 | Pendiente |
| 7 | DevOps | 8 | Pendiente |

---

## Instrucciones para Agentes IA

### Contexto del Proyecto

Este es un MVP de sistema SaaS multi-tenant para gestion de inventario orientado a PYMEs en Colombia (ferreterias, distribuidoras).

**Caracteristicas principales:**
- Multi-tenant con aislamiento por `tenant_id` en todas las tablas
- Tres planes de suscripcion: Basico, Pro, Enterprise
- Chat IA para vendedores (consultas de stock, precios, crear pedidos)
- Bot WhatsApp para clientes finales (Post-MVP)
- Pago contra-entrega (MVP), pagos online via Wompi (futuro)
- Facturacion electronica DIAN (futuro)

### Convenciones de Codigo

**Backend (.NET):**
- Arquitectura de 3 capas: API -> Core -> Data
- Entity Framework Database-First (scaffold desde BD)
- DTOs para comunicacion entre capas
- Servicios con interfaces para DI
- Nombres en espanol (entidades, propiedades)

**Frontend (React):**
- Feature-based folder structure
- Functional components con hooks
- React Query para server state
- Tailwind CSS para estilos
- TypeScript estricto

**Base de Datos:**
- SQL Server
- Stored Procedures para operaciones complejas
- Scripts manuales (no migraciones EF)
- Indices optimizados para multi-tenant

### Al Trabajar en Este Proyecto

1. **Antes de modificar:** Leer la documentacion relevante en `docs/`
2. **Seguir el plan:** Las tareas estan en `plans/PLAN-IMPLEMENTACION.md`
3. **Multi-tenant:** SIEMPRE incluir `tenant_id` en queries
4. **Validaciones:** Validar permisos del usuario antes de operaciones
5. **Errores:** Usar los codigos de error definidos en `docs/06-operaciones/errores.md`

### Comandos de Desarrollo

```bash
# Levantar infraestructura (SQL Server + Redis)
docker-compose up -d

# Ejecutar backend
dotnet run --project src/MVP.AppHost

# Frontend (desarrollo)
cd src/web && npm run dev

# MCP Server
cd src/mcp && npm run dev
```

---

## Estado Actual

- **Documentacion:** 90% completa
- **Codigo:** 0% (proyecto greenfield)
- **Siguiente paso:** Fase 0 - Infraestructura Base

---

*Ultima actualizacion: Enero 2025*
