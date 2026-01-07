# Plan de Implementacion MVP

**Proyecto:** Sistema de gestion de inventario multi-tenant con IA
**Stack:** .NET 8 + React + Node.js + SQL Server + Redis
**Orquestador:** .NET Aspire

---

## Resumen de Fases

| Fase | Nombre | Tareas | Estado |
|------|--------|--------|--------|
| 0 | Infraestructura | 11 | ✅ Completada |
| 1 | Base de Datos | 14 | ✅ Completada |
| 2 | Backend API | 25 | ✅ Completada (24/25) |
| 3 | Frontend Web | 22 | 🔄 En progreso (20/22) |
| 4 | MCP Server | 10 | ⏳ Pendiente |
| 5 | Integracion | 8 | ⏳ Pendiente |
| 6 | Testing | 10 | ⏳ Pendiente |
| 7 | DevOps | 8 | ⏳ Pendiente |

**Progreso:** 69/108 tareas completadas (64%)

---

# FASE 0: Infraestructura Base ✅ COMPLETADA

## 0.1 Configuracion del Proyecto

- [x] **0.1.1** Crear archivo `MVP.sln` con estructura de proyectos
- [x] **0.1.2** Crear `docker-compose.yml` (Redis - SQL Server es local)
- [x] **0.1.3** Crear `docker-compose.override.yml` para desarrollo
- [x] **0.1.4** Crear `.env.example` con variables de entorno
- [x] **0.1.5** Crear `.gitignore` completo para .NET/Node/React
- [x] **0.1.6** Crear `README.md` del proyecto (instrucciones de setup)

## 0.2 Aspire Host

- [x] **0.2.1** Crear proyecto `MVP.AppHost` (.NET Aspire)
- [x] **0.2.2** Configurar orquestacion de servicios (API, Web, MCP, WA)

## 0.3 Scripts de Instalacion (adicionales)

- [x] **0.3.1** Crear `scripts/install-docker.ps1` - Instalador de Docker Desktop
- [x] **0.3.2** Crear `scripts/setup.ps1` - Setup completo del proyecto
- [x] **0.3.3** Crear `database/config.ps1` - Configuracion de BD local

---

# FASE 1: Base de Datos ✅ COMPLETADA

## 1.1 Scripts de Creacion

- [x] **1.1.1** Crear script `01-create-database.sql`
- [x] **1.1.2** Crear script `02-tables-system.sql` (Tenants, Roles, Usuarios)
- [x] **1.1.3** Crear script `03-tables-business.sql` (Productos, Categorias, Clientes, Pedidos)
- [x] **1.1.4** Crear script `04-tables-audit.sql` (AuditLog, Alertas, Conversaciones)
- [x] **1.1.5** Crear script `05-indexes.sql` (Indices de performance)
- [x] **1.1.6** Crear script `06-fulltext.sql` (Busqueda de texto - opcional, requiere componente)

## 1.2 Stored Procedures

- [x] **1.2.1** Crear SP `sp_BuscarProductos`
- [x] **1.2.2** Crear SP `sp_ActualizarStockProducto` (reemplaza sp_RegistrarEntrada/Salida)
- [x] **1.2.3** Crear SP `sp_CrearPedido`
- [x] **1.2.4** Crear SP `sp_ProductosRecurrentesCliente`
- [x] **1.2.5** Crear SP `sp_GenerarNumeroPedido`
- [x] **1.2.6** Crear SP `sp_DashboardResumen` (adicional)

## 1.3 Datos Iniciales

- [x] **1.3.1** Crear script `07-seed-roles.sql` (Planes, Modulos, SuperAdmin)
- [x] **1.3.2** Crear script `08-seed-demo-tenant.sql` (Tenant DEMO con suscripcion Pro)
- [x] **1.3.3** Crear script `09-seed-demo-data.sql` (6 categorias, 32 productos, 8 clientes)

## 1.4 Instalador (adicional)

