# Base de Datos

## Enfoque

- **SQL Server** como base de datos principal
- **Scripts manuales** para crear/modificar esquema
- **EF Core scaffold** genera entidades automaticamente
- **Sin migraciones** - tu controlas el esquema

## Diagrama ER

```
SISTEMA (Super Admin)
┌──────────┐    ┌──────────────┐    ┌─────────────┐
│  Planes  │───<│ PlanModulos  │>───│   Modulos   │
└──────────┘    └──────────────┘    └─────────────┘
     │
     ▼
┌──────────────┐    ┌──────────┐    ┌───────────────┐
│Suscripciones │>───│ Tenants  │───<│ TenantModulos │
└──────────────┘    └──────────┘    └───────────────┘
     │                   │
     ▼                   │
┌──────────┐             │ tenant_id en todas las tablas
│  Pagos   │             ▼
└──────────┘
                NEGOCIO (Por Tenant)
┌──────────┐    ┌──────────┐    ┌────────────┐
│Categorias│───<│Productos │───<│Movimientos │
└──────────┘    └──────────┘    └────────────┘
                     │               │
                     │               ▼
                     │          ┌──────────┐
                     │          │ Bodegas  │ (Enterprise)
                     │          └──────────┘
                     ▼
┌──────────┐    ┌──────────┐    ┌────────────┐
│ Clientes │───<│ Pedidos  │───<│PedidoItems │
└──────────┘    └──────────┘    └────────────┘
     │
     ▼
┌────────────────────┐    ┌────────────────────┐
│WhatsAppConversacion│───<│  WhatsAppMensajes  │
└────────────────────┘    └────────────────────┘
```

---

## Scripts SQL - SISTEMA

### 001-tenants.sql

```sql
CREATE TABLE Tenants (
    Id INT PRIMARY KEY IDENTITY,
    Codigo VARCHAR(50) NOT NULL UNIQUE,
    Nombre VARCHAR(200) NOT NULL,
    NIT VARCHAR(20),                      -- Documento tributario
    Telefono VARCHAR(50),
    Email VARCHAR(200),
    Direccion VARCHAR(500),
    Logo VARCHAR(500),                    -- URL de imagen
    Estado VARCHAR(20) DEFAULT 'activo',  -- activo, suspendido, cancelado
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME
);

CREATE INDEX IX_Tenants_Estado ON Tenants(Estado);
```

### 002-usuarios.sql

```sql
CREATE TABLE Usuarios (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Email VARCHAR(200) NOT NULL,
    PasswordHash VARCHAR(500) NOT NULL,
    Nombre VARCHAR(200) NOT NULL,
    Telefono VARCHAR(50),
    Avatar VARCHAR(500),                  -- URL de imagen
    Rol VARCHAR(50) NOT NULL,             -- admin, vendedor, bodeguero, visualizador
    Estado VARCHAR(20) DEFAULT 'activo',  -- activo, inactivo, bloqueado
    EmailVerificado BIT DEFAULT 0,
    ResetPasswordToken VARCHAR(200),
    ResetPasswordExpira DATETIME,
    IntentosFallidos INT DEFAULT 0,       -- Para bloqueo por intentos
    BloqueadoHasta DATETIME,              -- NULL = no bloqueado
    ProviderAuth VARCHAR(20),             -- NULL=email, 'google', 'microsoft'
    ProviderUserId VARCHAR(200),          -- ID unico del provider OAuth
    UltimoAcceso DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME,
    UNIQUE (TenantId, Email)
);

CREATE INDEX IX_Usuarios_Tenant ON Usuarios(TenantId);
CREATE INDEX IX_Usuarios_Email ON Usuarios(Email);
CREATE INDEX IX_Usuarios_Provider ON Usuarios(ProviderAuth, ProviderUserId);

-- Refresh tokens para JWT
CREATE TABLE RefreshTokens (
    Id INT PRIMARY KEY IDENTITY,
    UsuarioId INT NOT NULL REFERENCES Usuarios(Id) ON DELETE CASCADE,
    Token VARCHAR(500) NOT NULL UNIQUE,
    Expira DATETIME NOT NULL,
    Revocado BIT DEFAULT 0,
    CreadoEn DATETIME DEFAULT GETDATE(),
    CreadoDesdeIP VARCHAR(50),
    ReemplazadoPor VARCHAR(500)           -- Si fue rotado, el nuevo token
);

CREATE INDEX IX_RefreshTokens_Usuario ON RefreshTokens(UsuarioId);
CREATE INDEX IX_RefreshTokens_Token ON RefreshTokens(Token);
```

---

## Scripts SQL - NEGOCIO

### 003-categorias.sql

```sql
CREATE TABLE Categorias (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Codigo VARCHAR(20),
    Nombre VARCHAR(100) NOT NULL,
    Descripcion VARCHAR(500),
    Orden INT DEFAULT 0,                  -- Para ordenamiento en UI
    Estado VARCHAR(20) DEFAULT 'activo',
    CreadoEn DATETIME DEFAULT GETDATE(),
    UNIQUE (TenantId, Nombre)
);

CREATE INDEX IX_Categorias_Tenant ON Categorias(TenantId);
```

