@echo off
:: Detiene Redis
:: Doble-clic para ejecutar

echo.
echo Deteniendo Redis...
echo.

cd /d "%~dp0.."
docker-compose down

echo.
echo Redis detenido.
echo.
pause
