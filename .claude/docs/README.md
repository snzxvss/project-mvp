# MVP - Sistema de Gestión para Negocios

**Estado:** Fase de Documentación
**Última actualización:** 5 Enero 2026

---

## Resumen del Proyecto

Sistema SaaS multi-tenant para gestión de inventario, pedidos y clientes, con asistente IA integrado y bot de WhatsApp.

### Stack Tecnológico

| Componente | Tecnología |
|------------|------------|
| **Backend API** | .NET 8, EF Core (Database-First) |
| **Frontend** | React 18, TypeScript, Tailwind CSS |
| **Base de Datos** | SQL Server |
| **Cache/Sesiones** | Redis |
| **IA** | Claude API via MCP Server |
| **WhatsApp** | Baileys (Node.js) |
| **Orquestador** | .NET Aspire |
| **Pagos** | Wompi (Colombia) |

### Características Principales

- Multi-tenant con aislamiento de datos
- Autenticación JWT + Google OAuth
- Sistema de suscripciones (Gratuito, Pro, Enterprise)
- Módulos habilitados según plan
- Bot WhatsApp para pedidos y consultas
- Chat IA para vendedores
- PWA (instalable, responsive)

---

## Estado de Documentación

### Completado

| Documento | Ruta | Descripción |
|-----------|------|-------------|
| Arquitectura General | `02-arquitectura/README.md` | Principios, estructura, puertos, flujos |
| Base de Datos | `02-arquitectura/database.md` | Esquema completo, tablas, índices |
| Frontend | `02-arquitectura/frontend.md` | Rutas, pantallas, componentes, validaciones |
| API Endpoints | `02-arquitectura/api.md` | Endpoints REST por módulo |
| Seguridad | `05-seguridad/README.md` | Auth, OAuth, RBAC, multi-tenant |
| WhatsApp | `03-whatsapp/README.md` | Flujos, comandos, pedidos, reconexión |
| MCP Server | `04-mcp/README.md` | Tools IA, integración Claude |
| Suscripciones | `06-suscripciones/README.md` | Planes, Wompi, webhooks |

### Pendiente

| Tarea | Prioridad | Notas |
|-------|-----------|-------|
| Diseño de marca | Media | Logo, colores, tipografía |
| Guía de despliegue | Alta | Docker, Azure, variables entorno |
| Manual de usuario | Baja | Por rol (owner, vendedor, etc.) |

---

## Arquitectura de Servicios

```
┌─────────────────────────────────────────────────────────────────┐
│                        .NET Aspire                              │
│                      (Orquestador)                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │  React   │  │  .NET    │  │   MCP    │  │ WhatsApp │        │
│  │  :5173   │  │  API     │  │  Server  │  │ Service  │        │
│  │          │  │  :5000   │  │  :3001   │  │  :3002   │        │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘        │
│       │             │             │             │               │
│       └─────────────┴──────┬──────┴─────────────┘               │
│                            │                                    │
│                    ┌───────┴───────┐                            │
│                    │               │                            │
│               ┌────┴────┐    ┌─────┴────┐                       │
│               │SQL Server│   │  Redis   │                       │
│               │  :1433   │   │  :6379   │                       │
│               └──────────┘   └──────────┘                       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Módulos del Sistema

| Módulo | Gratuito | Pro | Enterprise |
|--------|:--------:|:---:|:----------:|
| Inventario básico | 50 prod | Ilimitado | Ilimitado |
| Clientes | 10 | Ilimitado | Ilimitado |
| Pedidos | 20/mes | Ilimitado | Ilimitado |
| Chat IA | - | 500/mes | Ilimitado |
| WhatsApp Bot | - | 1 número | 3 números |
| Reportes | Básicos | Avanzados | Avanzados |
| Multi-sucursal | - | - | Sí |
| API acceso | - | - | Sí |
| Soporte | Email | Email+Chat | Prioritario |

---

## Flujos Principales Documentados

### 1. Autenticación
- Registro de nuevo tenant (email + verificación)
- Login con email/password
- Login/Registro con Google OAuth
- Recuperación de contraseña
- Bloqueo por intentos fallidos (5 = 15 min)

### 2. WhatsApp
- Conexión QR con Baileys
- Comandos: /menu, /productos, /stock, /pedido, /estado, /ayuda
- Flujo conversacional para crear pedidos
- Manejo de multimedia (imágenes, comprobantes)
- Reconexión automática con backoff exponencial

### 3. Pedidos
- Creación desde web (vendedor)
- Creación desde WhatsApp (cliente)
- Estados: pendiente → confirmado → completado/cancelado
- Historial y tracking

### 4. IA (MCP)
- Consultas de stock en lenguaje natural
- Resúmenes de ventas
- Recomendaciones de reposición
- Creación de órdenes de compra

---

## Esquema de Base de Datos (Resumen)

### Tablas Core
- `Tenants` - Negocios/empresas
- `Usuarios` - Usuarios por tenant
- `Productos` - Inventario
- `Categorias` - Clasificación productos
- `Clientes` - Clientes del negocio
- `Pedidos` / `PedidoItems` - Ventas

### Tablas Suscripciones
- `Planes` - Gratuito, Pro, Enterprise
- `PlanModulos` - Límites por módulo
- `Suscripciones` - Suscripción activa
- `Pagos` - Historial Wompi

### Tablas WhatsApp
- `WhatsAppSesiones` - Conexiones activas
- `WhatsAppMensajes` - Log de mensajes

### Tablas Seguridad
- `RefreshTokens` - Tokens JWT
- `SuperAdmins` - Administradores del sistema

---

## Pantallas Frontend (Resumen)

### Públicas
- `/login` - Inicio sesión (email + Google)
- `/registro` - Crear cuenta
- `/recuperar-password` - Solicitar reset
- `/verificar-email/:token` - Confirmar email

### App (Autenticadas)
- `/` - Dashboard con KPIs
- `/productos` - CRUD inventario
- `/pedidos` - Gestión pedidos
- `/clientes` - Gestión clientes
- `/chat` - Chat con IA
- `/reportes/*` - Reportes varios
- `/configuracion/*` - Perfil, usuarios, WhatsApp, suscripción

### Super Admin
- `/admin` - Panel administración
- `/admin/tenants` - Gestión tenants
- `/admin/planes` - Gestión planes

---

## Próximos Pasos

1. **Diseño de Marca** (pendiente)
   - [ ] Nombre definitivo del producto
   - [ ] Logo
   - [ ] Paleta de colores
   - [ ] Tipografía
   - [ ] Favicon / iconos PWA

2. **Implementación**
   - [ ] Setup inicial del proyecto
   - [ ] Base de datos (scripts SQL)
   - [ ] API .NET Core
   - [ ] Frontend React
   - [ ] MCP Server
   - [ ] WhatsApp Service
   - [ ] Integración Wompi

3. **Despliegue**
   - [ ] Dockerfile por servicio
   - [ ] docker-compose.yml
   - [ ] Configuración Azure/AWS
   - [ ] CI/CD pipeline

---

## Contacto

**Proyecto:** MVP
**Director:** Julio
**Estado:** Documentación completada, pendiente diseño de marca e implementación