### 004-productos.sql

```sql
CREATE TABLE Productos (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    CategoriaId INT REFERENCES Categorias(Id),
    Codigo VARCHAR(50) NOT NULL,          -- Codigo interno (editable)
    CodigoBarras VARCHAR(50),             -- EAN-13, UPC, etc. (escaner)
    CodigoQR VARCHAR(100),                -- Generado: {TenantCodigo}-{ProductoId}-{Hash}
    Nombre VARCHAR(200) NOT NULL,
    Descripcion VARCHAR(1000),
    Marca VARCHAR(100),
    Imagen VARCHAR(500),                  -- URL de imagen
    UnidadMedida VARCHAR(20) DEFAULT 'unidad',  -- unidad, kg, litro, metro
    PrecioCosto DECIMAL(18,2) DEFAULT 0,
    PrecioVenta DECIMAL(18,2) DEFAULT 0,
    PorcentajeIVA DECIMAL(5,2) DEFAULT 19.00,  -- 19%, 5%, 0% (Colombia)
    StockActual DECIMAL(18,3) DEFAULT 0,
    StockMinimo DECIMAL(18,3) DEFAULT 0,
    Estado VARCHAR(20) DEFAULT 'activo',  -- activo, inactivo, descontinuado
    CreadoPor INT REFERENCES Usuarios(Id),
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME,
    UNIQUE (TenantId, Codigo)
);

CREATE INDEX IX_Productos_Tenant ON Productos(TenantId);
CREATE INDEX IX_Productos_Categoria ON Productos(CategoriaId);
CREATE INDEX IX_Productos_Nombre ON Productos(TenantId, Nombre);
CREATE INDEX IX_Productos_CodigoBarras ON Productos(TenantId, CodigoBarras);
CREATE INDEX IX_Productos_CodigoQR ON Productos(CodigoQR);
CREATE INDEX IX_Productos_StockBajo ON Productos(TenantId, StockActual, StockMinimo);
```

**Nota sobre CodigoQR:** El backend genera automaticamente un codigo unico cuando se crea el producto:
```
Formato: {TenantCodigo}-{ProductoId}-{Hash4chars}
Ejemplo: FERRET001-1523-A7F2
```
Este codigo se usa para generar QR/codigo de barras dinamicamente en el frontend o reportes.

### 005-clientes.sql

```sql
CREATE TABLE Clientes (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    TipoDocumento VARCHAR(10),            -- CC, NIT, CE, PAS, TI
    Documento VARCHAR(50),
    Nombre VARCHAR(200) NOT NULL,
    Telefono VARCHAR(50),
    Whatsapp VARCHAR(50),
    Email VARCHAR(200),
    Direccion VARCHAR(500),
    TipoCliente VARCHAR(50) DEFAULT 'regular',  -- regular, mayorista, vip
    LimiteCredito DECIMAL(18,2) DEFAULT 0,
    SaldoPendiente DECIMAL(18,2) DEFAULT 0,
    Notas VARCHAR(1000),
    Estado VARCHAR(20) DEFAULT 'activo',
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME
);

-- Indice unico condicional (solo si Documento no es NULL)
CREATE UNIQUE INDEX IX_Clientes_Documento
    ON Clientes(TenantId, Documento)
    WHERE Documento IS NOT NULL;

CREATE INDEX IX_Clientes_Tenant ON Clientes(TenantId);
CREATE INDEX IX_Clientes_Whatsapp ON Clientes(TenantId, Whatsapp);
CREATE INDEX IX_Clientes_Nombre ON Clientes(TenantId, Nombre);
```

### 006-pedidos.sql

