-- =====================================================
-- MVP - Script 05: Indices Adicionales de Performance
-- =====================================================
-- Indices compuestos y optimizaciones
-- =====================================================

USE MVP;
GO

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

-- =====================================================
-- INDICES PARA BUSQUEDAS FRECUENTES
-- =====================================================

-- Productos: Busqueda por nombre parcial (LIKE)
CREATE INDEX IX_Productos_BusquedaNombre
    ON Productos(TenantId, Estado, Nombre);

-- Productos: Filtro por categoria y estado
CREATE INDEX IX_Productos_CategoriaEstado
    ON Productos(TenantId, CategoriaId, Estado)
    INCLUDE (Nombre, PrecioVenta, StockActual);

-- Pedidos: Dashboard - pedidos recientes
CREATE INDEX IX_Pedidos_Dashboard
    ON Pedidos(TenantId, Estado, CreadoEn DESC)
    INCLUDE (Numero, ClienteId, Total);

-- Pedidos: Por cliente
CREATE INDEX IX_Pedidos_ClienteHistorial
    ON Pedidos(ClienteId, CreadoEn DESC)
    INCLUDE (Numero, Estado, Total);

-- Movimientos: Reporte de movimientos por rango de fecha
CREATE INDEX IX_Movimientos_Reporte
    ON Movimientos(TenantId, CreadoEn)
    INCLUDE (ProductoId, Tipo, Cantidad);

-- Clientes: Busqueda por nombre
CREATE INDEX IX_Clientes_BusquedaNombre
    ON Clientes(TenantId, Estado, Nombre);

-- =====================================================
-- INDICES PARA ALERTAS DE STOCK
-- =====================================================

-- Productos activos con stock (para consultar alertas de stock bajo)
-- Nota: No se puede usar StockActual <= StockMinimo en filtro (comparacion entre columnas)
CREATE INDEX IX_Productos_AlertaStock
    ON Productos(TenantId, StockActual, StockMinimo)
    WHERE Estado = 'activo';

-- =====================================================
-- INDICES PARA REPORTES
-- =====================================================

-- Pedidos por fecha para reportes de ventas
CREATE INDEX IX_Pedidos_ReporteVentas
    ON Pedidos(TenantId, CreadoEn, Estado)
    INCLUDE (Total, IVA, Subtotal);

-- PedidoItems para productos mas vendidos
CREATE INDEX IX_PedidoItems_ProductoVendido
    ON PedidoItems(ProductoId)
    INCLUDE (Cantidad, Total);

-- =====================================================
-- INDICES PARA AUTENTICACION
-- =====================================================

-- Usuarios: Login rapido
CREATE INDEX IX_Usuarios_Login
    ON Usuarios(Email, Estado)
    INCLUDE (PasswordHash, TenantId, Nombre, Rol);

-- RefreshTokens: Validacion
CREATE INDEX IX_RefreshTokens_Validacion
    ON RefreshTokens(Token, Revocado, Expira);

-- =====================================================
-- INDICES PARA WHATSAPP
-- =====================================================

-- Conversaciones activas
CREATE INDEX IX_WhatsAppConversaciones_Activas
    ON WhatsAppConversaciones(TenantId, Estado, UltimoMensajeEn DESC)
    WHERE Estado = 'abierta';

-- =====================================================
-- INDICES PARA NOTIFICACIONES
-- =====================================================

-- Notificaciones no leidas
CREATE INDEX IX_Notificaciones_NoLeidas
    ON Notificaciones(UsuarioId, CreadoEn DESC)
    WHERE Leida = 0;

PRINT 'Indices adicionales creados exitosamente.';
GO
