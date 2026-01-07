-- =====================================================
-- SP: Buscar Productos
-- =====================================================
-- Busqueda avanzada de productos con filtros
-- =====================================================

USE MVP;
GO

CREATE OR ALTER PROCEDURE sp_BuscarProductos
    @TenantId INT,
    @Busqueda VARCHAR(200) = NULL,
    @CategoriaId INT = NULL,
    @Estado VARCHAR(20) = NULL,
    @SoloStockBajo BIT = 0,
    @Pagina INT = 1,
    @TamanoPagina INT = 20,
    @OrdenarPor VARCHAR(50) = 'Nombre',
    @OrdenAscendente BIT = 1
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Offset INT = (@Pagina - 1) * @TamanoPagina;

    -- Contar total de registros
    DECLARE @Total INT;

    SELECT @Total = COUNT(*)
    FROM Productos p
    WHERE p.TenantId = @TenantId
    AND (@Busqueda IS NULL OR (
        p.Nombre LIKE '%' + @Busqueda + '%'
        OR p.Codigo LIKE '%' + @Busqueda + '%'
        OR p.CodigoBarras LIKE '%' + @Busqueda + '%'
        OR p.Marca LIKE '%' + @Busqueda + '%'
    ))
    AND (@CategoriaId IS NULL OR p.CategoriaId = @CategoriaId)
    AND (@Estado IS NULL OR p.Estado = @Estado)
    AND (@SoloStockBajo = 0 OR (p.StockActual <= p.StockMinimo AND p.Estado = 'activo'));

    -- Obtener productos paginados
    SELECT
        p.Id,
        p.Codigo,
        p.CodigoBarras,
        p.CodigoQR,
        p.Nombre,
        p.Descripcion,
        p.Marca,
        p.Imagen,
        p.UnidadMedida,
        p.PrecioCosto,
        p.PrecioVenta,
        p.PorcentajeIVA,
        p.StockActual,
        p.StockMinimo,
        p.Estado,
        p.CategoriaId,
        c.Nombre AS CategoriaNombre,
        p.CreadoEn,
        p.ActualizadoEn,
        CASE WHEN p.StockActual <= p.StockMinimo THEN 1 ELSE 0 END AS StockBajo,
        @Total AS TotalRegistros,
        CEILING(CAST(@Total AS FLOAT) / @TamanoPagina) AS TotalPaginas
    FROM Productos p
    LEFT JOIN Categorias c ON p.CategoriaId = c.Id
    WHERE p.TenantId = @TenantId
    AND (@Busqueda IS NULL OR (
        p.Nombre LIKE '%' + @Busqueda + '%'
        OR p.Codigo LIKE '%' + @Busqueda + '%'
        OR p.CodigoBarras LIKE '%' + @Busqueda + '%'
        OR p.Marca LIKE '%' + @Busqueda + '%'
    ))
    AND (@CategoriaId IS NULL OR p.CategoriaId = @CategoriaId)
    AND (@Estado IS NULL OR p.Estado = @Estado)
    AND (@SoloStockBajo = 0 OR (p.StockActual <= p.StockMinimo AND p.Estado = 'activo'))
    ORDER BY
        CASE WHEN @OrdenAscendente = 1 THEN
            CASE @OrdenarPor
                WHEN 'Nombre' THEN p.Nombre
                WHEN 'Codigo' THEN p.Codigo
                WHEN 'Categoria' THEN c.Nombre
            END
        END ASC,
        CASE WHEN @OrdenAscendente = 0 THEN
            CASE @OrdenarPor
                WHEN 'Nombre' THEN p.Nombre
                WHEN 'Codigo' THEN p.Codigo
                WHEN 'Categoria' THEN c.Nombre
            END
        END DESC,
        CASE WHEN @OrdenAscendente = 1 AND @OrdenarPor = 'PrecioVenta' THEN p.PrecioVenta END ASC,
        CASE WHEN @OrdenAscendente = 0 AND @OrdenarPor = 'PrecioVenta' THEN p.PrecioVenta END DESC,
        CASE WHEN @OrdenAscendente = 1 AND @OrdenarPor = 'StockActual' THEN p.StockActual END ASC,
        CASE WHEN @OrdenAscendente = 0 AND @OrdenarPor = 'StockActual' THEN p.StockActual END DESC,
        CASE WHEN @OrdenAscendente = 1 AND @OrdenarPor = 'CreadoEn' THEN p.CreadoEn END ASC,
        CASE WHEN @OrdenAscendente = 0 AND @OrdenarPor = 'CreadoEn' THEN p.CreadoEn END DESC
    OFFSET @Offset ROWS
    FETCH NEXT @TamanoPagina ROWS ONLY;
END
GO

PRINT 'SP sp_BuscarProductos creado.';
GO