```sql
CREATE TABLE Pedidos (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    ClienteId INT NOT NULL REFERENCES Clientes(Id),
    Numero VARCHAR(20) NOT NULL,          -- PED-2025-00001
    Estado VARCHAR(30) DEFAULT 'pendiente',  -- pendiente, confirmado, despachado, entregado, cancelado
    Canal VARCHAR(20) DEFAULT 'web',      -- web, whatsapp, telefono, presencial

    -- Totales
    Subtotal DECIMAL(18,2) DEFAULT 0,
    DescuentoPorcentaje DECIMAL(5,2) DEFAULT 0,
    DescuentoMonto DECIMAL(18,2) DEFAULT 0,
    IVA DECIMAL(18,2) DEFAULT 0,
    Total DECIMAL(18,2) DEFAULT 0,

    -- Pago
    MetodoPago VARCHAR(30),               -- efectivo, tarjeta, transferencia, credito
    EstadoPago VARCHAR(20) DEFAULT 'pendiente',  -- pendiente, pagado, parcial
    MontoPagado DECIMAL(18,2) DEFAULT 0,

    -- Entrega
    DireccionEntrega VARCHAR(500),
    FechaEntregaEstimada DATE,
    FechaEntregaReal DATETIME,

    -- Metadata
    Notas VARCHAR(1000),
    MotivoCancelacion VARCHAR(500),
    CreadoPor INT REFERENCES Usuarios(Id),
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoPor INT REFERENCES Usuarios(Id),
    ActualizadoEn DATETIME,
    UNIQUE (TenantId, Numero)
);

CREATE TABLE PedidoItems (
    Id BIGINT PRIMARY KEY IDENTITY,
    PedidoId BIGINT NOT NULL REFERENCES Pedidos(Id) ON DELETE CASCADE,
    ProductoId INT NOT NULL REFERENCES Productos(Id),
    Cantidad DECIMAL(18,3) NOT NULL,
    PrecioUnitario DECIMAL(18,2) NOT NULL,
    PorcentajeIVA DECIMAL(5,2) DEFAULT 19.00,
    DescuentoPorcentaje DECIMAL(5,2) DEFAULT 0,
    Subtotal DECIMAL(18,2) NOT NULL,      -- (Cantidad * PrecioUnitario) - Descuento
    IVA DECIMAL(18,2) DEFAULT 0,
    Total DECIMAL(18,2) NOT NULL,
    Notas VARCHAR(500),                   -- Especificaciones del item
    Despachado BIT DEFAULT 0,
    BodegaId INT,                         -- De cual bodega se despacha (Enterprise)
    DespachadorPor INT REFERENCES Usuarios(Id),
    DespachadoEn DATETIME
);

CREATE INDEX IX_Pedidos_Tenant ON Pedidos(TenantId);
CREATE INDEX IX_Pedidos_Estado ON Pedidos(TenantId, Estado);
CREATE INDEX IX_Pedidos_Cliente ON Pedidos(ClienteId);
CREATE INDEX IX_Pedidos_Fecha ON Pedidos(TenantId, CreadoEn);
CREATE INDEX IX_PedidoItems_Pedido ON PedidoItems(PedidoId);
CREATE INDEX IX_PedidoItems_Producto ON PedidoItems(ProductoId);
```

### 007-movimientos.sql

```sql
CREATE TABLE Movimientos (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    ProductoId INT NOT NULL REFERENCES Productos(Id),
    BodegaId INT,                         -- NULL = bodega principal (Enterprise)
    Tipo VARCHAR(20) NOT NULL,            -- entrada, salida
    Subtipo VARCHAR(30) NOT NULL,         -- compra, venta, ajuste_positivo, ajuste_negativo, devolucion, transferencia
    Cantidad DECIMAL(18,3) NOT NULL,
    StockAnterior DECIMAL(18,3) NOT NULL,
    StockNuevo DECIMAL(18,3) NOT NULL,
    CostoUnitario DECIMAL(18,2),          -- Para valorizar inventario
    PedidoId BIGINT REFERENCES Pedidos(Id),
    NumeroDocumento VARCHAR(50),          -- Factura, remision, etc.
    Lote VARCHAR(50),                     -- Para trazabilidad
    Notas VARCHAR(500),
    CreadoPor INT REFERENCES Usuarios(Id),
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_Movimientos_Tenant ON Movimientos(TenantId);
CREATE INDEX IX_Movimientos_Producto ON Movimientos(ProductoId, CreadoEn);
CREATE INDEX IX_Movimientos_Fecha ON Movimientos(TenantId, CreadoEn);
CREATE INDEX IX_Movimientos_Bodega ON Movimientos(BodegaId);
CREATE INDEX IX_Movimientos_Pedido ON Movimientos(PedidoId);
```

---

## Scripts SQL - MULTI-BODEGA (Enterprise)

### 008-bodegas.sql

```sql
CREATE TABLE Bodegas (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Codigo VARCHAR(20) NOT NULL,
    Nombre VARCHAR(100) NOT NULL,
    Direccion VARCHAR(500),
    Telefono VARCHAR(50),
    Responsable VARCHAR(200),
    EsPrincipal BIT DEFAULT 0,            -- Solo una puede ser principal
    Estado VARCHAR(20) DEFAULT 'activo',
    CreadoEn DATETIME DEFAULT GETDATE(),
    UNIQUE (TenantId, Codigo)
);

CREATE TABLE ProductoBodegas (
    Id INT PRIMARY KEY IDENTITY,
    ProductoId INT NOT NULL REFERENCES Productos(Id) ON DELETE CASCADE,
    BodegaId INT NOT NULL REFERENCES Bodegas(Id) ON DELETE CASCADE,
    Stock DECIMAL(18,3) DEFAULT 0,
    StockMinimo DECIMAL(18,3) DEFAULT 0,
    Ubicacion VARCHAR(50),                -- A1-B2, Pasillo 3, etc.
    UNIQUE(ProductoId, BodegaId)
);

-- Transferencias entre bodegas
CREATE TABLE Transferencias (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    BodegaOrigenId INT NOT NULL REFERENCES Bodegas(Id),
    BodegaDestinoId INT NOT NULL REFERENCES Bodegas(Id),
    Estado VARCHAR(20) DEFAULT 'pendiente',  -- pendiente, en_transito, completada, cancelada
    Notas VARCHAR(500),
    CreadoPor INT REFERENCES Usuarios(Id),
    CreadoEn DATETIME DEFAULT GETDATE(),
    CompletadoEn DATETIME
);

CREATE TABLE TransferenciaItems (
    Id BIGINT PRIMARY KEY IDENTITY,
    TransferenciaId BIGINT NOT NULL REFERENCES Transferencias(Id) ON DELETE CASCADE,
    ProductoId INT NOT NULL REFERENCES Productos(Id),
    CantidadSolicitada DECIMAL(18,3) NOT NULL,
    CantidadRecibida DECIMAL(18,3),       -- Puede diferir si hay merma
    Notas VARCHAR(200)
);

CREATE INDEX IX_Bodegas_Tenant ON Bodegas(TenantId);
CREATE INDEX IX_ProductoBodegas_Producto ON ProductoBodegas(ProductoId);
CREATE INDEX IX_ProductoBodegas_Bodega ON ProductoBodegas(BodegaId);
CREATE INDEX IX_Transferencias_Tenant ON Transferencias(TenantId);
```

