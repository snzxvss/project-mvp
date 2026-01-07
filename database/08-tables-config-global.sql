-- =============================================
-- MVP - Tabla de Configuraciones Globales
-- =============================================
-- Configuraciones no asociadas a tenant (globales del sistema)
-- Usado para almacenar credenciales de servicios externos como Bright Data
-- =============================================

USE MVP;
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[ConfiguracionesGlobales]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[ConfiguracionesGlobales] (
        [Id] INT IDENTITY(1,1) PRIMARY KEY,
        [Clave] NVARCHAR(100) NOT NULL,
        [Valor] NVARCHAR(MAX) NULL,
        [EsSecreto] BIT NOT NULL DEFAULT(0),
        [Descripcion] NVARCHAR(500) NULL,
        [CreadoEn] DATETIME NOT NULL DEFAULT(GETDATE()),
        [ActualizadoEn] DATETIME NULL,
        CONSTRAINT [UQ_ConfiguracionesGlobales_Clave] UNIQUE([Clave])
    );

    PRINT 'Tabla ConfiguracionesGlobales creada exitosamente';
END
ELSE
BEGIN
    PRINT 'Tabla ConfiguracionesGlobales ya existe';
END
GO

-- Indice para busquedas por clave
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_ConfiguracionesGlobales_Clave')
BEGIN
    CREATE INDEX [IX_ConfiguracionesGlobales_Clave] ON [dbo].[ConfiguracionesGlobales] ([Clave]);
    PRINT 'Indice IX_ConfiguracionesGlobales_Clave creado';
END
GO

-- =============================================
-- Datos iniciales para Bright Data
-- =============================================
IF NOT EXISTS (SELECT 1 FROM [dbo].[ConfiguracionesGlobales] WHERE [Clave] = 'BrightData:CustomerId')
BEGIN
    INSERT INTO [dbo].[ConfiguracionesGlobales] ([Clave], [Valor], [EsSecreto], [Descripcion])
    VALUES
        ('BrightData:CustomerId', 'hl_907987cf', 0, 'ID de cuenta Bright Data'),
        ('BrightData:Zone', 'datacenter_proxy1', 0, 'Zona del proxy Bright Data'),
        ('BrightData:ApiKey', 'd17a4a16-cfd2-42c6-886d-351ee84cf4c8', 1, 'API Key para llamadas REST a Bright Data'),
        ('BrightData:ProxyPassword', 'gpqgr4gs1ro9', 1, 'Password del proxy Bright Data'),
        ('BrightData:DefaultCountry', 'co', 0, 'Pais por defecto para el proxy (co=Colombia)'),
        ('BrightData:Allowlist', '[]', 0, 'Lista de IPs permitidas en formato JSON');

    PRINT 'Configuraciones iniciales de Bright Data insertadas';
END
ELSE
BEGIN
    PRINT 'Configuraciones de Bright Data ya existen';
END
GO

PRINT '========================================';
PRINT 'Script 08-tables-config-global.sql completado';
PRINT '========================================';
GO
