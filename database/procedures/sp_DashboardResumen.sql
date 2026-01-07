-- =====================================================
-- SP: Dashboard Resumen
-- =====================================================
-- Obtiene metricas principales para el dashboard
-- =====================================================

USE MVP;
GO

CREATE OR ALTER PROCEDURE sp_DashboardResumen
    @TenantId INT,
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;

    -- Si no se especifica rango, usar hoy
    IF @FechaInicio IS NULL SET @FechaInicio = CAST(GETDATE() AS DATE);
    IF @FechaFin IS NULL SET @FechaFin = CAST(GETDATE() AS DATE);

    -- Ventas del periodo
    SELECT
        COUNT(*) AS TotalPedidos,
        ISNULL(SUM(CASE WHEN Estado NOT IN ('cancelado') THEN Total ELSE 0 END), 0) AS VentasTotal,
        ISNULL(SUM(CASE WHEN Estado NOT IN ('cancelado') THEN IVA ELSE 0 END), 0) AS IVATotal,
        COUNT(CASE WHEN Estado = 'pendiente' THEN 1 END) AS PedidosPendientes,
        COUNT(CASE WHEN Estado = 'entregado' THEN 1 END) AS PedidosEntregados,
        COUNT(CASE WHEN Estado = 'cancelado' THEN 1 END) AS PedidosCancelados
    FROM Pedidos
    WHERE TenantId = @TenantId
    AND CAST(CreadoEn AS DATE) BETWEEN @FechaInicio AND @FechaFin;

    -- Productos con stock bajo
    SELECT COUNT(*) AS ProductosStockBajo
    FROM Productos
    WHERE TenantId = @TenantId
    AND Estado = 'activo'
    AND StockActual <= StockMinimo;

    -- Top 5 productos mas vendidos del periodo
    SELECT TOP 5
        p.Id,
        p.Nombre,
        p.Codigo,
        SUM(pi.Cantidad) AS CantidadVendida,
        SUM(pi.Total) AS TotalVendido
    FROM PedidoItems pi
    INNER JOIN Pedidos ped ON pi.PedidoId = ped.Id
    INNER JOIN Productos p ON pi.ProductoId = p.Id
    WHERE ped.TenantId = @TenantId
    AND ped.Estado NOT IN ('cancelado')
    AND CAST(ped.CreadoEn AS DATE) BETWEEN @FechaInicio AND @FechaFin
    GROUP BY p.Id, p.Nombre, p.Codigo
    ORDER BY CantidadVendida DESC;

    -- Pedidos recientes (ultimos 10)
    SELECT TOP 10
        p.Id,
        p.Numero,
        p.Estado,
        p.Total,
        p.CreadoEn,
        c.Nombre AS ClienteNombre
    FROM Pedidos p
    INNER JOIN Clientes c ON p.ClienteId = c.Id
    WHERE p.TenantId = @TenantId
    ORDER BY p.CreadoEn DESC;

    -- Alertas de stock
    SELECT TOP 10
        p.Id,
        p.Nombre,
        p.Codigo,
        p.StockActual,
        p.StockMinimo,
        p.StockMinimo - p.StockActual AS Deficit
    FROM Productos p
    WHERE p.TenantId = @TenantId
    AND p.Estado = 'activo'
    AND p.StockActual <= p.StockMinimo
    ORDER BY (p.StockMinimo - p.StockActual) DESC;
END
GO

PRINT 'SP sp_DashboardResumen creado.';
GO
