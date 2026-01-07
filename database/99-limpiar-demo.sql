-- =====================================================
-- MVP - Script 99: Limpiar Datos Demo
-- =====================================================
-- Elimina todos los datos del tenant DEMO
-- EJECUTAR SOLO UNA VEZ para limpiar la BD
-- =====================================================

USE MVP;
GO

PRINT 'Iniciando limpieza de datos demo...';
GO

DECLARE @TenantId INT = (SELECT Id FROM Tenants WHERE Codigo = 'DEMO');

IF @TenantId IS NULL
BEGIN
    PRINT 'No existe tenant DEMO. Nada que limpiar.';
    RETURN;
END

-- Eliminar en orden correcto por dependencias FK

-- 1. Pedidos y relacionados
DELETE FROM PedidoItems WHERE PedidoId IN (SELECT Id FROM Pedidos WHERE TenantId = @TenantId);
DELETE FROM Movimientos WHERE TenantId = @TenantId;
DELETE FROM Pedidos WHERE TenantId = @TenantId;
PRINT 'Pedidos y movimientos eliminados.';

-- 2. Productos y bodegas
DELETE FROM ProductoBodegas WHERE ProductoId IN (SELECT Id FROM Productos WHERE TenantId = @TenantId);
DELETE FROM TransferenciaItems WHERE TransferenciaId IN (SELECT Id FROM Transferencias WHERE TenantId = @TenantId);
DELETE FROM Transferencias WHERE TenantId = @TenantId;
DELETE FROM Productos WHERE TenantId = @TenantId;
DELETE FROM Bodegas WHERE TenantId = @TenantId;
PRINT 'Productos y bodegas eliminados.';

-- 3. Categorias
DELETE FROM Categorias WHERE TenantId = @TenantId;
PRINT 'Categorias eliminadas.';

-- 4. Clientes
DELETE FROM WhatsAppMensajes WHERE ConversacionId IN (SELECT Id FROM WhatsAppConversaciones WHERE TenantId = @TenantId);
DELETE FROM WhatsAppConversaciones WHERE TenantId = @TenantId;
DELETE FROM Clientes WHERE TenantId = @TenantId;
PRINT 'Clientes eliminados.';

-- 5. IA y conversaciones
DELETE FROM MensajesIA WHERE ConversacionId IN (SELECT Id FROM ConversacionesIA WHERE TenantId = @TenantId);
DELETE FROM ConversacionesIA WHERE TenantId = @TenantId;
PRINT 'Conversaciones IA eliminadas.';

-- 6. Notificaciones y reportes
DELETE FROM Notificaciones WHERE TenantId = @TenantId;
DELETE FROM ReporteEnvios WHERE ReporteProgramadoId IN (SELECT Id FROM ReportesProgramados WHERE TenantId = @TenantId);
DELETE FROM ReportesProgramados WHERE TenantId = @TenantId;
DELETE FROM AuditLog WHERE TenantId = @TenantId;
PRINT 'Notificaciones y reportes eliminados.';

-- 7. Usuarios y sesiones
DELETE FROM RefreshTokens WHERE UsuarioId IN (SELECT Id FROM Usuarios WHERE TenantId = @TenantId);
DELETE FROM Usuarios WHERE TenantId = @TenantId;
PRINT 'Usuarios eliminados.';

-- 8. WhatsApp
DELETE FROM WhatsAppSesiones WHERE TenantId = @TenantId;
PRINT 'Sesiones WhatsApp eliminadas.';

-- 9. Pagos y suscripciones
DELETE FROM Pagos WHERE TenantId = @TenantId;
DELETE FROM MetodosPago WHERE TenantId = @TenantId;
DELETE FROM Suscripciones WHERE TenantId = @TenantId;
PRINT 'Pagos y suscripciones eliminadas.';

-- 10. Configuracion del tenant
DELETE FROM TenantConfiguracion WHERE TenantId = @TenantId;
DELETE FROM TenantModulos WHERE TenantId = @TenantId;
PRINT 'Configuracion del tenant eliminada.';

-- 11. Tenant
DELETE FROM Tenants WHERE Id = @TenantId;
PRINT 'Tenant DEMO eliminado.';

PRINT '===========================================';
PRINT 'Limpieza de datos demo completada!';
PRINT '===========================================';
GO
