@echo off
echo ============================================
echo   MVP - Instalador de Base de Datos
echo ============================================
echo.

PowerShell -ExecutionPolicy Bypass -File "%~dp0install-database.ps1" %*

pause
