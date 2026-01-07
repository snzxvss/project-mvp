#Requires -RunAsAdministrator
<#
.SYNOPSIS
    Instala Docker Desktop en Windows.

.DESCRIPTION
    Este script:
    1. Verifica virtualizacion en BIOS
    2. Instala WSL2 si no existe
    3. Descarga e instala Docker Desktop

.NOTES
    Proyecto: MVP
    Requiere: Windows 10/11 64-bit, Virtualizacion habilitada en BIOS
#>

$ErrorActionPreference = "SilentlyContinue"

# Colores para output
function Write-Info { Write-Host "[INFO] $args" -ForegroundColor Cyan }
function Write-Success { Write-Host "[OK] $args" -ForegroundColor Green }
function Write-Warn { Write-Host "[WARN] $args" -ForegroundColor Yellow }
function Write-Err { Write-Host "[ERROR] $args" -ForegroundColor Red }

# Banner
Write-Host ""
Write-Host "========================================" -ForegroundColor Magenta
Write-Host "   INSTALADOR DE DOCKER DESKTOP        " -ForegroundColor Magenta
Write-Host "   Proyecto MVP                        " -ForegroundColor Magenta
Write-Host "========================================" -ForegroundColor Magenta
Write-Host ""

# ============================================
# 1. VERIFICAR SI DOCKER YA ESTA INSTALADO
# ============================================
Write-Info "Verificando si Docker ya esta instalado..."

$dockerPath = Get-Command docker -ErrorAction SilentlyContinue
if ($dockerPath) {
    $dockerVersion = docker --version 2>$null
    Write-Success "Docker ya esta instalado: $dockerVersion"

    docker info 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Docker Desktop esta corriendo correctamente."
        Write-Host ""
        Write-Host "No es necesario instalar Docker." -ForegroundColor Green
        Write-Host "Ejecuta 'docker-compose up -d' para iniciar Redis." -ForegroundColor Yellow
        Write-Host ""
        Read-Host "Presiona Enter para salir"
        exit 0
    } else {
        Write-Warn "Docker esta instalado pero no esta corriendo."
        Write-Info "Inicia Docker Desktop desde el menu de inicio."
        Write-Host ""
        Read-Host "Presiona Enter para salir"
        exit 0
    }
}

# ============================================
# 2. VERIFICAR VIRTUALIZACION
# ============================================
Write-Info "Verificando virtualizacion del procesador..."

$virtualization = (Get-CimInstance Win32_Processor).VirtualizationFirmwareEnabled
$hyperV = (Get-CimInstance Win32_ComputerSystem).HypervisorPresent

if ($virtualization -eq $true -or $hyperV -eq $true) {
    Write-Success "Virtualizacion habilitada."
} else {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "   VIRTUALIZACION NO HABILITADA        " -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    Write-Host ""
    Write-Err "La virtualizacion NO esta habilitada en tu BIOS/UEFI."
    Write-Host ""
    Write-Host "Docker Desktop requiere virtualizacion. Para habilitarla:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "  1. Reinicia tu computadora" -ForegroundColor White
    Write-Host "  2. Entra al BIOS/UEFI (presiona F2, F10, DEL o ESC al iniciar)" -ForegroundColor White
    Write-Host "  3. Busca una opcion llamada:" -ForegroundColor White
    Write-Host "     - 'Intel Virtualization Technology' (Intel VT-x)" -ForegroundColor Cyan
    Write-Host "     - 'AMD-V' o 'SVM Mode' (AMD)" -ForegroundColor Cyan
    Write-Host "  4. Cambiala a 'Enabled'" -ForegroundColor White
    Write-Host "  5. Guarda y reinicia" -ForegroundColor White
    Write-Host "  6. Ejecuta este script de nuevo" -ForegroundColor White
    Write-Host ""
    Write-Host "Nota: La ubicacion varia segun el fabricante (HP, Dell, Lenovo, etc.)" -ForegroundColor Gray
    Write-Host "      Busca en Google: 'habilitar virtualizacion [tu marca de PC]'" -ForegroundColor Gray
    Write-Host ""
    Read-Host "Presiona Enter para salir"
    exit 1
}

# ============================================
# 3. VERIFICAR SISTEMA OPERATIVO
# ============================================
Write-Info "Verificando sistema operativo..."

$os = Get-CimInstance Win32_OperatingSystem
$osVersion = [System.Environment]::OSVersion.Version

if ($osVersion.Major -lt 10) {
    Write-Err "Se requiere Windows 10 o superior."
    Read-Host "Presiona Enter para salir"
    exit 1
}

Write-Success "Sistema operativo: $($os.Caption)"

# ============================================
# 4. VERIFICAR/INSTALAR WSL2
# ============================================
Write-Info "Verificando WSL2..."

$wslInstalled = $false

# Metodo 1: Verificar si wsl --version tiene exito (codigo de salida 0)
$null = & wsl --version 2>$null
if ($LASTEXITCODE -eq 0) {
    $wslInstalled = $true
    Write-Success "WSL2 detectado (wsl --version exitoso)."
}

# Metodo 2: Si fallo, verificar Windows Features
if (-not $wslInstalled) {
    $wslFeature = Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux -ErrorAction SilentlyContinue
    $vmFeature = Get-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -ErrorAction SilentlyContinue

    if ($wslFeature -and $wslFeature.State -eq "Enabled" -and $vmFeature -and $vmFeature.State -eq "Enabled") {
        $wslInstalled = $true
        Write-Success "WSL2 detectado via Windows Features."
    }
}