- [x] **1.4.1** Crear `database/install-database.ps1` - Script instalador automatico
- [x] **1.4.2** Crear `database/config.ps1` - Configuracion de servidor local

---

# FASE 2: Backend API (.NET 8) ✅ COMPLETADA

## 2.1 Proyecto MVP.Data (Capa de Datos)

- [x] **2.1.1** Crear proyecto `MVP.Data` (Class Library)
- [x] **2.1.2** Instalar paquetes: EF Core, SQL Server provider
- [x] **2.1.3** Ejecutar scaffold desde BD existente (33 entidades generadas)
- [x] **2.1.4** Configurar `MVPContext` con multi-tenant filter
- [x] **2.1.5** Crear extension methods para paginacion

## 2.2 Proyecto MVP.Core (Logica de Negocio)

- [x] **2.2.1** Crear proyecto `MVP.Core` (Class Library)
- [x] **2.2.2** Crear DTOs para cada entidad (8 carpetas: Auth, Bodegas, Categorias, Clientes, Common, Dashboard, Movimientos, Pedidos, Productos, Tenants, Usuarios)
- [x] **2.2.3** Crear interfaces de servicios (`IProductoService`, etc.)
- [x] **2.2.4** Implementar `ProductoService`
- [x] **2.2.5** Implementar `CategoriaService`
- [x] **2.2.6** Implementar `ClienteService`
- [x] **2.2.7** Implementar `PedidoService`
- [x] **2.2.8** Implementar `MovimientoService`
- [x] **2.2.9** Implementar `DashboardService` (reemplaza AlertaService)
- [x] **2.2.10** Implementar `UsuarioService`
- [ ] **2.2.11** Implementar `TenantService` (opcional - funcionalidad básica cubierta)

## 2.3 Proyecto MVP.API (Controllers)

- [x] **2.3.1** Crear proyecto `MVP.API` (Web API)
- [x] **2.3.2** Configurar `Program.cs` con DI, CORS, Swagger
- [x] **2.3.3** Crear middleware `TenantMiddleware`
- [x] **2.3.4** Crear middleware `ExceptionMiddleware`
- [x] **2.3.5** Implementar `AuthController` (login, register, refresh, google, validar)
- [x] **2.3.6** Implementar `ProductosController`
- [x] **2.3.7** Implementar `CategoriasController`
- [x] **2.3.8** Implementar `ClientesController`
- [x] **2.3.9** Implementar `PedidosController`
- [x] **2.3.10** Implementar `MovimientosController`
- [x] **2.3.11** Implementar `AlertasController` (incluido en DashboardController)
- [x] **2.3.12** Implementar `UsuariosController`
- [x] **2.3.13** Implementar `DashboardController`

## 2.4 Autenticacion y Seguridad

- [x] **2.4.1** Configurar JWT Bearer authentication
- [x] **2.4.2** Implementar Google OAuth integration (stub - requiere config Google)
- [x] **2.4.3** Crear `[Authorize]` policies por rol (AdminOnly, VendedorOrAdmin)
- [x] **2.4.4** Implementar password hashing (BCrypt)

---

# FASE 3: Frontend Web (React + Vite) 🔄 EN PROGRESO

## 3.1 Setup Inicial

- [x] **3.1.1** Crear proyecto Vite + React + TypeScript
- [x] **3.1.2** Configurar Tailwind CSS
- [x] **3.1.3** Configurar estructura de carpetas (features, components, hooks)
- [x] **3.1.4** Configurar React Router
- [x] **3.1.5** Configurar Axios con interceptors
- [x] **3.1.6** Configurar React Query

## 3.2 Autenticacion

- [x] **3.2.1** Crear `AuthContext` y `useAuth` hook
- [x] **3.2.2** Crear pagina `Login`
- [x] **3.2.3** Crear pagina `Register`
- [ ] **3.2.4** Implementar Google OAuth button
- [x] **3.2.5** Crear `ProtectedRoute` component
- [x] **3.2.6** Implementar refresh token flow

