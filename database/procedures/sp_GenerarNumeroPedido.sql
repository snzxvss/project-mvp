-- =====================================================
-- SP: Generar Numero de Pedido
-- =====================================================
-- Genera numero secuencial por tenant y anio
-- Formato: PED-2025-00001
-- =====================================================

USE MVP;
GO

CREATE OR ALTER PROCEDURE sp_GenerarNumeroPedido
    @TenantId INT,
    @Numero VARCHAR(20) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Anio VARCHAR(4) = CAST(YEAR(GETDATE()) AS VARCHAR(4));
    DECLARE @Secuencial INT;
    DECLARE @Prefijo VARCHAR(10);

    -- Obtener prefijo personalizado del tenant (si existe)
    SELECT @Prefijo = Valor
    FROM TenantConfiguracion
    WHERE TenantId = @TenantId AND Clave = 'prefijo_pedido';

    IF @Prefijo IS NULL
        SET @Prefijo = 'PED';

    -- Obtener siguiente secuencial del anio (con bloqueo para evitar duplicados)
    SELECT @Secuencial = ISNULL(MAX(
        TRY_CAST(RIGHT(Numero, 5) AS INT)
    ), 0) + 1
    FROM Pedidos WITH (UPDLOCK, HOLDLOCK)
    WHERE TenantId = @TenantId
    AND Numero LIKE @Prefijo + '-' + @Anio + '-%';

    -- Construir numero
    SET @Numero = @Prefijo + '-' + @Anio + '-' + RIGHT('00000' + CAST(@Secuencial AS VARCHAR), 5);
END
GO

PRINT 'SP sp_GenerarNumeroPedido creado.';
GO