---

## Scripts SQL - SUSCRIPCIONES Y PAGOS

### 009-planes-suscripciones.sql

```sql
-- Planes disponibles
CREATE TABLE Planes (
    Id INT PRIMARY KEY IDENTITY,
    Codigo VARCHAR(20) NOT NULL UNIQUE,   -- gratuito, pro, enterprise
    Nombre VARCHAR(100) NOT NULL,
    Descripcion VARCHAR(500),
    Precio DECIMAL(18,2) NOT NULL,
    PrecioAnual DECIMAL(18,2),            -- Descuento por pago anual
    MaxUsuarios INT,                      -- NULL = ilimitado
    MaxProductos INT,                     -- NULL = ilimitado
    Orden INT DEFAULT 0,                  -- Para mostrar en UI
    Activo BIT DEFAULT 1,
    CreadoEn DATETIME DEFAULT GETDATE()
);

-- Modulos del sistema
CREATE TABLE Modulos (
    Id INT PRIMARY KEY IDENTITY,
    Codigo VARCHAR(50) NOT NULL UNIQUE,   -- inventario, ia_asistente, whatsapp, etc.
    Nombre VARCHAR(100) NOT NULL,
    Descripcion VARCHAR(500),
    Icono VARCHAR(50),                    -- nombre de icono para UI
    RequiereConfiguracion BIT DEFAULT 0,  -- Si necesita setup adicional
    Orden INT DEFAULT 0,
    Activo BIT DEFAULT 1,
    CreadoEn DATETIME DEFAULT GETDATE()
);

-- Modulos incluidos en cada plan
CREATE TABLE PlanModulos (
    Id INT PRIMARY KEY IDENTITY,
    PlanId INT NOT NULL REFERENCES Planes(Id) ON DELETE CASCADE,
    ModuloId INT NOT NULL REFERENCES Modulos(Id) ON DELETE CASCADE,
    UNIQUE(PlanId, ModuloId)
);

-- Suscripciones de tenants
CREATE TABLE Suscripciones (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    PlanId INT NOT NULL REFERENCES Planes(Id),
    Estado VARCHAR(20) DEFAULT 'activa',  -- activa, suspendida, cancelada, vencida
    PeriodoFacturacion VARCHAR(20) DEFAULT 'mensual',  -- mensual, anual
    FechaInicio DATE NOT NULL,
    FechaFin DATE,                        -- NULL si es recurrente activa
    FechaProximoCobro DATE,
    DescuentoPorcentaje DECIMAL(5,2) DEFAULT 0,
    WompiSubscriptionId VARCHAR(100),
    CanceladoEn DATETIME,
    MotivoCancelacion VARCHAR(500),
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME
);

-- Historial de pagos
CREATE TABLE Pagos (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    SuscripcionId INT REFERENCES Suscripciones(Id),
    Monto DECIMAL(18,2) NOT NULL,
    Moneda VARCHAR(3) DEFAULT 'COP',
    Concepto VARCHAR(200),
    Estado VARCHAR(20),                   -- pendiente, exitoso, fallido, reembolsado
    MetodoPago VARCHAR(50),               -- tarjeta, pse, efectivo
    WompiTransactionId VARCHAR(100),
    WompiReference VARCHAR(100),
    ComisionPasarela DECIMAL(18,2),       -- Lo que cobra Wompi
    ErrorMensaje VARCHAR(500),            -- Si fallo, el mensaje
    FechaPago DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE()
);

-- Metodos de pago guardados
CREATE TABLE MetodosPago (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Tipo VARCHAR(20),                     -- tarjeta, pse
    Alias VARCHAR(50),                    -- "Mi Visa personal"
    Ultimos4 VARCHAR(4),
    Marca VARCHAR(20),                    -- visa, mastercard, amex
    FechaExpiracion VARCHAR(7),           -- MM/YYYY
    WompiSourceId VARCHAR(100),
    Predeterminado BIT DEFAULT 0,
    Estado VARCHAR(20) DEFAULT 'activo',
    CreadoEn DATETIME DEFAULT GETDATE()
);

-- Configuracion de modulo por tenant
CREATE TABLE TenantModulos (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    ModuloId INT NOT NULL REFERENCES Modulos(Id),
    Habilitado BIT DEFAULT 1,
    Configuracion NVARCHAR(MAX),          -- JSON con config especifica
    FechaActivacion DATETIME,
    UNIQUE(TenantId, ModuloId)
);

CREATE INDEX IX_Suscripciones_Tenant ON Suscripciones(TenantId);
CREATE INDEX IX_Suscripciones_Estado ON Suscripciones(Estado);
CREATE INDEX IX_Pagos_Tenant ON Pagos(TenantId, CreadoEn);
CREATE INDEX IX_Pagos_Wompi ON Pagos(WompiTransactionId);
CREATE INDEX IX_MetodosPago_Tenant ON MetodosPago(TenantId);
CREATE INDEX IX_TenantModulos_Tenant ON TenantModulos(TenantId);
```

