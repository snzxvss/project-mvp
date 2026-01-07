-- =====================================================
-- MVP - Script 01: Crear Base de Datos
-- =====================================================
-- Ejecutar con permisos de sysadmin
-- =====================================================

USE master;
GO

-- Cerrar conexiones existentes si la BD existe
IF EXISTS (SELECT name FROM sys.databases WHERE name = 'MVP')
BEGIN
    ALTER DATABASE MVP SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE MVP;
END
GO

-- Crear base de datos (usa ubicacion por defecto de SQL Server)
CREATE DATABASE MVP;
GO

-- Configurar opciones de la BD
ALTER DATABASE MVP SET RECOVERY SIMPLE;
ALTER DATABASE MVP SET AUTO_SHRINK OFF;
ALTER DATABASE MVP SET AUTO_CREATE_STATISTICS ON;
ALTER DATABASE MVP SET AUTO_UPDATE_STATISTICS ON;
GO

USE MVP;
GO

-- Habilitar snapshot isolation para mejor concurrencia
ALTER DATABASE MVP SET ALLOW_SNAPSHOT_ISOLATION ON;
ALTER DATABASE MVP SET READ_COMMITTED_SNAPSHOT ON;
GO

PRINT 'Base de datos MVP creada exitosamente.';
GO
