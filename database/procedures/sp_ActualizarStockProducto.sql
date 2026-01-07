-- =====================================================
-- SP: Actualizar Stock de Producto
-- =====================================================
-- Actualiza stock y registra movimiento atomicamente
-- =====================================================

USE MVP;
GO

CREATE OR ALTER PROCEDURE sp_ActualizarStockProducto
    @ProductoId INT,
    @Cantidad DECIMAL(18,3),
    @Tipo VARCHAR(20),              -- entrada, salida
    @Subtipo VARCHAR(30),           -- compra, venta, ajuste_positivo, ajuste_negativo, devolucion, transferencia
    @UsuarioId INT,
    @PedidoId BIGINT = NULL,
    @BodegaId INT = NULL,
    @CostoUnitario DECIMAL(18,2) = NULL,
    @NumeroDocumento VARCHAR(50) = NULL,
    @Lote VARCHAR(50) = NULL,
    @Notas VARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRANSACTION;

    DECLARE @StockAnterior DECIMAL(18,3);
    DECLARE @StockNuevo DECIMAL(18,3);
    DECLARE @TenantId INT;

    -- Obtener stock actual con bloqueo
    SELECT @StockAnterior = StockActual, @TenantId = TenantId
    FROM Productos WITH (UPDLOCK, HOLDLOCK)
    WHERE Id = @ProductoId;

    IF @TenantId IS NULL
    BEGIN
        RAISERROR('Producto no encontrado', 16, 1);
        ROLLBACK;
        RETURN;
    END

    -- Calcular nuevo stock
    IF @Tipo = 'entrada'
        SET @StockNuevo = @StockAnterior + @Cantidad;
    ELSE IF @Tipo = 'salida'
        SET @StockNuevo = @StockAnterior - @Cantidad;
    ELSE
    BEGIN
        RAISERROR('Tipo de movimiento invalido. Use: entrada, salida', 16, 1);
        ROLLBACK;
        RETURN;
    END

    -- Validar stock negativo (solo para salidas)
    IF @StockNuevo < 0
    BEGIN
        DECLARE @ErrorMsg NVARCHAR(500) = 'Stock insuficiente. Stock actual: ' + CAST(@StockAnterior AS VARCHAR) + ', Cantidad solicitada: ' + CAST(@Cantidad AS VARCHAR);
        RAISERROR(@ErrorMsg, 16, 1);
        ROLLBACK;
        RETURN;
    END

    -- Actualizar stock del producto
    UPDATE Productos
    SET StockActual = @StockNuevo,
        ActualizadoEn = GETDATE()
    WHERE Id = @ProductoId;

    -- Registrar movimiento
    INSERT INTO Movimientos (
        TenantId, ProductoId, BodegaId, Tipo, Subtipo,
        Cantidad, StockAnterior, StockNuevo, CostoUnitario,
        PedidoId, NumeroDocumento, Lote, Notas, CreadoPor
    )
    VALUES (
        @TenantId, @ProductoId, @BodegaId, @Tipo, @Subtipo,
        @Cantidad, @StockAnterior, @StockNuevo, @CostoUnitario,
        @PedidoId, @NumeroDocumento, @Lote, @Notas, @UsuarioId
    );

    -- Si es multi-bodega, actualizar ProductoBodegas tambien
    IF @BodegaId IS NOT NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM ProductoBodegas WHERE ProductoId = @ProductoId AND BodegaId = @BodegaId)
        BEGIN
            UPDATE ProductoBodegas
            SET Stock = Stock + CASE WHEN @Tipo = 'entrada' THEN @Cantidad ELSE -@Cantidad END
            WHERE ProductoId = @ProductoId AND BodegaId = @BodegaId;
        END
        ELSE
        BEGIN
            -- Crear registro si no existe
            INSERT INTO ProductoBodegas (ProductoId, BodegaId, Stock)
            VALUES (@ProductoId, @BodegaId, CASE WHEN @Tipo = 'entrada' THEN @Cantidad ELSE 0 END);
        END
    END

    -- Verificar si stock quedo bajo minimo y crear notificacion
    DECLARE @StockMinimo DECIMAL(18,3);
    DECLARE @NombreProducto VARCHAR(200);

    SELECT @StockMinimo = StockMinimo, @NombreProducto = Nombre
    FROM Productos WHERE Id = @ProductoId;

    IF @StockNuevo <= @StockMinimo AND @StockAnterior > @StockMinimo
    BEGIN
        INSERT INTO Notificaciones (TenantId, Tipo, Titulo, Mensaje, Icono, Url)
        VALUES (
            @TenantId,
            'stock_bajo',
            'Stock bajo: ' + @NombreProducto,
            'El producto "' + @NombreProducto + '" tiene stock bajo (' + CAST(@StockNuevo AS VARCHAR) + ' unidades)',
            'alert-triangle',
            '/inventario/productos/' + CAST(@ProductoId AS VARCHAR)
        );
    END

    COMMIT;

    -- Retornar nuevo stock
    SELECT @StockNuevo AS NuevoStock;
END
GO

PRINT 'SP sp_ActualizarStockProducto creado.';
GO
