-- =====================================================
-- MVP - Script 04: Tablas de Auditoria y Funcionalidad
-- =====================================================
-- AuditLog, Notificaciones, Configuracion, WhatsApp, Reportes
-- =====================================================

USE MVP;
GO

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

-- =====================================================
-- AUDITORIA
-- =====================================================

CREATE TABLE AuditLog (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT REFERENCES Tenants(Id),
    UsuarioId INT REFERENCES Usuarios(Id),
    Tabla VARCHAR(50) NOT NULL,
    RegistroId VARCHAR(50) NOT NULL,
    Accion VARCHAR(20) NOT NULL,
    ValoresAnteriores NVARCHAR(MAX),
    ValoresNuevos NVARCHAR(MAX),
    CamposModificados VARCHAR(500),
    IP VARCHAR(50),
    UserAgent VARCHAR(500),
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_AuditLog_Tenant ON AuditLog(TenantId, CreadoEn);
CREATE INDEX IX_AuditLog_Tabla ON AuditLog(Tabla, RegistroId);
CREATE INDEX IX_AuditLog_Usuario ON AuditLog(UsuarioId);
CREATE INDEX IX_AuditLog_Fecha ON AuditLog(CreadoEn);

-- =====================================================
-- NOTIFICACIONES
-- =====================================================

CREATE TABLE Notificaciones (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    UsuarioId INT REFERENCES Usuarios(Id),
    Tipo VARCHAR(50) NOT NULL,
    Titulo VARCHAR(200) NOT NULL,
    Mensaje VARCHAR(1000),
    Icono VARCHAR(50),
    Url VARCHAR(500),
    Leida BIT DEFAULT 0,
    LeidaEn DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_Notificaciones_Tenant ON Notificaciones(TenantId);
CREATE INDEX IX_Notificaciones_Usuario ON Notificaciones(UsuarioId, Leida);
CREATE INDEX IX_Notificaciones_Fecha ON Notificaciones(CreadoEn);

-- =====================================================
-- CONFIGURACION POR TENANT
-- =====================================================

CREATE TABLE TenantConfiguracion (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Clave VARCHAR(100) NOT NULL,
    Valor NVARCHAR(MAX),
    Tipo VARCHAR(20) DEFAULT 'string',
    Descripcion VARCHAR(500),
    UNIQUE(TenantId, Clave)
);

CREATE INDEX IX_TenantConfig_Tenant ON TenantConfiguracion(TenantId);

-- =====================================================
-- WHATSAPP
-- =====================================================

CREATE TABLE ProxyPool (
    Id INT PRIMARY KEY IDENTITY,
    Url VARCHAR(200) NOT NULL,
    Proveedor VARCHAR(50),
    Region VARCHAR(50),
    Estado VARCHAR(20) DEFAULT 'disponible',
    TenantAsignado INT REFERENCES Tenants(Id),
    Latencia INT,
    UltimoUso DATETIME,
    UltimaValidacion DATETIME,
    Errores INT DEFAULT 0,
    Activo BIT DEFAULT 1,
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE TABLE WhatsAppSesiones (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Numero VARCHAR(20) NOT NULL,
    NombrePerfil VARCHAR(200),
    Estado VARCHAR(20) DEFAULT 'desconectado',
    ProxyId INT REFERENCES ProxyPool(Id),
    SessionData NVARCHAR(MAX),
    QRCode NVARCHAR(MAX),
    QRExpira DATETIME,
    UltimaConexion DATETIME,
    MensajesHoy INT DEFAULT 0,
    RateLimitPorHora INT DEFAULT 30,
    ErrorMensaje VARCHAR(500),
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME,
    UNIQUE(TenantId)
);

CREATE TABLE WhatsAppConversaciones (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    ClienteId INT REFERENCES Clientes(Id),
    NumeroWhatsapp VARCHAR(20) NOT NULL,
    NombreContacto VARCHAR(200),
    Estado VARCHAR(20) DEFAULT 'abierta',
    UltimoMensajeEn DATETIME,
    MensajesNoLeidos INT DEFAULT 0,
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE TABLE WhatsAppMensajes (
    Id BIGINT PRIMARY KEY IDENTITY,
    ConversacionId BIGINT NOT NULL REFERENCES WhatsAppConversaciones(Id) ON DELETE CASCADE,
    Direccion VARCHAR(10) NOT NULL,
    Tipo VARCHAR(20) DEFAULT 'texto',
    Contenido NVARCHAR(MAX),
    MediaUrl VARCHAR(500),
    MimeType VARCHAR(50),
    NombreArchivo VARCHAR(200),
    Estado VARCHAR(20),
    WaMessageId VARCHAR(100),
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

-- =====================================================
-- REPORTES PROGRAMADOS
-- =====================================================

CREATE TABLE ReportesProgramados (
    Id INT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    Nombre VARCHAR(100) NOT NULL,
    TipoReporte VARCHAR(50) NOT NULL,
    Descripcion VARCHAR(500),
    Configuracion NVARCHAR(MAX),
    Formato VARCHAR(10) DEFAULT 'pdf',
    Frecuencia VARCHAR(20) NOT NULL,
    DiaSemana INT,
    DiaMes INT,
    Hora TIME DEFAULT '08:00',
    EmailsDestino VARCHAR(500) NOT NULL,
    Estado VARCHAR(20) DEFAULT 'activo',
    UltimaEjecucion DATETIME,
    ProximaEjecucion DATETIME,
    UltimoError VARCHAR(500),
    CreadoPor INT REFERENCES Usuarios(Id),
    CreadoEn DATETIME DEFAULT GETDATE(),
    ActualizadoEn DATETIME
);

CREATE TABLE ReporteEnvios (
    Id BIGINT PRIMARY KEY IDENTITY,
    ReporteProgramadoId INT NOT NULL REFERENCES ReportesProgramados(Id) ON DELETE CASCADE,
    Estado VARCHAR(20),
    EmailsEnviados VARCHAR(500),
    ArchivoUrl VARCHAR(500),
    TamanoBytes INT,
    ErrorMensaje VARCHAR(500),
    EnviadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_ReportesProgramados_Tenant ON ReportesProgramados(TenantId);
CREATE INDEX IX_ReportesProgramados_Proxima ON ReportesProgramados(ProximaEjecucion) WHERE Estado = 'activo';
CREATE INDEX IX_ReporteEnvios_Reporte ON ReporteEnvios(ReporteProgramadoId);

-- =====================================================
-- CONVERSACIONES IA (MCP)
-- =====================================================

CREATE TABLE ConversacionesIA (
    Id BIGINT PRIMARY KEY IDENTITY,
    TenantId INT NOT NULL REFERENCES Tenants(Id),
    UsuarioId INT NOT NULL REFERENCES Usuarios(Id),
    SessionId VARCHAR(100) NOT NULL,
    Estado VARCHAR(20) DEFAULT 'activa',
    Contexto NVARCHAR(MAX),
    UltimoMensajeEn DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE TABLE MensajesIA (
    Id BIGINT PRIMARY KEY IDENTITY,
    ConversacionId BIGINT NOT NULL REFERENCES ConversacionesIA(Id) ON DELETE CASCADE,
    Rol VARCHAR(20) NOT NULL,
    Contenido NVARCHAR(MAX) NOT NULL,
    ToolCalls NVARCHAR(MAX),
    TokensUsados INT,
    CreadoEn DATETIME DEFAULT GETDATE()
);

CREATE INDEX IX_ConversacionesIA_Tenant ON ConversacionesIA(TenantId);
CREATE INDEX IX_ConversacionesIA_Usuario ON ConversacionesIA(UsuarioId);
CREATE INDEX IX_ConversacionesIA_Session ON ConversacionesIA(SessionId);
CREATE INDEX IX_MensajesIA_Conversacion ON MensajesIA(ConversacionId);

PRINT 'Tablas de auditoria y funcionalidad creadas exitosamente.';
GO