## 3.3 Layout y Navegacion

- [x] **3.3.1** Crear `MainLayout` con sidebar
- [x] **3.3.2** Crear `Sidebar` component responsive
- [x] **3.3.3** Crear `Header` con usuario y notificaciones
- [ ] **3.3.4** Crear `Breadcrumb` component

## 3.4 Modulo Dashboard

- [x] **3.4.1** Crear pagina `Dashboard`
- [x] **3.4.2** Crear widget `VentasHoy`
- [x] **3.4.3** Crear widget `AlertasStock`
- [x] **3.4.4** Crear widget `PedidosPendientes`
- [x] **3.4.5** Crear widget `ProductosMasVendidos`

## 3.5 Modulo Inventario

- [x] **3.5.1** Crear pagina `ProductosList`
- [x] **3.5.2** Crear pagina `ProductoForm` (crear/editar)
- [x] **3.5.3** Crear pagina `CategoriasList`
- [x] **3.5.4** Crear pagina `MovimientosList`
- [x] **3.5.5** Crear modal `RegistrarEntrada` (integrado en MovimientosPage)
- [x] **3.5.6** Crear modal `RegistrarSalida` (integrado en MovimientosPage)
- [x] **3.5.7** Crear modal `AjusteInventario` (integrado en MovimientosPage)

## 3.6 Modulo Clientes

- [x] **3.6.1** Crear pagina `ClientesList`
- [x] **3.6.2** Crear pagina `ClienteForm`
- [ ] **3.6.3** Crear pagina `ClienteDetalle` (historial) - pendiente

## 3.7 Modulo Pedidos

- [x] **3.7.1** Crear pagina `PedidosList`
- [x] **3.7.2** Crear pagina `PedidoForm` (nuevo pedido)
- [x] **3.7.3** Crear pagina `PedidoDetalle`
- [x] **3.7.4** Implementar cambio de estado de pedido

## 3.8 Modulo Chat IA

- [ ] **3.8.1** Crear componente `ChatWindow`
- [ ] **3.8.2** Crear componente `MessageBubble`
- [ ] **3.8.3** Implementar conexion con MCP via API
- [ ] **3.8.4** Crear sidebar de chat persistente

---

# FASE 4: MCP Server (Node.js)

## 4.1 Setup

- [ ] **4.1.1** Crear proyecto Node.js + TypeScript
- [ ] **4.1.2** Configurar Express server
- [ ] **4.1.3** Configurar conexion a API .NET
- [ ] **4.1.4** Configurar cliente Claude API

## 4.2 Tools MCP

- [ ] **4.2.1** Implementar tool `buscar_productos`
- [ ] **4.2.2** Implementar tool `consultar_stock`
- [ ] **4.2.3** Implementar tool `consultar_precio`
- [ ] **4.2.4** Implementar tool `crear_pedido`
- [ ] **4.2.5** Implementar tool `buscar_cliente`
- [ ] **4.2.6** Implementar tool `historial_cliente`

## 4.3 Endpoints

- [ ] **4.3.1** Crear endpoint `POST /chat` (procesar mensaje)
- [ ] **4.3.2** Crear endpoint `GET /sessions/:id` (historial)
- [ ] **4.3.3** Crear middleware de autenticacion (validar JWT)

---

# FASE 5: Integracion

## 5.1 .NET Aspire

- [ ] **5.1.1** Configurar `Program.cs` de AppHost con todos los servicios
- [ ] **5.1.2** Configurar service discovery
- [ ] **5.1.3** Configurar health checks
- [ ] **5.1.4** Probar orquestacion completa

## 5.2 Comunicacion entre Servicios

- [ ] **5.2.1** Configurar API -> Redis (cache)
- [ ] **5.2.2** Configurar MCP -> API (HTTP client)
- [ ] **5.2.3** Configurar Frontend -> API (proxy en desarrollo)
- [ ] **5.2.4** Probar flujo completo de chat IA

---

