-- =====================================================
-- SP: Crear Pedido
-- =====================================================
-- Crea pedido con items y actualiza stock
-- =====================================================

USE MVP;
GO

CREATE OR ALTER PROCEDURE sp_CrearPedido
    @TenantId INT,
    @ClienteId INT,
    @Canal VARCHAR(20) = 'web',
    @MetodoPago VARCHAR(30) = NULL,
    @DireccionEntrega VARCHAR(500) = NULL,
    @FechaEntregaEstimada DATE = NULL,
    @Notas VARCHAR(1000) = NULL,
    @CreadoPor INT,
    @Items NVARCHAR(MAX),           -- JSON array: [{ProductoId, Cantidad, PrecioUnitario, DescuentoPorcentaje, Notas}]
    @DescontarStock BIT = 1         -- Si es FALSE, no descuenta stock (ej: cotizacion)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRANSACTION;

    DECLARE @NumeroPedido VARCHAR(20);
    DECLARE @PedidoId BIGINT;

    -- Generar numero de pedido
    EXEC sp_GenerarNumeroPedido @TenantId, @NumeroPedido OUTPUT;

    -- Crear encabezado del pedido
    INSERT INTO Pedidos (
        TenantId, ClienteId, Numero, Estado, Canal,
        MetodoPago, DireccionEntrega, FechaEntregaEstimada,
        Notas, CreadoPor
    )
    VALUES (
        @TenantId, @ClienteId, @NumeroPedido, 'pendiente', @Canal,
        @MetodoPago, @DireccionEntrega, @FechaEntregaEstimada,
        @Notas, @CreadoPor
    );

    SET @PedidoId = SCOPE_IDENTITY();

    -- Insertar items desde JSON
    INSERT INTO PedidoItems (
        PedidoId, ProductoId, Cantidad, PrecioUnitario,
        PorcentajeIVA, DescuentoPorcentaje, Subtotal, IVA, Total, Notas
    )
    SELECT
        @PedidoId,
        JSON_VALUE(item.value, '$.ProductoId'),
        JSON_VALUE(item.value, '$.Cantidad'),
        COALESCE(JSON_VALUE(item.value, '$.PrecioUnitario'), p.PrecioVenta),
        COALESCE(JSON_VALUE(item.value, '$.PorcentajeIVA'), p.PorcentajeIVA),
        COALESCE(JSON_VALUE(item.value, '$.DescuentoPorcentaje'), 0),
        -- Subtotal = (Cantidad * Precio) - Descuento
        (CAST(JSON_VALUE(item.value, '$.Cantidad') AS DECIMAL(18,3)) *
         COALESCE(CAST(JSON_VALUE(item.value, '$.PrecioUnitario') AS DECIMAL(18,2)), p.PrecioVenta)) *
         (1 - COALESCE(CAST(JSON_VALUE(item.value, '$.DescuentoPorcentaje') AS DECIMAL(5,2)), 0) / 100),
        -- IVA
        (CAST(JSON_VALUE(item.value, '$.Cantidad') AS DECIMAL(18,3)) *
         COALESCE(CAST(JSON_VALUE(item.value, '$.PrecioUnitario') AS DECIMAL(18,2)), p.PrecioVenta)) *
         (1 - COALESCE(CAST(JSON_VALUE(item.value, '$.DescuentoPorcentaje') AS DECIMAL(5,2)), 0) / 100) *
         (COALESCE(CAST(JSON_VALUE(item.value, '$.PorcentajeIVA') AS DECIMAL(5,2)), p.PorcentajeIVA) / 100),
        -- Total = Subtotal + IVA
        (CAST(JSON_VALUE(item.value, '$.Cantidad') AS DECIMAL(18,3)) *
         COALESCE(CAST(JSON_VALUE(item.value, '$.PrecioUnitario') AS DECIMAL(18,2)), p.PrecioVenta)) *
         (1 - COALESCE(CAST(JSON_VALUE(item.value, '$.DescuentoPorcentaje') AS DECIMAL(5,2)), 0) / 100) *
         (1 + COALESCE(CAST(JSON_VALUE(item.value, '$.PorcentajeIVA') AS DECIMAL(5,2)), p.PorcentajeIVA) / 100),
        JSON_VALUE(item.value, '$.Notas')
    FROM OPENJSON(@Items) AS item
    INNER JOIN Productos p ON p.Id = CAST(JSON_VALUE(item.value, '$.ProductoId') AS INT);

    -- Actualizar totales del pedido
    UPDATE Pedidos
    SET Subtotal = (SELECT SUM(Subtotal) FROM PedidoItems WHERE PedidoId = @PedidoId),
        IVA = (SELECT SUM(IVA) FROM PedidoItems WHERE PedidoId = @PedidoId),
        Total = (SELECT SUM(Total) FROM PedidoItems WHERE PedidoId = @PedidoId)
    WHERE Id = @PedidoId;

    -- Descontar stock si corresponde
    IF @DescontarStock = 1
    BEGIN
        DECLARE @ItemProductoId INT;
        DECLARE @ItemCantidad DECIMAL(18,3);

        DECLARE item_cursor CURSOR FOR
            SELECT ProductoId, Cantidad
            FROM PedidoItems
            WHERE PedidoId = @PedidoId;

        OPEN item_cursor;
        FETCH NEXT FROM item_cursor INTO @ItemProductoId, @ItemCantidad;

        WHILE @@FETCH_STATUS = 0
        BEGIN
            EXEC sp_ActualizarStockProducto
                @ProductoId = @ItemProductoId,
                @Cantidad = @ItemCantidad,
                @Tipo = 'salida',
                @Subtipo = 'venta',
                @UsuarioId = @CreadoPor,
                @PedidoId = @PedidoId;

            FETCH NEXT FROM item_cursor INTO @ItemProductoId, @ItemCantidad;
        END

        CLOSE item_cursor;
        DEALLOCATE item_cursor;
    END

    COMMIT;

    -- Retornar pedido creado
    SELECT
        p.Id,
        p.Numero,
        p.Estado,
        p.Canal,
        p.Subtotal,
        p.IVA,
        p.Total,
        p.CreadoEn,
        c.Nombre AS ClienteNombre
    FROM Pedidos p
    INNER JOIN Clientes c ON p.ClienteId = c.Id
    WHERE p.Id = @PedidoId;
END
GO

PRINT 'SP sp_CrearPedido creado.';
GO
