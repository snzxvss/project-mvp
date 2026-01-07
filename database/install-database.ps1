# =====================================================
# MVP - Script de Instalacion de Base de Datos
# =====================================================
# Ejecuta todos los scripts SQL en orden
# Configuracion en: config.ps1
# =====================================================

$ErrorActionPreference = "Stop"

# Colores
function Write-Info { Write-Host "[INFO] $args" -ForegroundColor Cyan }
function Write-Success { Write-Host "[OK] $args" -ForegroundColor Green }
function Write-Warn { Write-Host "[WARN] $args" -ForegroundColor Yellow }
function Write-Err { Write-Host "[ERROR] $args" -ForegroundColor Red }

# Banner
Write-Host ""
Write-Host "========================================" -ForegroundColor Magenta
Write-Host "   MVP - Instalacion de Base de Datos   " -ForegroundColor Magenta
Write-Host "========================================" -ForegroundColor Magenta

# Ir a la carpeta database
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptPath

# Cargar configuracion
$configFile = Join-Path $scriptPath "config.ps1"
if (Test-Path $configFile) {
    . $configFile
    Write-Success "Configuracion cargada desde config.ps1"
} else {
    Write-Err "No se encontro config.ps1"
    Write-Info "Copia config.example.ps1 a config.ps1 y configura tus valores."
    exit 1
}

# Mostrar configuracion
Show-DbConfig

# Verificar sqlcmd
$sqlcmd = Get-Command sqlcmd -ErrorAction SilentlyContinue
if (-not $sqlcmd) {
    Write-Err "sqlcmd no encontrado en PATH."
    Write-Info "Instala SQL Server Management Studio o las herramientas de linea de comandos."
    exit 1
}
Write-Success "sqlcmd encontrado."

# Obtener parametros de conexion
$sqlParams = Get-SqlCmdParams

# Verificar conexion
Write-Info "Verificando conexion al servidor..."
$testResult = & sqlcmd @sqlParams -Q "SELECT 1" -h -1 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Err "No se pudo conectar al servidor: $DB_SERVER_FULL"
    Write-Host $testResult -ForegroundColor Red
    exit 1
}
Write-Success "Conexion exitosa a $DB_SERVER_FULL"
Write-Host ""

# Funcion para ejecutar script SQL
function Invoke-SqlScript {
    param([string]$ScriptPath)

    if (Test-Path $ScriptPath) {
        $scriptName = Split-Path -Leaf $ScriptPath
        Write-Info "Ejecutando: $scriptName"

        & sqlcmd @sqlParams -i $ScriptPath -b

        if ($LASTEXITCODE -ne 0) {
            Write-Err "Error en: $scriptName"
            return $false
        }
        Write-Success "Completado: $scriptName"
        return $true
    } else {
        Write-Warn "No encontrado: $ScriptPath"
        return $true
    }
}

# Lista de scripts en orden
$scripts = @(
    "01-create-database.sql",
    "02-tables-system.sql",
    "03-tables-business.sql",
    "04-tables-audit.sql",
    "05-indexes.sql",
    "procedures\sp_GenerarNumeroPedido.sql",
    "procedures\sp_ActualizarStockProducto.sql",
    "procedures\sp_BuscarProductos.sql",
    "procedures\sp_CrearPedido.sql",
    "procedures\sp_ProductosRecurrentesCliente.sql",
    "procedures\sp_DashboardResumen.sql"
)

# Scripts de seed
$seedScripts = @(
    "07-seed-roles.sql",
    "08-seed-demo-tenant.sql",
    "09-seed-demo-data.sql"
)

# Ejecutar scripts principales
Write-Host "--- Creando estructura de base de datos ---" -ForegroundColor Yellow
foreach ($script in $scripts) {
    $result = Invoke-SqlScript -ScriptPath $script
    if (-not $result) {
        Write-Err "Instalacion detenida por error."
        exit 1
    }
}

# Full-text (opcional)
if ($ENABLE_FULLTEXT) {
    Write-Host ""
    Write-Host "--- Configurando Full-Text Search ---" -ForegroundColor Yellow
    Write-Info "Intentando configurar Full-Text Search..."
    & sqlcmd @sqlParams -i "06-fulltext.sql" -b 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Full-Text Search configurado."
    } else {
        Write-Warn "Full-Text Search no disponible (es opcional)."
    }
}

# Ejecutar seeds
if ($INCLUDE_DEMO_DATA) {
    Write-Host ""
    Write-Host "--- Insertando datos iniciales ---" -ForegroundColor Yellow

    foreach ($script in $seedScripts) {
        $result = Invoke-SqlScript -ScriptPath $script
        if (-not $result) {
            Write-Err "Instalacion detenida por error en seed."
            exit 1
        }
    }
} else {
    Write-Warn "Saltando datos demo (INCLUDE_DEMO_DATA = false)"
}

# Resumen final
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "   INSTALACION COMPLETADA              " -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

Write-Host "Base de datos: $DB_NAME" -ForegroundColor Yellow
Write-Host "Servidor: $DB_SERVER_FULL" -ForegroundColor Yellow
Write-Host ""

if ($INCLUDE_DEMO_DATA) {
    Write-Host "Usuarios de prueba:" -ForegroundColor Yellow
    Write-Host "  Super Admin:  admin@mvp.com / Admin123!" -ForegroundColor White
    Write-Host "  Tenant Admin: admin@demo.com / Demo123!" -ForegroundColor White
    Write-Host "  Vendedor:     vendedor@demo.com / Demo123!" -ForegroundColor White
    Write-Host ""
}

Write-Host "Conexion para appsettings.json:" -ForegroundColor Yellow
if ($DB_USE_WINDOWS_AUTH) {
    Write-Host "  Server=$DB_SERVER_FULL;Database=$DB_NAME;Trusted_Connection=True;TrustServerCertificate=True;" -ForegroundColor Cyan
} else {
    Write-Host "  Server=$DB_SERVER_FULL;Database=$DB_NAME;User Id=$DB_USER;Password=***;TrustServerCertificate=True;" -ForegroundColor Cyan
}
Write-Host ""

Write-Host "Siguiente paso: Configurar connection string en el proyecto .NET" -ForegroundColor Cyan
Write-Host ""
