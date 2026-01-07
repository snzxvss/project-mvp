-- =====================================================
-- MVP - Script 03: Tablas de Negocio
-- =====================================================
-- Categorias, Productos, Clientes, Pedidos, Movimientos, Bodegas
-- =====================================================

USE MVP;
GO

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

-- =====================================================
-- CATEGORIAS
-- =====================================================

CREATE TABLE Categorias (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Codigo VARCHAR(20),
    Nombre VARCHAR(100) NOT NULL,
    Descripcion VARCHAR(500),
    Orden INT DEFAULT 0,
    Estado VARCHAR(20) DEFAULT 'activo',
    CreadoEn DATETIME DEFAULT GETDATE(),
    UNIQUE (TenantId, Nombre)
);

CREATE INDEX IX_Categorias_Tenant ON Categorias(TenantId);

-- =====================================================
-- PRODUCTOS
-- =====================================================

CREATE TABLE Productos (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    CategoriaId INT REFERENCES Categorias(Id),
    Codigo VARCHAR(50) NOT NULL,
    CodigoBarras VARCHAR(50),
    CodigoQR VARCHAR(100),
    Nombre VARCHAR(200) NOT NULL,
    Descripcion VARCHAR(1000),
    Marca VARCHAR(100),
    Imagen VARCHAR(500),
    UnidadMedida VARCHAR(20) DEFAULT 'unidad',
    PrecioCosto DECIMAL(18,2) DEFAULT 0,
    PrecioVenta DECIMAL(18,2) DEFAULT 0,
    PorcentajeIVA DECIMAL(5,2) DEFAULT 19.00,
    StockActual DECIMAL(18,3) DEFAULT 0,
    StockMinimo DECIMAL(18,3) DEFAULT 0,
    Estado VARCHAR(20) DEFAULT 'activo',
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

-- =====================================================
-- CLIENTES
-- =====================================================

CREATE TABLE Clientes (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    TipoDocumento VARCHAR(10),
    Documento VARCHAR(50),
    Nombre VARCHAR(200) NOT NULL,
    Telefono VARCHAR(50),
    Whatsapp VARCHAR(50),
    Email VARCHAR(200),
    Direccion VARCHAR(500),
    TipoCliente VARCHAR(50) DEFAULT 'regular',
    LimiteCredito DECIMAL(18,2) DEFAULT 0,
    SaldoPendiente DECIMAL(18,2) DEFAULT 0,
    Notas VARCHAR(1000),
    Estado VARCHAR(20) DEFAULT 'activo',
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME
);

CREATE UNIQUE INDEX IX_Clientes_Documento
    ON Clientes(TenantId, Documento)
    WHERE Documento IS NOT NULL;

CREATE INDEX IX_Clientes_Tenant ON Clientes(TenantId);
CREATE INDEX IX_Clientes_Whatsapp ON Clientes(TenantId, Whatsapp);
CREATE INDEX IX_Clientes_Nombre ON Clientes(TenantId, Nombre);

-- =====================================================
-- PEDIDOS
-- =====================================================

CREATE TABLE Pedidos (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    ClienteId INT NOT NULL REFERENCES Clientes(Id),
    Numero VARCHAR(20) NOT NULL,
    Estado VARCHAR(30) DEFAULT 'pendiente',
    Canal VARCHAR(20) DEFAULT 'web',

    -- Totales
    Subtotal DECIMAL(18,2) DEFAULT 0,
    DescuentoPorcentaje DECIMAL(5,2) DEFAULT 0,
    DescuentoMonto DECIMAL(18,2) DEFAULT 0,
    IVA DECIMAL(18,2) DEFAULT 0,
    Total DECIMAL(18,2) DEFAULT 0,

    -- Pago
    MetodoPago VARCHAR(30),
    EstadoPago VARCHAR(20) DEFAULT 'pendiente',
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
    Subtotal DECIMAL(18,2) NOT NULL,
    IVA DECIMAL(18,2) DEFAULT 0,
    Total DECIMAL(18,2) NOT NULL,
    Notas VARCHAR(500),
    Despachado BIT DEFAULT 0,
    BodegaId INT,
    DespachadorPor INT REFERENCES Usuarios(Id),
    DespachadoEn DATETIME
);

CREATE INDEX IX_Pedidos_Tenant ON Pedidos(TenantId);
CREATE INDEX IX_Pedidos_Estado ON Pedidos(TenantId, Estado);
CREATE INDEX IX_Pedidos_Cliente ON Pedidos(ClienteId);
CREATE INDEX IX_Pedidos_Fecha ON Pedidos(TenantId, CreadoEn);
CREATE INDEX IX_PedidoItems_Pedido ON PedidoItems(PedidoId);
CREATE INDEX IX_PedidoItems_Producto ON PedidoItems(ProductoId);

-- =====================================================
-- MOVIMIENTOS DE INVENTARIO
-- =====================================================

CREATE TABLE Movimientos (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    ProductoId INT NOT NULL REFERENCES Productos(Id),
    BodegaId INT,
    Tipo VARCHAR(20) NOT NULL,
    Subtipo VARCHAR(30) NOT NULL,
    Cantidad DECIMAL(18,3) NOT NULL,
    StockAnterior DECIMAL(18,3) NOT NULL,
    StockNuevo DECIMAL(18,3) NOT NULL,
    CostoUnitario DECIMAL(18,2),
    PedidoId BIGINT REFERENCES Pedidos(Id),
    NumeroDocumento VARCHAR(50),
    Lote VARCHAR(50),
    Notas VARCHAR(500),
    CreadoPor INT REFERENCES Usuarios(Id),
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_Movimientos_Tenant ON Movimientos(TenantId);
CREATE INDEX IX_Movimientos_Producto ON Movimientos(ProductoId, CreadoEn);
CREATE INDEX IX_Movimientos_Fecha ON Movimientos(TenantId, CreadoEn);
CREATE INDEX IX_Movimientos_Bodega ON Movimientos(BodegaId);
CREATE INDEX IX_Movimientos_Pedido ON Movimientos(PedidoId);

-- =====================================================
-- BODEGAS (Multi-bodega - Enterprise)
-- =====================================================

CREATE TABLE Bodegas (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Codigo VARCHAR(20) NOT NULL,
    Nombre VARCHAR(100) NOT NULL,
    Direccion VARCHAR(500),
    Telefono VARCHAR(50),
    Responsable VARCHAR(200),
    EsPrincipal BIT DEFAULT 0,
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
    Ubicacion VARCHAR(50),
    UNIQUE(ProductoId, BodegaId)
);

CREATE TABLE Transferencias (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    BodegaOrigenId INT NOT NULL REFERENCES Bodegas(Id),
    BodegaDestinoId INT NOT NULL REFERENCES Bodegas(Id),
    Estado VARCHAR(20) DEFAULT 'pendiente',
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
    CantidadRecibida DECIMAL(18,3),
    Notas VARCHAR(200)
);

CREATE INDEX IX_Bodegas_Tenant ON Bodegas(TenantId);
CREATE INDEX IX_ProductoBodegas_Producto ON ProductoBodegas(ProductoId);
CREATE INDEX IX_ProductoBodegas_Bodega ON ProductoBodegas(BodegaId);
CREATE INDEX IX_Transferencias_Tenant ON Transferencias(TenantId);

-- Agregar FK a PedidoItems.BodegaId
ALTER TABLE PedidoItems ADD CONSTRAINT FK_PedidoItems_Bodega
    FOREIGN KEY (BodegaId) REFERENCES Bodegas(Id);

-- Agregar FK a Movimientos.BodegaId
ALTER TABLE Movimientos ADD CONSTRAINT FK_Movimientos_Bodega
    FOREIGN KEY (BodegaId) REFERENCES Bodegas(Id);

PRINT 'Tablas de negocio creadas exitosamente.';
GO
