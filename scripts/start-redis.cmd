@echo off
:: Inicia Redis con Docker
:: Doble-clic para ejecutar

echo.
echo Iniciando Redis...
echo.

cd /d "%~dp0.."
docker-compose up -d

echo.
echo Redis iniciado en localhost:6379
echo Redis Commander: http://localhost:8081
echo.
pause