---

## Scripts SQL - WHATSAPP

### 010-whatsapp.sql

```sql
-- Pool de proxies (Super Admin)
CREATE TABLE ProxyPool (
    Id INT PRIMARY KEY IDENTITY,
    Url VARCHAR(200) NOT NULL,            -- socks5://user:pass@ip:port
    Proveedor VARCHAR(50),                -- IPRoyal, Webshare, etc.
    Region VARCHAR(50),                   -- Colombia, LATAM, USA
    Estado VARCHAR(20) DEFAULT 'disponible',  -- disponible, en_uso, error, mantenimiento
    TenantAsignado INT REFERENCES Tenants(Id),
    Latencia INT,                         -- ms promedio
    UltimoUso DATETIME,
    UltimaValidacion DATETIME,
    Errores INT DEFAULT 0,
    Activo BIT DEFAULT 1,
    CreadoEn DATETIME DEFAULT GETDATE()
);

-- Sesiones de WhatsApp por tenant
CREATE TABLE WhatsAppSesiones (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Numero VARCHAR(20) NOT NULL,          -- +57 300 111 2222
    NombrePerfil VARCHAR(200),
    Estado VARCHAR(20) DEFAULT 'desconectado',  -- desconectado, conectando, conectado, error
    ProxyId INT REFERENCES ProxyPool(Id),
    SessionData NVARCHAR(MAX),            -- JSON con datos de Baileys (encriptado)
    QRCode NVARCHAR(MAX),                 -- QR actual si esta conectando
    QRExpira DATETIME,
    UltimaConexion DATETIME,
    MensajesHoy INT DEFAULT 0,
    RateLimitPorHora INT DEFAULT 30,
    ErrorMensaje VARCHAR(500),
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME,
    UNIQUE(TenantId)                      -- Un tenant = una sesion WA
);

-- Conversaciones con clientes
CREATE TABLE WhatsAppConversaciones (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    ClienteId INT REFERENCES Clientes(Id),  -- NULL si no esta registrado
    NumeroWhatsapp VARCHAR(20) NOT NULL,
    NombreContacto VARCHAR(200),          -- Nombre que aparece en WA
    Estado VARCHAR(20) DEFAULT 'abierta', -- abierta, cerrada, spam
    UltimoMensajeEn DATETIME,
    MensajesNoLeidos INT DEFAULT 0,
    CreadoEn DATETIME DEFAULT GETDATE()
);

-- Historial de mensajes
CREATE TABLE WhatsAppMensajes (
    Id BIGINT PRIMARY KEY IDENTITY,
    ConversacionId BIGINT NOT NULL REFERENCES WhatsAppConversaciones(Id) ON DELETE CASCADE,
    Direccion VARCHAR(10) NOT NULL,       -- entrante, saliente
    Tipo VARCHAR(20) DEFAULT 'texto',     -- texto, imagen, audio, documento, ubicacion
    Contenido NVARCHAR(MAX),
    MediaUrl VARCHAR(500),                -- URL del archivo si aplica
    MimeType VARCHAR(50),
    NombreArchivo VARCHAR(200),
    Estado VARCHAR(20),                   -- enviado, entregado, leido, fallido
    WaMessageId VARCHAR(100),             -- ID de WhatsApp
    ErrorMensaje VARCHAR(500),
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_ProxyPool_Estado ON ProxyPool(Estado);
CREATE INDEX IX_ProxyPool_Tenant ON ProxyPool(TenantAsignado);
CREATE INDEX IX_WhatsAppSesiones_Tenant ON WhatsAppSesiones(TenantId);
CREATE INDEX IX_WhatsAppConversaciones_Tenant ON WhatsAppConversaciones(TenantId);
CREATE INDEX IX_WhatsAppConversaciones_Cliente ON WhatsAppConversaciones(ClienteId);
CREATE INDEX IX_WhatsAppConversaciones_Numero ON WhatsAppConversaciones(TenantId, NumeroWhatsapp);
CREATE INDEX IX_WhatsAppMensajes_Conversacion ON WhatsAppMensajes(ConversacionId, CreadoEn);
```

