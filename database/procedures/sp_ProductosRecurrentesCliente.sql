-- =====================================================
-- SP: Productos Recurrentes de Cliente
-- =====================================================
-- Obtiene los productos que un cliente compra frecuentemente
-- Util para sugerencias en el chat IA
-- =====================================================

USE MVP;
GO

CREATE OR ALTER PROCEDURE sp_ProductosRecurrentesCliente
    @TenantId INT,
    @ClienteId INT,
    @Top INT = 10
AS
BEGIN
    SET NOCOUNT ON;

    SELECT TOP (@Top)
        p.Id AS ProductoId,
        p.Codigo,
        p.Nombre,
        p.PrecioVenta,
        p.StockActual,
        p.UnidadMedida,
        c.Nombre AS CategoriaNombre,
        COUNT(DISTINCT ped.Id) AS VecesComprado,
        SUM(pi.Cantidad) AS CantidadTotal,
        MAX(ped.CreadoEn) AS UltimaCompra,
        AVG(pi.Cantidad) AS CantidadPromedio
    FROM PedidoItems pi
    INNER JOIN Pedidos ped ON pi.PedidoId = ped.Id
    INNER JOIN Productos p ON pi.ProductoId = p.Id
    LEFT JOIN Categorias c ON p.CategoriaId = c.Id
    WHERE ped.TenantId = @TenantId
    AND ped.ClienteId = @ClienteId
    AND ped.Estado NOT IN ('cancelado')
    AND p.Estado = 'activo'
    GROUP BY p.Id, p.Codigo, p.Nombre, p.PrecioVenta, p.StockActual, p.UnidadMedida, c.Nombre
    ORDER BY VecesComprado DESC, CantidadTotal DESC;
END
GO

PRINT 'SP sp_ProductosRecurrentesCliente creado.';
GO