# FASE 6: Testing

## 6.1 Tests Unitarios Backend

- [ ] **6.1.1** Configurar xUnit + Moq
- [ ] **6.1.2** Tests para `ProductoService`
- [ ] **6.1.3** Tests para `PedidoService`
- [ ] **6.1.4** Tests para `MovimientoService`

## 6.2 Tests Unitarios Frontend

- [ ] **6.2.1** Configurar Vitest + Testing Library
- [ ] **6.2.2** Tests para componentes de formulario
- [ ] **6.2.3** Tests para hooks personalizados

## 6.3 Tests de Integracion

- [ ] **6.3.1** Configurar TestContainers para SQL Server
- [ ] **6.3.2** Tests de endpoints API
- [ ] **6.3.3** Tests de flujos de pedido

---

# FASE 7: DevOps

## 7.1 CI/CD

- [ ] **7.1.1** Crear workflow `ci.yml` (build + test)
- [ ] **7.1.2** Crear workflow `deploy-staging.yml`
- [ ] **7.1.3** Crear workflow `deploy-prod.yml`

## 7.2 Containerizacion

- [ ] **7.2.1** Crear `Dockerfile` para API
- [ ] **7.2.2** Crear `Dockerfile` para Web
- [ ] **7.2.3** Crear `Dockerfile` para MCP
- [ ] **7.2.4** Crear `docker-compose.prod.yml`

## 7.3 Configuracion

- [ ] **7.3.1** Documentar variables de entorno por ambiente

---

# Dependencias entre Fases

```
FASE 0 ──────────────────────────────────────────────────────────────►
         │
         ▼
FASE 1 (BD) ─────────────────────────────────────────────────────────►
              │
              ├─────────────────────┐
              ▼                     ▼
FASE 2 (API) ───────►  FASE 3 (Frontend) ────────────────────────────►
              │                     │
              ▼                     │
FASE 4 (MCP) ───────────────────────┼────────────────────────────────►
                                    │
                                    ▼
                        FASE 5 (Integracion) ────────────────────────►
                                              │
                                              ▼
                                    FASE 6 (Testing) ────────────────►
                                                      │
                                                      ▼
                                              FASE 7 (DevOps) ───────►
```

---

# Estimacion de Esfuerzo

| Fase | Complejidad | Tareas |
|------|-------------|--------|
| 0 - Infraestructura | Baja | 8 |
| 1 - Base de Datos | Media | 12 |
| 2 - Backend API | Alta | 25 |
| 3 - Frontend | Alta | 22 |
| 4 - MCP Server | Media | 10 |
| 5 - Integracion | Media | 8 |
| 6 - Testing | Media | 10 |
| 7 - DevOps | Baja | 8 |

---

# Criterios de Aceptacion por Fase

## Fase 0 Completada Cuando:
- `docker-compose up` levanta SQL Server y Redis
- Proyecto abre en Visual Studio sin errores

## Fase 1 Completada Cuando:
- BD creada con todas las tablas
- SPs ejecutan sin errores
- Datos demo insertados

## Fase 2 Completada Cuando:
- Swagger muestra todos los endpoints
- Login/Register funcionan
- CRUD de productos funciona
- Multi-tenant aislado correctamente

## Fase 3 Completada Cuando:
- Login funciona con JWT
- Dashboard muestra datos reales
- CRUD de productos desde UI
- Crear pedido desde UI

## Fase 4 Completada Cuando:
- Chat responde consultas de stock
- Chat puede crear pedidos

## Fase 5 Completada Cuando:
- F5 en AppHost levanta todo
- Dashboard Aspire muestra servicios
- Flujo completo funciona end-to-end

## Fase 6 Completada Cuando:
- Tests pasan en CI
- Coverage > 70% en servicios core

## Fase 7 Completada Cuando:
- Push a main dispara CI
- Deploy a staging automatico
- Imagenes Docker construyen correctamente

---

*Plan creado: Enero 2025*
*Version: 1.0*