---

## Scripts SQL - FUNCIONALIDAD

### 011-notificaciones.sql

```sql
CREATE TABLE Notificaciones (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    UsuarioId INT REFERENCES Usuarios(Id),  -- NULL = para todos del tenant
    Tipo VARCHAR(50) NOT NULL,            -- stock_bajo, pedido_nuevo, pago_recibido, suscripcion_vencer
    Titulo VARCHAR(200) NOT NULL,
    Mensaje VARCHAR(1000),
    Icono VARCHAR(50),
    Url VARCHAR(500),                     -- Link a donde ir
    Leida BIT DEFAULT 0,
    LeidaEn DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_Notificaciones_Tenant ON Notificaciones(TenantId);
CREATE INDEX IX_Notificaciones_Usuario ON Notificaciones(UsuarioId, Leida);
CREATE INDEX IX_Notificaciones_Fecha ON Notificaciones(CreadoEn);
```

### 012-configuracion.sql

```sql
-- Configuracion key-value por tenant
CREATE TABLE TenantConfiguracion (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Clave VARCHAR(100) NOT NULL,
    Valor NVARCHAR(MAX),
    Tipo VARCHAR(20) DEFAULT 'string',    -- string, number, boolean, json
    Descripcion VARCHAR(500),
    UNIQUE(TenantId, Clave)
);

CREATE INDEX IX_TenantConfig_Tenant ON TenantConfiguracion(TenantId);
```

**Configuraciones comunes:**
```sql
-- Ejemplos de configuracion
INSERT INTO TenantConfiguracion (TenantId, Clave, Valor, Tipo, Descripcion) VALUES
(1, 'moneda', 'COP', 'string', 'Moneda por defecto'),
(1, 'iva_default', '19', 'number', 'IVA por defecto'),
(1, 'prefijo_pedido', 'PED', 'string', 'Prefijo para numeros de pedido'),
(1, 'email_notificaciones', 'admin@empresa.com', 'string', 'Email para notificaciones'),
(1, 'horario_atencion', '{"inicio": "08:00", "fin": "18:00"}', 'json', 'Horario de atencion'),
(1, 'whatsapp_mensaje_bienvenida', 'Hola! Gracias por contactarnos...', 'string', 'Mensaje automatico WA');
```

### 013-reportes-programados.sql

```sql
-- Reportes automaticos por email (Pro+)
CREATE TABLE ReportesProgramados (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Nombre VARCHAR(100) NOT NULL,
    TipoReporte VARCHAR(50) NOT NULL,     -- ventas_periodo, stock_bajo, productos_top, clientes_top
    Descripcion VARCHAR(500),

    -- Configuracion del reporte
    Configuracion NVARCHAR(MAX),          -- JSON con filtros y opciones
    Formato VARCHAR(10) DEFAULT 'pdf',    -- pdf, excel

    -- Programacion
    Frecuencia VARCHAR(20) NOT NULL,      -- diario, semanal, mensual
    DiaSemana INT,                        -- 1-7 (si es semanal)
    DiaMes INT,                           -- 1-28 (si es mensual)
    Hora TIME DEFAULT '08:00',            -- Hora de envio

    -- Destinatarios
    EmailsDestino VARCHAR(500) NOT NULL,  -- Separados por coma

    -- Estado
    Estado VARCHAR(20) DEFAULT 'activo',  -- activo, pausado
    UltimaEjecucion DATETIME,
    ProximaEjecucion DATETIME,
    UltimoError VARCHAR(500),

    CreadoPor INT REFERENCES Usuarios(Id),
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME
);

-- Historial de envios
CREATE TABLE ReporteEnvios (
    Id BIGINT PRIMARY KEY IDENTITY,
    ReporteProgramadoId INT NOT NULL REFERENCES ReportesProgramados(Id) ON DELETE CASCADE,
    Estado VARCHAR(20),                   -- enviado, fallido
    EmailsEnviados VARCHAR(500),
    ArchivoUrl VARCHAR(500),              -- URL temporal del archivo generado
    TamanoBytes INT,
    ErrorMensaje VARCHAR(500),
    EnviadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_ReportesProgramados_Tenant ON ReportesProgramados(TenantId);
CREATE INDEX IX_ReportesProgramados_Proxima ON ReportesProgramados(ProximaEjecucion) WHERE Estado = 'activo';
CREATE INDEX IX_ReporteEnvios_Reporte ON ReporteEnvios(ReporteProgramadoId);
```

---

## Scripts SQL - AUDITORIA

### 014-auditoria.sql

