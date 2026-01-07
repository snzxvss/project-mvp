-- =====================================================
-- MVP - Script Maestro
-- =====================================================
-- Ejecuta todos los scripts en orden
-- Usar con sqlcmd o desde SSMS
-- =====================================================

PRINT '================================================';
PRINT '  MVP - Instalacion de Base de Datos';
PRINT '  Iniciando...';
PRINT '================================================';
PRINT '';

-- Nota: Este script asume que se ejecuta desde la carpeta database/
-- Si usas sqlcmd: sqlcmd -S localhost -E -i RUN-ALL.sql

-- Para ejecutar cada archivo individualmente, usa:
-- :r 01-create-database.sql
-- :r 02-tables-system.sql
-- etc.

PRINT 'IMPORTANTE: Ejecutar los scripts en este orden:';
PRINT '';
PRINT '1. 01-create-database.sql   - Crear base de datos MVP';
PRINT '2. 02-tables-system.sql     - Tablas de sistema (Tenants, Usuarios)';
PRINT '3. 03-tables-business.sql   - Tablas de negocio (Productos, Pedidos)';
PRINT '4. 04-tables-audit.sql      - Tablas de auditoria y WhatsApp';
PRINT '5. 05-indexes.sql           - Indices de performance';
PRINT '6. 06-fulltext.sql          - Busqueda full-text (opcional)';
PRINT '7. procedures/*.sql         - Stored procedures';
PRINT '8. 07-seed-roles.sql        - Planes y modulos';
PRINT '9. 08-seed-demo-tenant.sql  - Tenant de prueba';
PRINT '10. 09-seed-demo-data.sql   - Datos de prueba';
PRINT '';
PRINT '================================================';
PRINT '';
PRINT 'Comando sugerido con sqlcmd:';
PRINT '';
PRINT '  sqlcmd -S localhost -E -i 01-create-database.sql';
PRINT '  sqlcmd -S localhost -E -i 02-tables-system.sql';
PRINT '  sqlcmd -S localhost -E -i 03-tables-business.sql';
PRINT '  sqlcmd -S localhost -E -i 04-tables-audit.sql';
PRINT '  sqlcmd -S localhost -E -i 05-indexes.sql';
PRINT '  sqlcmd -S localhost -E -i 06-fulltext.sql';
PRINT '  sqlcmd -S localhost -E -i procedures\sp_GenerarNumeroPedido.sql';
PRINT '  sqlcmd -S localhost -E -i procedures\sp_ActualizarStockProducto.sql';
PRINT '  sqlcmd -S localhost -E -i procedures\sp_BuscarProductos.sql';
PRINT '  sqlcmd -S localhost -E -i procedures\sp_CrearPedido.sql';
PRINT '  sqlcmd -S localhost -E -i procedures\sp_ProductosRecurrentesCliente.sql';
PRINT '  sqlcmd -S localhost -E -i procedures\sp_DashboardResumen.sql';
PRINT '  sqlcmd -S localhost -E -i 07-seed-roles.sql';
PRINT '  sqlcmd -S localhost -E -i 08-seed-demo-tenant.sql';
PRINT '  sqlcmd -S localhost -E -i 09-seed-demo-data.sql';
PRINT '';
PRINT '================================================';
GO
