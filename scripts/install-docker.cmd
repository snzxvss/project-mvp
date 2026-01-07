@echo off
:: Instalador de Docker - Wrapper para PowerShell
:: REQUIERE EJECUTAR COMO ADMINISTRADOR

echo.
echo ============================================
echo   INSTALADOR DE DOCKER DESKTOP
echo   (Requiere permisos de Administrador)
echo ============================================
echo.

:: Verificar permisos de administrador
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ERROR] Este script requiere permisos de Administrador.
    echo.
    echo Haz clic derecho en este archivo y selecciona
    echo "Ejecutar como administrador"
    echo.
    pause
    exit /b 1
)

powershell -ExecutionPolicy Bypass -File "%~dp0install-docker.ps1"

echo.
pause
