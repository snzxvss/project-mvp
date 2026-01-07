# =====================================================
# MVP - Configuracion de Base de Datos (EJEMPLO)
# =====================================================
# Copia este archivo a config.ps1 y edita los valores
# =====================================================

# -----------------------------------------------------
# SERVIDOR SQL SERVER
# -----------------------------------------------------

# Servidor e instancia
$DB_SERVER = "localhost"
$DB_INSTANCE = ""                   # Ej: "SQLEXPRESS", "DESARROLLO9", o vacio para instancia default

# Servidor completo (no modificar)
$DB_SERVER_FULL = if ($DB_INSTANCE) { "$DB_SERVER\$DB_INSTANCE" } else { $DB_SERVER }

# -----------------------------------------------------
# TIPO DE AUTENTICACION
# -----------------------------------------------------

# true  = Windows Authentication (Trusted Connection)
# false = SQL Server Authentication (usuario/clave)
$DB_USE_WINDOWS_AUTH = $true

# -----------------------------------------------------
# CREDENCIALES SQL SERVER (solo si $DB_USE_WINDOWS_AUTH = $false)
# -----------------------------------------------------

$DB_USER = "sa"
$DB_PASSWORD = "TuPasswordSeguro123!"

# -----------------------------------------------------
# NOMBRE DE LA BASE DE DATOS
# -----------------------------------------------------

$DB_NAME = "MVP"

# -----------------------------------------------------
# OPCIONES DE INSTALACION
# -----------------------------------------------------

# Incluir datos demo (tenant, productos, clientes de prueba)
$INCLUDE_DEMO_DATA = $true

# Intentar configurar Full-Text Search (puede fallar si no esta instalado)
$ENABLE_FULLTEXT = $true

# -----------------------------------------------------
# FUNCION AUXILIAR - Construir parametros de sqlcmd
# -----------------------------------------------------

function Get-SqlCmdParams {
    if ($DB_USE_WINDOWS_AUTH) {
        # Windows Authentication
        return @("-S", $DB_SERVER_FULL, "-E")
    } else {
        # SQL Server Authentication
        return @("-S", $DB_SERVER_FULL, "-U", $DB_USER, "-P", $DB_PASSWORD)
    }
}

# -----------------------------------------------------
# MOSTRAR CONFIGURACION (para debug)
# -----------------------------------------------------

function Show-DbConfig {
    Write-Host ""
    Write-Host "Configuracion de Base de Datos:" -ForegroundColor Yellow
    Write-Host "  Servidor: $DB_SERVER_FULL" -ForegroundColor White
    Write-Host "  Base de datos: $DB_NAME" -ForegroundColor White
    if ($DB_USE_WINDOWS_AUTH) {
        Write-Host "  Autenticacion: Windows (Trusted Connection)" -ForegroundColor White
    } else {
        Write-Host "  Autenticacion: SQL Server ($DB_USER)" -ForegroundColor White
    }
    Write-Host "  Datos demo: $(if ($INCLUDE_DEMO_DATA) { 'Si' } else { 'No' })" -ForegroundColor White
    Write-Host ""
}
