-- =====================================================
-- MVP - Script 07: Datos Iniciales - Planes y Modulos
-- =====================================================
-- Configuracion inicial de la plataforma
-- =====================================================

USE MVP;
GO

-- =====================================================
-- PLANES
-- =====================================================

-- Limpiar datos existentes (solo en desarrollo)
DELETE FROM PlanModulos;
DELETE FROM Modulos;
DELETE FROM Planes;
GO

-- Reiniciar identidad
DBCC CHECKIDENT ('Planes', RESEED, 0);
DBCC CHECKIDENT ('Modulos', RESEED, 0);
GO

INSERT INTO Planes (Codigo, Nombre, Descripcion, Precio, PrecioAnual, MaxUsuarios, MaxProductos, Orden) VALUES
('gratuito', 'Gratuito', 'Ideal para empezar. Inventario basico sin costo.', 0, 0, 2, 100, 1),
('pro', 'Pro', 'Para negocios en crecimiento. IA y reportes avanzados.', 80000, 800000, 5, NULL, 2),
('enterprise', 'Enterprise', 'Solucion completa. WhatsApp, multi-bodega y soporte prioritario.', 150000, 1500000, NULL, NULL, 3);

PRINT 'Planes insertados.';
GO

-- =====================================================
-- MODULOS
-- =====================================================

INSERT INTO Modulos (Codigo, Nombre, Descripcion, Icono, RequiereConfiguracion, Orden) VALUES
('inventario', 'Inventario', 'Gestion de productos, stock y movimientos', 'package', 0, 1),
('clientes', 'Clientes', 'Registro y gestion de clientes', 'users', 0, 2),
('pedidos', 'Pedidos', 'Creacion y seguimiento de pedidos', 'clipboard-list', 0, 3),
('reportes_basicos', 'Reportes Basicos', 'Stock actual, alertas, ventas del dia', 'chart-bar', 0, 4),
('ia_asistente', 'IA Asistente', 'Asistente inteligente para vendedores', 'sparkles', 0, 5),
('reportes_avanzados', 'Reportes Avanzados', 'Analisis detallado, exportacion, programacion', 'chart-pie', 0, 6),
('whatsapp', 'WhatsApp Bot', 'Bot para pedidos y consultas por WhatsApp', 'message-circle', 1, 7),
('multi_bodega', 'Multi-bodega', 'Gestion de multiples ubicaciones', 'warehouse', 0, 8);

PRINT 'Modulos insertados.';
GO

-- =====================================================
-- PLAN-MODULOS (Que modulos incluye cada plan)
-- =====================================================

-- Plan Gratuito: modulos basicos
INSERT INTO PlanModulos (PlanId, ModuloId)
SELECT p.Id, m.Id
FROM Planes p, Modulos m
WHERE p.Codigo = 'gratuito'
AND m.Codigo IN ('inventario', 'clientes', 'pedidos', 'reportes_basicos');

-- Plan Pro: + IA y reportes avanzados
INSERT INTO PlanModulos (PlanId, ModuloId)
SELECT p.Id, m.Id
FROM Planes p, Modulos m
WHERE p.Codigo = 'pro'
AND m.Codigo IN ('inventario', 'clientes', 'pedidos', 'reportes_basicos', 'ia_asistente', 'reportes_avanzados');

-- Plan Enterprise: todos los modulos
INSERT INTO PlanModulos (PlanId, ModuloId)
SELECT p.Id, m.Id
FROM Planes p, Modulos m
WHERE p.Codigo = 'enterprise';

PRINT 'Relaciones Plan-Modulos insertadas.';
GO

-- =====================================================
-- SUPER ADMIN INICIAL
-- =====================================================

-- Password: Admin123! (hasheado con BCrypt)
-- En produccion, cambiar inmediatamente
INSERT INTO SuperAdmins (Email, PasswordHash, Nombre, Rol)
VALUES ('admin@mvp.com', '$2a$11$K8aVZAWxwRqYWgx3YhkjPOuPVK3sAL8QVp5V5Zxgvq5JQzPKzKzKe', 'Administrador', 'admin');

PRINT 'Super Admin inicial creado (admin@mvp.com / Admin123!).';
GO

-- =====================================================
-- VERIFICACION
-- =====================================================

SELECT 'Planes' AS Tabla, COUNT(*) AS Registros FROM Planes
UNION ALL
SELECT 'Modulos', COUNT(*) FROM Modulos
UNION ALL
SELECT 'PlanModulos', COUNT(*) FROM PlanModulos
UNION ALL
SELECT 'SuperAdmins', COUNT(*) FROM SuperAdmins;

PRINT 'Seed de roles completado.';
GO