```sql
-- Log de cambios importantes
CREATE TABLE AuditLog (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT REFERENCES Tenants(Id),  -- NULL para operaciones de sistema
    UsuarioId INT REFERENCES Usuarios(Id),
    Tabla VARCHAR(50) NOT NULL,
    RegistroId VARCHAR(50) NOT NULL,      -- VARCHAR para soportar diferentes tipos de ID
    Accion VARCHAR(20) NOT NULL,          -- INSERT, UPDATE, DELETE
    ValoresAnteriores NVARCHAR(MAX),      -- JSON
    ValoresNuevos NVARCHAR(MAX),          -- JSON
    CamposModificados VARCHAR(500),       -- Lista de campos que cambiaron
    IP VARCHAR(50),
    UserAgent VARCHAR(500),
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_AuditLog_Tenant ON AuditLog(TenantId, CreadoEn);
CREATE INDEX IX_AuditLog_Tabla ON AuditLog(Tabla, RegistroId);
CREATE INDEX IX_AuditLog_Usuario ON AuditLog(UsuarioId);
CREATE INDEX IX_AuditLog_Fecha ON AuditLog(CreadoEn);
```

---

## Scripts SQL - SUPER ADMIN

### 015-superadmins.sql

```sql
-- Administradores de la plataforma (separado de usuarios de tenants)
CREATE TABLE SuperAdmins (
    Id INT PRIMARY KEY IDENTITY,
    Email VARCHAR(200) NOT NULL UNIQUE,
    PasswordHash VARCHAR(500) NOT NULL,
    Nombre VARCHAR(200) NOT NULL,
    Rol VARCHAR(50) DEFAULT 'admin',      -- admin, soporte, readonly
    Estado VARCHAR(20) DEFAULT 'activo',
    IntentosFallidos INT DEFAULT 0,
    BloqueadoHasta DATETIME,
    UltimoAcceso DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE()
);

-- Refresh tokens para super admins (separados)
CREATE TABLE SuperAdminRefreshTokens (
    Id INT PRIMARY KEY IDENTITY,
    SuperAdminId INT NOT NULL REFERENCES SuperAdmins(Id) ON DELETE CASCADE,
    Token VARCHAR(500) NOT NULL UNIQUE,
    Expira DATETIME NOT NULL,
    Revocado BIT DEFAULT 0,
    CreadoEn DATETIME DEFAULT GETDATE(),
    CreadoDesdeIP VARCHAR(50)
);

CREATE INDEX IX_SuperAdmins_Email ON SuperAdmins(Email);
CREATE INDEX IX_SuperAdminRefreshTokens_Token ON SuperAdminRefreshTokens(Token);
```

---

## Estructura de Carpetas

```
database/
├── schema/
│   ├── 001-tenants.sql
│   ├── 002-usuarios.sql
│   ├── 003-categorias.sql
│   ├── 004-productos.sql
│   ├── 005-clientes.sql
│   ├── 006-pedidos.sql
│   ├── 007-movimientos.sql
│   ├── 008-bodegas.sql
│   ├── 009-planes-suscripciones.sql
│   ├── 010-whatsapp.sql
│   ├── 011-notificaciones.sql
│   ├── 012-configuracion.sql
│   ├── 013-reportes-programados.sql
│   ├── 014-auditoria.sql
│   └── 015-superadmins.sql
├── seeds/
│   ├── 001-planes.sql
│   ├── 002-modulos.sql
│   └── 003-datos-prueba.sql
└── procedures/
    ├── sp_GenerarNumeroPedido.sql
    └── sp_ActualizarStockProducto.sql
```

---

## Seeds

### seeds/001-planes.sql

```sql
INSERT INTO Planes (Codigo, Nombre, Descripcion, Precio, PrecioAnual, MaxUsuarios, MaxProductos, Orden) VALUES
('gratuito', 'Gratuito', 'Ideal para empezar. Inventario basico sin costo.', 0, 0, 2, 100, 1),
('pro', 'Pro', 'Para negocios en crecimiento. IA y reportes avanzados.', 80000, 800000, 5, NULL, 2),
('enterprise', 'Enterprise', 'Solucion completa. WhatsApp, multi-bodega y soporte prioritario.', 150000, 1500000, NULL, NULL, 3);
```

### seeds/002-modulos.sql

```sql
INSERT INTO Modulos (Codigo, Nombre, Descripcion, Icono, RequiereConfiguracion, Orden) VALUES
('inventario', 'Inventario', 'Gestion de productos, stock y movimientos', 'package', 0, 1),
('clientes', 'Clientes', 'Registro y gestion de clientes', 'users', 0, 2),
('pedidos', 'Pedidos', 'Creacion y seguimiento de pedidos', 'clipboard-list', 0, 3),
('reportes_basicos', 'Reportes Basicos', 'Stock actual, alertas, ventas del dia', 'chart-bar', 0, 4),
('ia_asistente', 'IA Asistente', 'Asistente inteligente para vendedores', 'sparkles', 0, 5),
('reportes_avanzados', 'Reportes Avanzados', 'Analisis detallado, exportacion, programacion', 'chart-pie', 0, 6),
('whatsapp', 'WhatsApp Bot', 'Bot para pedidos y consultas por WhatsApp', 'message-circle', 1, 7),
('multi_bodega', 'Multi-bodega', 'Gestion de multiples ubicaciones', 'warehouse', 0, 8);

-- Gratuito: modulos basicos
INSERT INTO PlanModulos (PlanId, ModuloId)
SELECT 1, Id FROM Modulos WHERE Codigo IN ('inventario', 'clientes', 'pedidos', 'reportes_basicos');

-- Pro: + IA y reportes avanzados
INSERT INTO PlanModulos (PlanId, ModuloId)
SELECT 2, Id FROM Modulos WHERE Codigo IN ('inventario', 'clientes', 'pedidos', 'reportes_basicos', 'ia_asistente', 'reportes_avanzados');

-- Enterprise: todos
INSERT INTO PlanModulos (PlanId, ModuloId)
SELECT 3, Id FROM Modulos;
```

