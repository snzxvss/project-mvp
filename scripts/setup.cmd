@echo off
:: Script de configuracion - Wrapper para PowerShell
:: Doble-clic para ejecutar

echo.
echo Iniciando configuracion del proyecto MVP...
echo.

powershell -ExecutionPolicy Bypass -File "%~dp0setup.ps1"

echo.
pause
