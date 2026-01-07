# Despliegue

## Desarrollo Local

```bash
# Con .NET Aspire (arranca todo)
dotnet run --project src/MVP.AppHost

# Dashboard Aspire
https://localhost:15000
```

**Servicios que arranca:**
- SQL Server (container)
- Redis (container)
- API .NET (:5000)
- Frontend React (:5173)
- MCP Server (:3001)
- WhatsApp Service (:3002)

## Docker Compose (Produccion)

```yaml
version: '3.8'
services:
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./certs:/etc/nginx/certs
    depends_on:
      - api
      - web

  web:
    build: ./src/web
    environment:
      - VITE_API_URL=http://api:5000

  api:
    build: ./src/api/MVP.API
    environment:
      - ConnectionStrings__Default=Server=sqlserver;Database=MVP;User=sa;Password=${DB_PASSWORD}
      - Redis__Connection=redis:6379
    depends_on:
      - sqlserver
      - redis

  mcp:
    build: ./src/mcp
    environment:
      - API_URL=http://api:5000
      - CLAUDE_API_KEY=${CLAUDE_API_KEY}
      - REDIS_URL=redis://redis:6379
    depends_on:
      - api
      - redis

  whatsapp:
    build: ./src/whatsapp
    environment:
      - API_URL=http://api:5000
      - MCP_URL=http://mcp:3001
      - REDIS_URL=redis://redis:6379
    volumes:
      - wa_sessions:/app/sessions
    depends_on:
      - api
      - mcp

  sqlserver:
    image: mcr.microsoft.com/mssql/server:2022-latest
    environment:
      - ACCEPT_EULA=Y
      - SA_PASSWORD=${DB_PASSWORD}
    volumes:
      - sqlserver_data:/var/opt/mssql

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

volumes:
  sqlserver_data:
  redis_data:
  wa_sessions:
```

## Variables de Entorno

```bash
# .env
DB_PASSWORD=SecurePassword123
CLAUDE_API_KEY=sk-ant-...
JWT_SECRET=your-jwt-secret
```

## Nginx Config

```nginx
server {
    listen 443 ssl;
    server_name app.ejemplo.com;

    # Frontend
    location / {
        proxy_pass http://web:5173;
    }

    # API
    location /api {
        proxy_pass http://api:5000;
    }

    # MCP
    location /mcp {
        proxy_pass http://mcp:3001;
    }
}
```

## Comandos Utiles

```bash
# Iniciar
docker-compose up -d

# Logs
docker-compose logs -f api
docker-compose logs -f whatsapp

# Reiniciar servicio
docker-compose restart whatsapp

# Backup SQL
docker exec sqlserver /opt/mssql-tools/bin/sqlcmd \
  -S localhost -U SA -P $DB_PASSWORD \
  -Q "BACKUP DATABASE MVP TO DISK='/var/opt/mssql/backup.bak'"
```

## Health Checks

```
GET /api/health      # API .NET
GET /mcp/health      # MCP Server
GET /wa/health       # WhatsApp Service
```
