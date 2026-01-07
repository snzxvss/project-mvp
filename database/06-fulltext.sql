-- =====================================================
-- MVP - Script 06: Busqueda Full-Text
-- =====================================================
-- Configuracion de busqueda de texto completo
-- =====================================================

USE MVP;
GO

-- =====================================================
-- CREAR CATALOGO FULL-TEXT
-- =====================================================

-- Verificar si existe el catalogo
IF NOT EXISTS (SELECT * FROM sys.fulltext_catalogs WHERE name = 'MVP_FullText')
BEGIN
    CREATE FULLTEXT CATALOG MVP_FullText AS DEFAULT;
    PRINT 'Catalogo Full-Text creado.';
END
GO

-- =====================================================
-- INDICES FULL-TEXT EN PRODUCTOS
-- =====================================================

-- Crear indice full-text en Productos
CREATE FULLTEXT INDEX ON Productos (
    Nombre LANGUAGE 3082,           -- Espanol
    Descripcion LANGUAGE 3082,
    Marca LANGUAGE 3082,
    Codigo LANGUAGE 1033            -- Neutral para codigos
)
KEY INDEX PK__Producto__3214EC07XXXXXXXX  -- Se actualizara con el nombre real
ON MVP_FullText
WITH CHANGE_TRACKING AUTO;
GO

-- Nota: El nombre del indice PK puede variar. Ejecutar esto para obtenerlo:
-- SELECT name FROM sys.indexes WHERE object_id = OBJECT_ID('Productos') AND is_primary_key = 1

-- Script alternativo que encuentra el PK dinamicamente:
DECLARE @IndexName NVARCHAR(128);
DECLARE @SQL NVARCHAR(MAX);

SELECT @IndexName = name
FROM sys.indexes
WHERE object_id = OBJECT_ID('Productos') AND is_primary_key = 1;

IF NOT EXISTS (SELECT * FROM sys.fulltext_indexes WHERE object_id = OBJECT_ID('Productos'))
BEGIN
    SET @SQL = '
    CREATE FULLTEXT INDEX ON Productos (
        Nombre LANGUAGE 3082,
        Descripcion LANGUAGE 3082,
        Marca LANGUAGE 3082,
        Codigo LANGUAGE 1033
    )
    KEY INDEX ' + @IndexName + '
    ON MVP_FullText
    WITH CHANGE_TRACKING AUTO;';

    EXEC sp_executesql @SQL;
    PRINT 'Indice Full-Text en Productos creado.';
END
GO

-- =====================================================
-- INDICES FULL-TEXT EN CLIENTES
-- =====================================================

DECLARE @IndexName NVARCHAR(128);
DECLARE @SQL NVARCHAR(MAX);

SELECT @IndexName = name
FROM sys.indexes
WHERE object_id = OBJECT_ID('Clientes') AND is_primary_key = 1;

IF NOT EXISTS (SELECT * FROM sys.fulltext_indexes WHERE object_id = OBJECT_ID('Clientes'))
BEGIN
    SET @SQL = '
    CREATE FULLTEXT INDEX ON Clientes (
        Nombre LANGUAGE 3082,
        Documento LANGUAGE 1033,
        Direccion LANGUAGE 3082
    )
    KEY INDEX ' + @IndexName + '
    ON MVP_FullText
    WITH CHANGE_TRACKING AUTO;';

    EXEC sp_executesql @SQL;
    PRINT 'Indice Full-Text en Clientes creado.';
END
GO

-- =====================================================
-- EJEMPLO DE USO
-- =====================================================

/*
-- Buscar productos que contengan "tornillo" o "tuerca"
SELECT * FROM Productos
WHERE TenantId = 1
AND CONTAINS(Nombre, 'tornillo OR tuerca');

-- Buscar productos con frase exacta
SELECT * FROM Productos
WHERE TenantId = 1
AND CONTAINS(Nombre, '"tuerca hexagonal"');

-- Buscar con ranking de relevancia
SELECT p.*, ft.RANK
FROM Productos p
INNER JOIN CONTAINSTABLE(Productos, (Nombre, Descripcion), 'tornillo') AS ft
ON p.Id = ft.[KEY]
WHERE p.TenantId = 1
ORDER BY ft.RANK DESC;

-- Busqueda con comodines
SELECT * FROM Productos
WHERE TenantId = 1
AND CONTAINS(Nombre, '"torn*"');  -- tornillo, tornillos, tornado, etc.
*/

PRINT 'Configuracion Full-Text completada.';
GO