if (-not $wslInstalled) {
    Write-Warn "WSL2 no esta instalado. Instalando..."
    Write-Host ""

    # Instalar WSL
    Write-Info "Instalando Windows Subsystem for Linux..."
    $wslResult = wsl --install --no-distribution 2>&1

    Write-Success "WSL2 instalado."
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Yellow
    Write-Host "   REINICIO REQUERIDO                  " -ForegroundColor Yellow
    Write-Host "========================================" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "WSL2 fue instalado. Debes reiniciar el equipo." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Despues del reinicio:" -ForegroundColor White
    Write-Host "  1. Ejecuta este script de nuevo" -ForegroundColor White
    Write-Host "  2. Continuara con la instalacion de Docker" -ForegroundColor White
    Write-Host ""

    $restart = Read-Host "Deseas reiniciar ahora? (S/N)"
    if ($restart -match "^[SsYy]") {
        Write-Info "Reiniciando en 5 segundos..."
        Start-Sleep -Seconds 5
        Restart-Computer -Force
    } else {
        Write-Info "Recuerda reiniciar manualmente."
        Read-Host "Presiona Enter para salir"
    }
    exit 0
}

Write-Success "WSL2 esta disponible."

# Configurar WSL2 como predeterminado
wsl --set-default-version 2 2>$null | Out-Null

# ============================================
# 5. DESCARGAR DOCKER DESKTOP
# ============================================
Write-Host ""
Write-Info "Descargando Docker Desktop (~600 MB)..."
Write-Info "Esto puede tomar varios minutos..."
Write-Host ""

$dockerInstaller = "$env:TEMP\DockerDesktopInstaller.exe"
$dockerUrl = "https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe"

# Eliminar instalador anterior si existe
if (Test-Path $dockerInstaller) {
    Remove-Item $dockerInstaller -Force
}

try {
    # Usar BITS (muestra progreso)
    Start-BitsTransfer -Source $dockerUrl -Destination $dockerInstaller -DisplayName "Docker Desktop" -Description "Descargando..." -ErrorAction Stop
    Write-Success "Descarga completada."
} catch {
    Write-Warn "Usando metodo alternativo de descarga..."

    # Metodo alternativo
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $webClient = New-Object System.Net.WebClient
    $webClient.DownloadFile($dockerUrl, $dockerInstaller)
    Write-Success "Descarga completada."
}

# Verificar descarga
if (-not (Test-Path $dockerInstaller)) {
    Write-Err "Error: No se pudo descargar el instalador."
    Write-Info "Descarga manualmente desde: https://docker.com/products/docker-desktop"
    Read-Host "Presiona Enter para salir"
    exit 1
}

$fileSize = [math]::Round((Get-Item $dockerInstaller).Length / 1MB, 2)
Write-Info "Tamano del instalador: $fileSize MB"

if ($fileSize -lt 100) {
    Write-Err "El archivo descargado parece incompleto ($fileSize MB)."
    Write-Info "Descarga manualmente desde: https://docker.com/products/docker-desktop"
    Read-Host "Presiona Enter para salir"
    exit 1
}

# ============================================
# 6. INSTALAR DOCKER DESKTOP
# ============================================
Write-Host ""
Write-Info "Instalando Docker Desktop..."
Write-Info "Esto puede tomar 5-10 minutos. Por favor espera..."
Write-Host ""

$process = Start-Process -FilePath $dockerInstaller -ArgumentList "install", "--quiet", "--accept-license" -Wait -PassThru

# Codigo 0 = exito, 3010 = exito pero requiere reinicio
if ($process.ExitCode -ne 0 -and $process.ExitCode -ne 3010) {
    Write-Err "Error durante la instalacion. Codigo: $($process.ExitCode)"
    Write-Info "Intenta instalar Docker Desktop manualmente."
    Write-Info "Descarga: https://docker.com/products/docker-desktop"
    Read-Host "Presiona Enter para salir"
    exit 1
}

Write-Success "Docker Desktop instalado correctamente."

# Limpiar instalador
Remove-Item $dockerInstaller -Force -ErrorAction SilentlyContinue

# ============================================
# 7. FINALIZADO
# ============================================
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "   INSTALACION COMPLETADA              " -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Siguientes pasos:" -ForegroundColor Yellow
Write-Host ""
Write-Host "  1. Reinicia tu equipo" -ForegroundColor White
Write-Host "  2. Abre 'Docker Desktop' desde el menu de inicio" -ForegroundColor White
Write-Host "  3. Espera a que muestre 'Engine running' (1-2 min)" -ForegroundColor White
Write-Host "  4. Abre PowerShell y ejecuta:" -ForegroundColor White
Write-Host ""
Write-Host "     cd $((Get-Item $PSScriptRoot).Parent.FullName)" -ForegroundColor Cyan
Write-Host "     docker-compose up -d" -ForegroundColor Cyan
Write-Host ""

$restart = Read-Host "Deseas reiniciar ahora? (S/N)"
if ($restart -match "^[SsYy]") {
    Write-Info "Reiniciando en 5 segundos..."
    Start-Sleep -Seconds 5
    Restart-Computer -Force
} else {
    Write-Info "Recuerda reiniciar antes de usar Docker."
    Write-Host ""
    Read-Host "Presiona Enter para salir"
}
