-- =====================================================
-- MVP - Script 02: Tablas de Sistema
-- =====================================================
-- Tenants, Usuarios, SuperAdmins, Planes, Suscripciones
-- =====================================================

USE MVP;
GO

-- =====================================================
-- PLANES Y MODULOS (Configuracion de la plataforma)
-- =====================================================

CREATE TABLE Planes (
    Id INT PRIMARY KEY IDENTITY,
    Codigo VARCHAR(20) NOT NULL UNIQUE,
    Nombre VARCHAR(100) NOT NULL,
    Descripcion VARCHAR(500),
    Precio DECIMAL(18,2) NOT NULL DEFAULT 0,
    PrecioAnual DECIMAL(18,2),
    MaxUsuarios INT,
    MaxProductos INT,
    Orden INT DEFAULT 0,
    Activo BIT DEFAULT 1,
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE TABLE Modulos (
    Id INT PRIMARY KEY IDENTITY,
    Codigo VARCHAR(50) NOT NULL UNIQUE,
    Nombre VARCHAR(100) NOT NULL,
    Descripcion VARCHAR(500),
    Icono VARCHAR(50),
    RequiereConfiguracion BIT DEFAULT 0,
    Orden INT DEFAULT 0,
    Activo BIT DEFAULT 1,
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE TABLE PlanModulos (
    Id INT PRIMARY KEY IDENTITY,
    PlanId INT NOT NULL REFERENCES Planes(Id) ON DELETE CASCADE,
    ModuloId INT NOT NULL REFERENCES Modulos(Id) ON DELETE CASCADE,
    UNIQUE(PlanId, ModuloId)
);

-- =====================================================
-- TENANTS (Multi-tenancy)
-- =====================================================

CREATE TABLE Tenants (
    Id INT PRIMARY KEY IDENTITY,
    Codigo VARCHAR(50) NOT NULL UNIQUE,
    Nombre VARCHAR(200) NOT NULL,
    NIT VARCHAR(20),
    Telefono VARCHAR(50),
    Email VARCHAR(200),
    Direccion VARCHAR(500),
    Logo VARCHAR(500),
    Estado VARCHAR(20) DEFAULT 'activo',
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME
);

CREATE INDEX IX_Tenants_Estado ON Tenants(Estado);
CREATE INDEX IX_Tenants_Codigo ON Tenants(Codigo);

-- =====================================================
-- SUSCRIPCIONES Y PAGOS
-- =====================================================

CREATE TABLE Suscripciones (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    PlanId INT NOT NULL REFERENCES Planes(Id),
    Estado VARCHAR(20) DEFAULT 'activa',
    PeriodoFacturacion VARCHAR(20) DEFAULT 'mensual',
    FechaInicio DATE NOT NULL,
    FechaFin DATE,
    FechaProximoCobro DATE,
    DescuentoPorcentaje DECIMAL(5,2) DEFAULT 0,
    WompiSubscriptionId VARCHAR(100),
    CanceladoEn DATETIME,
    MotivoCancelacion VARCHAR(500),
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME
);

CREATE INDEX IX_Suscripciones_Tenant ON Suscripciones(TenantId);
CREATE INDEX IX_Suscripciones_Estado ON Suscripciones(Estado);

CREATE TABLE Pagos (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    SuscripcionId INT REFERENCES Suscripciones(Id),
    Monto DECIMAL(18,2) NOT NULL,
    Moneda VARCHAR(3) DEFAULT 'COP',
    Concepto VARCHAR(200),
    Estado VARCHAR(20),
    MetodoPago VARCHAR(50),
    WompiTransactionId VARCHAR(100),
    WompiReference VARCHAR(100),
    ComisionPasarela DECIMAL(18,2),
    ErrorMensaje VARCHAR(500),
    FechaPago DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_Pagos_Tenant ON Pagos(TenantId, CreadoEn);
CREATE INDEX IX_Pagos_Wompi ON Pagos(WompiTransactionId);

CREATE TABLE MetodosPago (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Tipo VARCHAR(20),
    Alias VARCHAR(50),
    Ultimos4 VARCHAR(4),
    Marca VARCHAR(20),
    FechaExpiracion VARCHAR(7),
    WompiSourceId VARCHAR(100),
    Predeterminado BIT DEFAULT 0,
    Estado VARCHAR(20) DEFAULT 'activo',
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_MetodosPago_Tenant ON MetodosPago(TenantId);

-- =====================================================
-- MODULOS POR TENANT
-- =====================================================

CREATE TABLE TenantModulos (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    ModuloId INT NOT NULL REFERENCES Modulos(Id),
    Habilitado BIT DEFAULT 1,
    Configuracion NVARCHAR(MAX),
    FechaActivacion DATETIME,
    UNIQUE(TenantId, ModuloId)
);

CREATE INDEX IX_TenantModulos_Tenant ON TenantModulos(TenantId);

-- =====================================================
-- USUARIOS DE TENANT
-- =====================================================

CREATE TABLE Usuarios (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Email VARCHAR(200) NOT NULL,
    PasswordHash VARCHAR(500),
    Nombre VARCHAR(200) NOT NULL,
    Telefono VARCHAR(50),
    Avatar VARCHAR(500),
    Rol VARCHAR(50) NOT NULL DEFAULT 'vendedor',
    Estado VARCHAR(20) DEFAULT 'activo',
    EmailVerificado BIT DEFAULT 0,
    ResetPasswordToken VARCHAR(200),
    ResetPasswordExpira DATETIME,
    IntentosFallidos INT DEFAULT 0,
    BloqueadoHasta DATETIME,
    ProviderAuth VARCHAR(20),
    ProviderUserId VARCHAR(200),
    UltimoAcceso DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME,
    UNIQUE (TenantId, Email)
);

CREATE INDEX IX_Usuarios_Tenant ON Usuarios(TenantId);
CREATE INDEX IX_Usuarios_Email ON Usuarios(Email);
CREATE INDEX IX_Usuarios_Provider ON Usuarios(ProviderAuth, ProviderUserId);

CREATE TABLE RefreshTokens (
    Id INT PRIMARY KEY IDENTITY,
    UsuarioId INT NOT NULL REFERENCES Usuarios(Id) ON DELETE CASCADE,
    Token VARCHAR(500) NOT NULL UNIQUE,
    Expira DATETIME NOT NULL,
    Revocado BIT DEFAULT 0,
    CreadoEn DATETIME DEFAULT GETDATE(),
    CreadoDesdeIP VARCHAR(50),
    ReemplazadoPor VARCHAR(500)
);

CREATE INDEX IX_RefreshTokens_Usuario ON RefreshTokens(UsuarioId);
CREATE INDEX IX_RefreshTokens_Token ON RefreshTokens(Token);

-- =====================================================
-- SUPER ADMINS (Plataforma)
-- =====================================================

CREATE TABLE SuperAdmins (
    Id INT PRIMARY KEY IDENTITY,
    Email VARCHAR(200) NOT NULL UNIQUE,
    PasswordHash VARCHAR(500) NOT NULL,
    Nombre VARCHAR(200) NOT NULL,
    Rol VARCHAR(50) DEFAULT 'admin',
    Estado VARCHAR(20) DEFAULT 'activo',
    IntentosFallidos INT DEFAULT 0,
    BloqueadoHasta DATETIME,
    UltimoAcceso DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE()
);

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

PRINT 'Tablas de sistema creadas exitosamente.';
GO
