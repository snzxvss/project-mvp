<#
.SYNOPSIS
    Script de configuracion inicial del proyecto MVP.

.DESCRIPTION
    Este script configura todo el entorno de desarrollo:
    - Verifica requisitos (.NET, Node.js, Docker, SQL Server)
    - Inicia Redis con Docker
    - Crea la base de datos
    - Restaura paquetes NuGet

.NOTES
    Proyecto: MVP
    Ejecutar desde la raiz del proyecto
#>

$ErrorActionPreference = "Continue"

# Colores para output
function Write-Info { Write-Host "[INFO] $args" -ForegroundColor Cyan }
function Write-Success { Write-Host "[OK] $args" -ForegroundColor Green }
function Write-Warn { Write-Host "[WARN] $args" -ForegroundColor Yellow }
function Write-Err { Write-Host "[ERROR] $args" -ForegroundColor Red }
function Write-Step { Write-Host "`n=== $args ===" -ForegroundColor Magenta }

# Ir a la raiz del proyecto
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptPath
Set-Location $projectRoot

# Banner
Clear-Host
Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║                                                           ║" -ForegroundColor Cyan
Write-Host "║   Proyecto MVP                                           ║" -ForegroundColor Cyan
Write-Host "║   Script de Configuracion Inicial                        ║" -ForegroundColor Cyan
Write-Host "║                                                           ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""
Write-Info "Directorio del proyecto: $projectRoot"

# ============================================
# 1. VERIFICAR REQUISITOS
# ============================================
Write-Step "VERIFICANDO REQUISITOS"

$requisitosOk = $true

# .NET SDK
Write-Info "Verificando .NET SDK..."
$dotnetVersion = dotnet --version 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Success ".NET SDK: $dotnetVersion"
} else {
    Write-Err ".NET SDK no encontrado. Descargar de: https://dotnet.microsoft.com/download"
    $requisitosOk = $false
}

# Node.js
Write-Info "Verificando Node.js..."
$nodeVersion = node --version 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Success "Node.js: $nodeVersion"
} else {
    Write-Warn "Node.js no encontrado. Necesario para frontend y MCP."
    Write-Warn "Descargar de: https://nodejs.org/"
}

# Docker
Write-Info "Verificando Docker..."
$dockerVersion = docker --version 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Success "Docker: $dockerVersion"

    # Verificar si Docker esta corriendo
    $dockerRunning = docker info 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Docker Desktop esta corriendo."
    } else {
        Write-Warn "Docker instalado pero no esta corriendo."
        Write-Warn "Inicia Docker Desktop y ejecuta este script de nuevo."
        $requisitosOk = $false
    }
} else {
    Write-Err "Docker no encontrado."
    Write-Info "Ejecuta: .\scripts\install-docker.ps1 (como Administrador)"
    $requisitosOk = $false
}

# SQL Server
Write-Info "Verificando SQL Server..."
$sqlcmd = Get-Command sqlcmd -ErrorAction SilentlyContinue
if ($sqlcmd) {
    # Intentar conectar
    $testConnection = sqlcmd -S localhost -Q "SELECT 1" -h -1 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Success "SQL Server: Conectado a localhost"
    } else {
        Write-Warn "SQL Server instalado pero no se puede conectar a localhost."
        Write-Warn "Verifica que el servicio este corriendo."
    }
} else {
    # Intentar con LocalDB
    $localdb = sqllocaldb info 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Success "SQL Server LocalDB disponible"
    } else {
        Write-Warn "sqlcmd no encontrado en PATH."
        Write-Warn "Verifica que SQL Server este instalado."
    }
}

if (-not $requisitosOk) {
    Write-Host ""
    Write-Err "Algunos requisitos no estan disponibles."
    Write-Info "Resuelve los problemas indicados y ejecuta este script de nuevo."
    exit 1
}

# ============================================
# 2. INICIAR REDIS (Docker)
# ============================================
Write-Step "INICIANDO REDIS"

Write-Info "Ejecutando docker-compose up -d..."
docker-compose up -d

if ($LASTEXITCODE -eq 0) {
    Write-Success "Redis iniciado correctamente."

    # Verificar que Redis responde
    Start-Sleep -Seconds 2
    $redisPing = docker exec mvp-redis redis-cli ping 2>$null
    if ($redisPing -eq "PONG") {
        Write-Success "Redis respondiendo: PONG"
    }
} else {
    Write-Err "Error al iniciar Redis."
}

# ============================================
# 3. CREAR BASE DE DATOS
# ============================================
Write-Step "BASE DE DATOS"

$databaseScripts = Get-ChildItem -Path ".\database\*.sql" -ErrorAction SilentlyContinue | Sort-Object Name

if ($databaseScripts.Count -eq 0) {
    Write-Warn "No hay scripts SQL en la carpeta database/"
    Write-Info "Los scripts se crearan en la Fase 1 del plan de implementacion."
} else {
    Write-Info "Scripts SQL encontrados: $($databaseScripts.Count)"

    $ejecutar = Read-Host "Deseas ejecutar los scripts SQL? (S/N)"
    if ($ejecutar -eq "S" -or $ejecutar -eq "s") {
        foreach ($script in $databaseScripts) {
            Write-Info "Ejecutando: $($script.Name)"
            sqlcmd -S localhost -E -i $script.FullName
            if ($LASTEXITCODE -ne 0) {
                Write-Err "Error en: $($script.Name)"
            } else {
                Write-Success "Completado: $($script.Name)"
            }
        }
    }
}

# ============================================
# 4. RESTAURAR PAQUETES
# ============================================
Write-Step "RESTAURANDO PAQUETES .NET"

Write-Info "Ejecutando dotnet restore..."
dotnet restore

if ($LASTEXITCODE -eq 0) {
    Write-Success "Paquetes restaurados correctamente."
} else {
    Write-Err "Error al restaurar paquetes."
}

# ============================================
# 5. COMPILAR PROYECTO
# ============================================
Write-Step "COMPILANDO PROYECTO"

Write-Info "Ejecutando dotnet build..."
dotnet build --no-restore

if ($LASTEXITCODE -eq 0) {
    Write-Success "Proyecto compilado correctamente."
} else {
    Write-Err "Error de compilacion."
}

# ============================================
# RESUMEN FINAL
# ============================================
Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║              CONFIGURACION COMPLETADA                     ║" -ForegroundColor Green
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""

Write-Host "Estado de servicios:" -ForegroundColor Yellow
Write-Host "  - SQL Server: localhost (tu instalacion)" -ForegroundColor White
Write-Host "  - Redis:      localhost:6379 (Docker)" -ForegroundColor White
Write-Host "  - Redis UI:   http://localhost:8081" -ForegroundColor White
Write-Host ""

Write-Host "Para iniciar la aplicacion:" -ForegroundColor Yellow
Write-Host "  dotnet run --project src/MVP.AppHost" -ForegroundColor Cyan
Write-Host ""
Write-Host "  O abre MVP.sln en Visual Studio y presiona F5" -ForegroundColor Cyan
Write-Host ""

Write-Host "URLs disponibles:" -ForegroundColor Yellow
Write-Host "  - API:     http://localhost:5000" -ForegroundColor White
Write-Host "  - Swagger: http://localhost:5000/swagger" -ForegroundColor White
Write-Host ""
