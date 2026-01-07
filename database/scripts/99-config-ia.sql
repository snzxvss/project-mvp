-- =====================================================
-- Script: 99-config-ia.sql
-- Descripción: Configuraciones de IA para el MCP Server
-- Fecha: 2025-01-06
-- =====================================================

USE MVP;
GO

-- =====================================================
-- Agregar configuraciones de IA a ConfiguracionesGlobales
-- =====================================================

-- Verificar si ya existen las configuraciones
IF NOT EXISTS (SELECT 1 FROM ConfiguracionesGlobales WHERE Clave = 'IA:GroqApiKey')
BEGIN
    INSERT INTO ConfiguracionesGlobales (Clave, Valor, EsSecreto, Descripcion)
    VALUES ('IA:GroqApiKey', NULL, 1, 'API Key de GROQ (definir via secreto de entorno)');
    PRINT 'Configuración IA:GroqApiKey agregada';
END

IF NOT EXISTS (SELECT 1 FROM ConfiguracionesGlobales WHERE Clave = 'IA:OpenAIApiKey')
BEGIN
    INSERT INTO ConfiguracionesGlobales (Clave, Valor, EsSecreto, Descripcion)
    VALUES ('IA:OpenAIApiKey', NULL, 1, 'API Key de OpenAI (opcional)');
    PRINT 'Configuración IA:OpenAIApiKey agregada';
END

IF NOT EXISTS (SELECT 1 FROM ConfiguracionesGlobales WHERE Clave = 'IA:DefaultProvider')
BEGIN
    INSERT INTO ConfiguracionesGlobales (Clave, Valor, EsSecreto, Descripcion)
    VALUES ('IA:DefaultProvider', 'groq', 0, 'Proveedor LLM por defecto (groq/openai)');
    PRINT 'Configuración IA:DefaultProvider agregada';
END

IF NOT EXISTS (SELECT 1 FROM ConfiguracionesGlobales WHERE Clave = 'IA:DefaultModel')
BEGIN
    INSERT INTO ConfiguracionesGlobales (Clave, Valor, EsSecreto, Descripcion)
    VALUES ('IA:DefaultModel', 'llama-3.1-70b-versatile', 0, 'Modelo LLM por defecto');
    PRINT 'Configuración IA:DefaultModel agregada';
END

-- =====================================================
-- Configuraciones adicionales del MCP
-- =====================================================

IF NOT EXISTS (SELECT 1 FROM ConfiguracionesGlobales WHERE Clave = 'MCP:SessionTTL')
BEGIN
    INSERT INTO ConfiguracionesGlobales (Clave, Valor, EsSecreto, Descripcion)
    VALUES ('MCP:SessionTTL', '3600', 0, 'TTL de sesiones MCP en segundos (default: 1 hora)');
    PRINT 'Configuración MCP:SessionTTL agregada';
END

IF NOT EXISTS (SELECT 1 FROM ConfiguracionesGlobales WHERE Clave = 'MCP:MaxMensajesHistorial')
BEGIN
    INSERT INTO ConfiguracionesGlobales (Clave, Valor, EsSecreto, Descripcion)
    VALUES ('MCP:MaxMensajesHistorial', '20', 0, 'Máximo de mensajes en historial de sesión');
    PRINT 'Configuración MCP:MaxMensajesHistorial agregada';
END

IF NOT EXISTS (SELECT 1 FROM ConfiguracionesGlobales WHERE Clave = 'MCP:LimiteIAProMes')
BEGIN
    INSERT INTO ConfiguracionesGlobales (Clave, Valor, EsSecreto, Descripcion)
    VALUES ('MCP:LimiteIAProMes', '500', 0, 'Límite de mensajes IA por mes para plan Pro');
    PRINT 'Configuración MCP:LimiteIAProMes agregada';
END

-- =====================================================
-- Verificar configuraciones
-- =====================================================

SELECT
    Clave,
    CASE WHEN EsSecreto = 1 THEN '***SECRETO***' ELSE Valor END AS Valor,
    Descripcion
FROM ConfiguracionesGlobales
WHERE Clave LIKE 'IA:%' OR Clave LIKE 'MCP:%'
ORDER BY Clave;

GO

PRINT 'Script 99-config-ia.sql ejecutado exitosamente';
