# Scripts de Configuracion

Guia paso a paso para configurar el entorno de desarrollo en una maquina limpia.

---

## Requisitos Previos

| Software | Requerido | Notas |
|----------|-----------|-------|
| Windows 10/11 64-bit | Si | Con WSL2 habilitado |
| SQL Server | Si | LocalDB, Express o Developer |
| .NET 8 SDK | Si | [Descargar](https://dotnet.microsoft.com/download) |
| Node.js 20+ | Para frontend | [Descargar](https://nodejs.org/) |
| Docker Desktop | Para Redis | Se instala con script |

---

## Paso a Paso

### PASO 1: Instalar Docker Desktop

> Solo necesario si no tienes Docker instalado.

**Opcion A - Automatico (recomendado):**
```
1. Clic derecho en "install-docker.cmd"
2. Seleccionar "Ejecutar como administrador"
3. Esperar la descarga e instalacion (~5 min)
4. Reiniciar cuando lo solicite
```

**Opcion B - Manual:**
```
1. Descargar de: https://docker.com/products/docker-desktop
2. Instalar
3. Reiniciar
```

**Verificar instalacion:**
```powershell
docker --version
# Debe mostrar: Docker version 2X.X.X
```

---

### PASO 2: Iniciar Docker Desktop

```
1. Buscar "Docker Desktop" en el menu de inicio
2. Abrirlo
3. Esperar a que el icono en la bandeja muestre "Running"
   (puede tomar 1-2 minutos la primera vez)
```

---

### PASO 3: Configurar el Proyecto

**Opcion A - Automatico (recomendado):**
```
1. Doble-clic en "setup.cmd"
2. El script verificara todo y configurara el entorno
```

**Opcion B - Manual:**
```powershell
# Desde la raiz del proyecto

# 1. Iniciar Redis
docker-compose up -d

# 2. Restaurar paquetes
dotnet restore

# 3. Compilar
dotnet build
```

---

### PASO 4: Crear Base de Datos

> Los scripts SQL estan en la carpeta `database/`

**Con SQL Server Management Studio:**
```
1. Conectar a: localhost (o tu servidor)
2. Ejecutar scripts en orden:
   - 01-create-database.sql
   - 02-tables-system.sql
   - 03-tables-business.sql
   - ... etc
```

**Con sqlcmd:**
```powershell
sqlcmd -S localhost -E -i database\01-create-database.sql
sqlcmd -S localhost -E -d MVP -i database\02-tables-system.sql
# ... etc
```

---

### PASO 5: Ejecutar la Aplicacion

**Opcion A - Visual Studio:**
```
1. Abrir MVP.sln
2. Establecer MVP.AppHost como proyecto de inicio
3. Presionar F5
```

**Opcion B - Terminal:**
```powershell
dotnet run --project src/MVP.AppHost
```

**Opcion C - Solo la API:**
```powershell
dotnet run --project src/api/MVP.API
```

---

## Scripts Disponibles

| Script | Descripcion | Permisos |
|--------|-------------|----------|
| `install-docker.cmd` | Instala Docker Desktop | Administrador |
| `setup.cmd` | Configura todo el proyecto | Normal |
| `start-redis.cmd` | Inicia Redis | Normal |
| `stop-redis.cmd` | Detiene Redis | Normal |

---

## URLs del Proyecto

| Servicio | URL |
|----------|-----|
| API | http://localhost:5000 |
| Swagger | http://localhost:5000/swagger |
| Redis Commander | http://localhost:8081 |

---

## Verificar que Todo Funciona

```powershell
# 1. Redis corriendo
docker ps
# Debe mostrar: mvp-redis

# 2. Proyecto compila
dotnet build
# Debe mostrar: 0 Errores

# 3. API responde
# Iniciar la API y abrir: http://localhost:5000
# Debe mostrar: {"app":"MVP API","version":"1.0.0",...}
```

---

## Problemas Comunes

### "Docker no reconocido"
- Docker Desktop no esta instalado o no esta en PATH
- Solucion: Ejecutar `install-docker.cmd` como administrador

### "Docker esta instalado pero no funciona"
- Docker Desktop no esta corriendo
- Solucion: Abrir Docker Desktop desde el menu de inicio

### "No se puede conectar a SQL Server"
- El servicio no esta corriendo
- Solucion: Abrir "Servicios" de Windows y iniciar SQL Server

### "Error al compilar"
- Faltan paquetes NuGet
- Solucion: Ejecutar `dotnet restore`

---

## Estructura de Conexiones

```
┌─────────────────────────────────────────────────────────────┐
│                    TU MAQUINA LOCAL                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   SQL Server (local)              Docker                    │
│   ┌─────────────────┐             ┌─────────────────┐      │
│   │  localhost      │             │  Redis          │      │
│   │  Database: MVP  │             │  Puerto: 6379   │      │
│   └────────┬────────┘             └────────┬────────┘      │
│            │                               │                │
│            └───────────┬───────────────────┘                │
│                        │                                    │
│                        ▼                                    │
│              ┌─────────────────┐                           │
│              │    MVP.API      │                           │
│              │  Puerto: 5000   │                           │
│              └─────────────────┘                           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Contacto

Si tienes problemas, revisa la documentacion en `.claude/docs/` o contacta al equipo de desarrollo.