---

## Redis

| Key Pattern | Uso | TTL |
|-------------|-----|-----|
| `session:{token}` | Sesiones usuario (JWT claims) | 1 hora |
| `refresh:{userId}` | Refresh tokens activos | 7 dias |
| `mcp:{tenant}:{session}` | Contexto conversacion IA | 30 min |
| `ratelimit:wa:{tenant}` | Rate limit WhatsApp | 1 hora |
| `ratelimit:api:{tenant}:{endpoint}` | Rate limit API | 1 min |
| `cache:productos:{tenant}` | Cache busquedas productos | 5 min |
| `cache:categorias:{tenant}` | Cache categorias | 10 min |
| `lock:pedido:{tenant}` | Lock para generar numero | 5 seg |
| `qr:wa:{tenant}` | QR de WhatsApp temporal | 2 min |

---

## Stored Procedures

### sp_GenerarNumeroPedido.sql

```sql
CREATE PROCEDURE sp_GenerarNumeroPedido
    @TenantId INT,
    @Numero VARCHAR(20) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Anio VARCHAR(4) = YEAR(GETDATE());
    DECLARE @Secuencial INT;

    -- Obtener siguiente secuencial del año
    SELECT @Secuencial = ISNULL(MAX(
        CAST(RIGHT(Numero, 5) AS INT)
    ), 0) + 1
    FROM Pedidos
    WHERE TenantId = @TenantId
    AND Numero LIKE 'PED-' + @Anio + '-%';

    SET @Numero = 'PED-' + @Anio + '-' + RIGHT('00000' + CAST(@Secuencial AS VARCHAR), 5);
END
```

### sp_ActualizarStockProducto.sql

```sql
CREATE PROCEDURE sp_ActualizarStockProducto
    @ProductoId INT,
    @Cantidad DECIMAL(18,3),
    @Tipo VARCHAR(20),          -- entrada, salida
    @Subtipo VARCHAR(30),
    @UsuarioId INT,
    @PedidoId BIGINT = NULL,
    @BodegaId INT = NULL,
    @Notas VARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;

    DECLARE @StockAnterior DECIMAL(18,3);
    DECLARE @StockNuevo DECIMAL(18,3);
    DECLARE @TenantId INT;

    -- Obtener stock actual
    SELECT @StockAnterior = StockActual, @TenantId = TenantId
    FROM Productos WHERE Id = @ProductoId;

    -- Calcular nuevo stock
    IF @Tipo = 'entrada'
        SET @StockNuevo = @StockAnterior + @Cantidad;
    ELSE
        SET @StockNuevo = @StockAnterior - @Cantidad;

    -- Validar stock negativo
    IF @StockNuevo < 0
    BEGIN
        RAISERROR('Stock insuficiente', 16, 1);
        ROLLBACK;
        RETURN;
    END

    -- Actualizar producto
    UPDATE Productos
    SET StockActual = @StockNuevo, ActualizadoEn = GETDATE()
    WHERE Id = @ProductoId;

    -- Registrar movimiento
    INSERT INTO Movimientos (TenantId, ProductoId, BodegaId, Tipo, Subtipo,
        Cantidad, StockAnterior, StockNuevo, PedidoId, Notas, CreadoPor)
    VALUES (@TenantId, @ProductoId, @BodegaId, @Tipo, @Subtipo,
        @Cantidad, @StockAnterior, @StockNuevo, @PedidoId, @Notas, @UsuarioId);

    -- Si es multi-bodega, actualizar ProductoBodegas tambien
    IF @BodegaId IS NOT NULL
    BEGIN
        UPDATE ProductoBodegas
        SET Stock = Stock + CASE WHEN @Tipo = 'entrada' THEN @Cantidad ELSE -@Cantidad END
        WHERE ProductoId = @ProductoId AND BodegaId = @BodegaId;
    END

    COMMIT;
END
```

---

## Flujo de Cambios

```
1. Modificas script SQL en database/schema/
2. Ejecutas script en SQL Server
3. Compilas proyecto .NET (scaffold regenera entidades)
4. LINQ funciona con nueva estructura
```

## Consideraciones de Performance

1. **Particionado:** Para tablas grandes (Movimientos, WhatsAppMensajes, AuditLog), considerar particionado por fecha
2. **Archivado:** Mover datos antiguos (>1 año) a tablas de historico
3. **Indices:** Revisar query plans periodicamente y ajustar indices
4. **JSON:** Usar `OPENJSON` para queries sobre campos JSON (Configuracion, etc.)
