# Monitoreo y Observabilidad

## Stack de Observabilidad

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         OBSERVABILIDAD                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐  │
│   │   METRICS   │    │    LOGS     │    │   TRACES    │    │   ALERTS    │  │
│   │             │    │             │    │             │    │             │  │
│   │ Prometheus  │    │    Loki     │    │   Jaeger    │    │ Alertmgr    │  │
│   │ + Grafana   │    │ + Grafana   │    │ + Grafana   │    │ + PagerDuty │  │
│   └─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘  │
│                                                                              │
│                         .NET Aspire Dashboard                                │
│                         (desarrollo local)                                   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

| Componente | Herramienta | Propósito |
|------------|-------------|-----------|
| **Métricas** | Prometheus + Grafana | KPIs, rendimiento, recursos |
| **Logs** | Loki + Grafana | Logs centralizados, búsqueda |
| **Traces** | Jaeger / Zipkin | Trazado distribuido |
| **Alertas** | Alertmanager | Notificaciones de incidentes |
| **Uptime** | Uptime Kuma | Monitoreo de disponibilidad |
| **APM** | Application Insights | Performance (opcional, Azure) |

---

## Métricas

### Métricas de Aplicación

```csharp
// MVP.API/Metrics/MetricsService.cs
public static class AppMetrics
{
    private static readonly Counter<long> RequestCounter = Meter.CreateCounter<long>(
        "mvp_http_requests_total",
        description: "Total HTTP requests"
    );

    private static readonly Histogram<double> RequestDuration = Meter.CreateHistogram<double>(
        "mvp_http_request_duration_seconds",
        description: "HTTP request duration"
    );

    private static readonly Counter<long> PedidosCreados = Meter.CreateCounter<long>(
        "mvp_pedidos_creados_total",
        description: "Total pedidos created"
    );

    private static readonly Gauge<int> SesionesWhatsApp = Meter.CreateGauge<int>(
        "mvp_whatsapp_sessions_active",
        description: "Active WhatsApp sessions"
    );

    private static readonly Counter<long> MensajesIA = Meter.CreateCounter<long>(
        "mvp_ia_messages_total",
        description: "Total IA messages processed"
    );

    private static readonly Histogram<double> IAResponseTime = Meter.CreateHistogram<double>(
        "mvp_ia_response_seconds",
        description: "IA response time"
    );

    // Métodos helper
    public static void RecordRequest(string method, string path, int statusCode, double duration)
    {
        var tags = new TagList
        {
            { "method", method },
            { "path", path },
            { "status", statusCode.ToString() }
        };
        RequestCounter.Add(1, tags);
        RequestDuration.Record(duration, tags);
    }

    public static void RecordPedido(int tenantId, string origen)
    {
        PedidosCreados.Add(1, new TagList
        {
            { "tenant_id", tenantId.ToString() },
            { "origen", origen }  // web, whatsapp
        });
    }

    public static void RecordIAMessage(int tenantId, string canal, double responseTime)
    {
        var tags = new TagList
        {
            { "tenant_id", tenantId.ToString() },
            { "canal", canal }
        };
        MensajesIA.Add(1, tags);
        IAResponseTime.Record(responseTime, tags);
    }
}
```

### Métricas Clave (KPIs)

| Métrica | Tipo | Tags | Descripción |
|---------|------|------|-------------|
| `mvp_http_requests_total` | Counter | method, path, status | Requests HTTP |
| `mvp_http_request_duration_seconds` | Histogram | method, path | Latencia |
| `mvp_pedidos_creados_total` | Counter | tenant_id, origen | Pedidos creados |
| `mvp_whatsapp_sessions_active` | Gauge | - | Sesiones WA activas |
| `mvp_whatsapp_messages_total` | Counter | tenant_id, direction | Mensajes WA |
| `mvp_ia_messages_total` | Counter | tenant_id, canal | Mensajes IA |
| `mvp_ia_response_seconds` | Histogram | tenant_id | Tiempo respuesta IA |
| `mvp_db_connections_active` | Gauge | - | Conexiones DB activas |
| `mvp_redis_operations_total` | Counter | operation | Operaciones Redis |

### Configuración Prometheus

```yaml
# prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          - alertmanager:9093

rule_files:
  - /etc/prometheus/rules/*.yml

scrape_configs:
  # API .NET
  - job_name: 'mvp-api'
    static_configs:
      - targets: ['api:5000']
    metrics_path: /metrics

  # MCP Server
  - job_name: 'mvp-mcp'
    static_configs:
      - targets: ['mcp:3001']
    metrics_path: /metrics

  # WhatsApp Service
  - job_name: 'mvp-whatsapp'
    static_configs:
      - targets: ['whatsapp:3002']
    metrics_path: /metrics

  # Node Exporter (servidor)
  - job_name: 'node'
    static_configs:
      - targets: ['node-exporter:9100']

  # SQL Server Exporter
  - job_name: 'sqlserver'
    static_configs:
      - targets: ['sqlserver-exporter:4000']

  # Redis Exporter
  - job_name: 'redis'
    static_configs:
      - targets: ['redis-exporter:9121']
```

---

## Logs

### Configuración Serilog (.NET)

```csharp
// MVP.API/Program.cs
builder.Host.UseSerilog((context, config) =>
{
    config
        .ReadFrom.Configuration(context.Configuration)
        .Enrich.FromLogContext()
        .Enrich.WithMachineName()
        .Enrich.WithEnvironmentName()
        .Enrich.WithProperty("Application", "MVP.API")
        .WriteTo.Console(outputTemplate:
            "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj} {Properties:j}{NewLine}{Exception}")
        .WriteTo.GrafanaLoki(
            context.Configuration["Loki:Url"],
            labels: new[] {
                new LokiLabel { Key = "app", Value = "mvp-api" },
                new LokiLabel { Key = "env", Value = context.HostingEnvironment.EnvironmentName }
            });
});

// appsettings.json
{
  "Serilog": {
    "MinimumLevel": {
      "Default": "Information",
      "Override": {
        "Microsoft": "Warning",
        "Microsoft.Hosting.Lifetime": "Information",
        "Microsoft.EntityFrameworkCore": "Warning"
      }
    }
  },
  "Loki": {
    "Url": "http://loki:3100"
  }
}
```

### Logging Estructurado

```csharp
// Ejemplo de logs estructurados
public class PedidoService
{
    private readonly ILogger<PedidoService> _logger;

    public async Task<Pedido> CrearPedidoAsync(PedidoCreateDto dto)
    {
        using var _ = _logger.BeginScope(new Dictionary<string, object>
        {
            ["TenantId"] = _tenant.TenantId,
            ["ClienteId"] = dto.ClienteId,
            ["Origen"] = dto.Origen
        });

        _logger.LogInformation("Iniciando creación de pedido para cliente {ClienteId}", dto.ClienteId);

        try
        {
            var pedido = await CrearPedidoInterno(dto);

            _logger.LogInformation(
                "Pedido {PedidoId} creado exitosamente. Total: {Total}, Items: {ItemCount}",
                pedido.Id, pedido.Total, pedido.Items.Count);

            return pedido;
        }
        catch (StockInsuficienteException ex)
        {
            _logger.LogWarning(ex,
                "Stock insuficiente para crear pedido. Producto: {ProductoId}, Solicitado: {Solicitado}, Disponible: {Disponible}",
                ex.ProductoId, ex.Solicitado, ex.Disponible);
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error inesperado creando pedido");
            throw;
        }
    }
}
```

### Logs MCP/WhatsApp (Node.js)

```typescript
// src/mcp/src/utils/logger.ts
import pino from 'pino';
import pinoLoki from 'pino-loki';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    targets: [
      // Console
      {
        target: 'pino-pretty',
        options: { colorize: true },
        level: 'info'
      },
      // Loki
      {
        target: 'pino-loki',
        options: {
          host: process.env.LOKI_URL || 'http://loki:3100',
          labels: {
            app: 'mvp-mcp',
            env: process.env.NODE_ENV
          }
        },
        level: 'info'
      }
    ]
  }
});

// Uso
logger.info({ tenantId, sessionId, message }, 'Procesando mensaje IA');
logger.error({ error, tenantId }, 'Error en tool execution');
```

---

## Trazado Distribuido

### Configuración OpenTelemetry (.NET)

```csharp
// MVP.API/Program.cs
builder.Services.AddOpenTelemetry()
    .WithTracing(tracing =>
    {
        tracing
            .AddSource("MVP.API")
            .SetResourceBuilder(ResourceBuilder.CreateDefault()
                .AddService("mvp-api"))
            .AddAspNetCoreInstrumentation()
            .AddHttpClientInstrumentation()
            .AddEntityFrameworkCoreInstrumentation()
            .AddRedisInstrumentation()
            .AddJaegerExporter(options =>
            {
                options.AgentHost = builder.Configuration["Jaeger:Host"];
                options.AgentPort = int.Parse(builder.Configuration["Jaeger:Port"]);
            });
    })
    .WithMetrics(metrics =>
    {
        metrics
            .AddAspNetCoreInstrumentation()
            .AddHttpClientInstrumentation()
            .AddPrometheusExporter();
    });
```

### Tracing Manual

```csharp
// Crear spans manuales para operaciones importantes
public class IAService
{
    private static readonly ActivitySource ActivitySource = new("MVP.IA");

    public async Task<string> ProcesarMensajeAsync(string mensaje, int tenantId)
    {
        using var activity = ActivitySource.StartActivity("IA.ProcesarMensaje");
        activity?.SetTag("tenant_id", tenantId);
        activity?.SetTag("mensaje_length", mensaje.Length);

        // Llamada a Claude
        using var claudeActivity = ActivitySource.StartActivity("Claude.API");
        var response = await _claudeClient.SendAsync(mensaje);
        claudeActivity?.SetTag("tokens_used", response.TokensUsed);

        // Ejecutar tools
        using var toolsActivity = ActivitySource.StartActivity("Tools.Execute");
        foreach (var tool in response.ToolCalls)
        {
            using var toolActivity = ActivitySource.StartActivity($"Tool.{tool.Name}");
            await ExecuteTool(tool);
        }

        activity?.SetTag("response_length", response.Text.Length);
        return response.Text;
    }
}
```

---

## Alertas

### Reglas de Alertas

```yaml
# prometheus/rules/alerts.yml
groups:
  - name: mvp-api
    rules:
      # Alta latencia
      - alert: HighLatency
        expr: histogram_quantile(0.95, rate(mvp_http_request_duration_seconds_bucket[5m])) > 2
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Alta latencia en API"
          description: "P95 latencia > 2s durante 5 minutos"

      # Tasa de errores alta
      - alert: HighErrorRate
        expr: |
          sum(rate(mvp_http_requests_total{status=~"5.."}[5m])) /
          sum(rate(mvp_http_requests_total[5m])) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "Tasa de errores > 5%"
          description: "{{ $value | humanizePercentage }} de requests fallando"

      # API caída
      - alert: APIDown
        expr: up{job="mvp-api"} == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "API no responde"
          description: "MVP API está caída"

  - name: mvp-whatsapp
    rules:
      # Sesiones desconectadas
      - alert: WhatsAppDisconnected
        expr: mvp_whatsapp_sessions_active == 0
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Sin sesiones WhatsApp activas"
          description: "Todas las sesiones WhatsApp están desconectadas"

      # Cola de mensajes alta
      - alert: WhatsAppQueueHigh
        expr: mvp_whatsapp_queue_length > 100
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "Cola de WhatsApp alta"
          description: "{{ $value }} mensajes en cola"

  - name: mvp-ia
    rules:
      # IA lenta
      - alert: IASlowResponse
        expr: histogram_quantile(0.95, rate(mvp_ia_response_seconds_bucket[5m])) > 10
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "IA respondiendo lento"
          description: "P95 tiempo respuesta IA > 10s"

      # Errores de IA
      - alert: IAHighErrorRate
        expr: rate(mvp_ia_errors_total[5m]) > 0.1
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Tasa alta de errores IA"

  - name: infrastructure
    rules:
      # Disco lleno
      - alert: DiskSpaceLow
        expr: (node_filesystem_avail_bytes / node_filesystem_size_bytes) < 0.15
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Espacio en disco bajo"
          description: "Menos del 15% de espacio disponible"

      # Memoria alta
      - alert: HighMemoryUsage
        expr: (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) > 0.9
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Uso de memoria > 90%"

      # CPU alta
      - alert: HighCPUUsage
        expr: 100 - (avg(irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 85
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "CPU > 85%"

      # DB conexiones
      - alert: DBConnectionsHigh
        expr: mvp_db_connections_active > 80
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Conexiones DB altas"
          description: "{{ $value }} conexiones activas"
```

### Alertmanager Config

```yaml
# alertmanager.yml
global:
  resolve_timeout: 5m
  slack_api_url: '${SLACK_WEBHOOK_URL}'

route:
  group_by: ['alertname', 'severity']
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  receiver: 'slack-default'

  routes:
    - match:
        severity: critical
      receiver: 'pagerduty-critical'
      continue: true

    - match:
        severity: critical
      receiver: 'slack-critical'

    - match:
        severity: warning
      receiver: 'slack-warnings'

receivers:
  - name: 'slack-default'
    slack_configs:
      - channel: '#mvp-alerts'
        title: '{{ .GroupLabels.alertname }}'
        text: '{{ range .Alerts }}{{ .Annotations.description }}{{ end }}'

  - name: 'slack-critical'
    slack_configs:
      - channel: '#mvp-critical'
        title: 'CRITICAL: {{ .GroupLabels.alertname }}'
        color: 'danger'

  - name: 'slack-warnings'
    slack_configs:
      - channel: '#mvp-alerts'
        title: 'Warning: {{ .GroupLabels.alertname }}'
        color: 'warning'

  - name: 'pagerduty-critical'
    pagerduty_configs:
      - service_key: '${PAGERDUTY_KEY}'
        severity: critical
```

---

## Dashboards Grafana

### Dashboard API

```json
{
  "title": "MVP API",
  "panels": [
    {
      "title": "Requests/sec",
      "type": "graph",
      "targets": [
        {
          "expr": "sum(rate(mvp_http_requests_total[1m]))",
          "legendFormat": "Total"
        }
      ]
    },
    {
      "title": "Latencia P95",
      "type": "graph",
      "targets": [
        {
          "expr": "histogram_quantile(0.95, rate(mvp_http_request_duration_seconds_bucket[5m]))",
          "legendFormat": "P95"
        },
        {
          "expr": "histogram_quantile(0.50, rate(mvp_http_request_duration_seconds_bucket[5m]))",
          "legendFormat": "P50"
        }
      ]
    },
    {
      "title": "Error Rate",
      "type": "stat",
      "targets": [
        {
          "expr": "sum(rate(mvp_http_requests_total{status=~\"5..\"}[5m])) / sum(rate(mvp_http_requests_total[5m])) * 100"
        }
      ],
      "thresholds": {
        "steps": [
          { "value": 0, "color": "green" },
          { "value": 1, "color": "yellow" },
          { "value": 5, "color": "red" }
        ]
      }
    },
    {
      "title": "Requests por Endpoint",
      "type": "table",
      "targets": [
        {
          "expr": "topk(10, sum by (path) (rate(mvp_http_requests_total[5m])))"
        }
      ]
    }
  ]
}
```

### Dashboard WhatsApp

```json
{
  "title": "MVP WhatsApp",
  "panels": [
    {
      "title": "Sesiones Activas",
      "type": "stat",
      "targets": [
        { "expr": "mvp_whatsapp_sessions_active" }
      ]
    },
    {
      "title": "Mensajes/min",
      "type": "graph",
      "targets": [
        {
          "expr": "sum(rate(mvp_whatsapp_messages_total[1m])) * 60",
          "legendFormat": "Total"
        },
        {
          "expr": "sum(rate(mvp_whatsapp_messages_total{direction=\"in\"}[1m])) * 60",
          "legendFormat": "Entrantes"
        },
        {
          "expr": "sum(rate(mvp_whatsapp_messages_total{direction=\"out\"}[1m])) * 60",
          "legendFormat": "Salientes"
        }
      ]
    },
    {
      "title": "Cola de Mensajes",
      "type": "graph",
      "targets": [
        { "expr": "mvp_whatsapp_queue_length" }
      ]
    },
    {
      "title": "Estado Sesiones",
      "type": "table",
      "targets": [
        {
          "expr": "mvp_whatsapp_session_status"
        }
      ]
    }
  ]
}
```

### Dashboard Negocio

```json
{
  "title": "MVP Business Metrics",
  "panels": [
    {
      "title": "Pedidos Hoy",
      "type": "stat",
      "targets": [
        {
          "expr": "sum(increase(mvp_pedidos_creados_total[24h]))"
        }
      ]
    },
    {
      "title": "Pedidos por Hora",
      "type": "graph",
      "targets": [
        {
          "expr": "sum(rate(mvp_pedidos_creados_total[1h])) * 3600",
          "legendFormat": "Pedidos/hora"
        }
      ]
    },
    {
      "title": "Pedidos por Origen",
      "type": "piechart",
      "targets": [
        {
          "expr": "sum by (origen) (increase(mvp_pedidos_creados_total[24h]))"
        }
      ]
    },
    {
      "title": "Top Tenants por Pedidos",
      "type": "table",
      "targets": [
        {
          "expr": "topk(10, sum by (tenant_id) (increase(mvp_pedidos_creados_total[24h])))"
        }
      ]
    },
    {
      "title": "Consultas IA Hoy",
      "type": "stat",
      "targets": [
        {
          "expr": "sum(increase(mvp_ia_messages_total[24h]))"
        }
      ]
    },
    {
      "title": "Tiempo Respuesta IA",
      "type": "graph",
      "targets": [
        {
          "expr": "histogram_quantile(0.95, rate(mvp_ia_response_seconds_bucket[5m]))",
          "legendFormat": "P95"
        }
      ]
    }
  ]
}
```

---

## Health Checks

### Endpoints

```csharp
// MVP.API/Program.cs
builder.Services.AddHealthChecks()
    .AddSqlServer(connectionString, name: "database")
    .AddRedis(redisConnection, name: "redis")
    .AddCheck<WhatsAppHealthCheck>("whatsapp")
    .AddCheck<MCPHealthCheck>("mcp");

app.MapHealthChecks("/health", new HealthCheckOptions
{
    ResponseWriter = async (context, report) =>
    {
        context.Response.ContentType = "application/json";
        var result = new
        {
            status = report.Status.ToString(),
            checks = report.Entries.Select(e => new
            {
                name = e.Key,
                status = e.Value.Status.ToString(),
                duration = e.Value.Duration.TotalMilliseconds,
                error = e.Value.Exception?.Message
            }),
            totalDuration = report.TotalDuration.TotalMilliseconds
        };
        await context.Response.WriteAsJsonAsync(result);
    }
});

app.MapHealthChecks("/health/ready", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready")
});

app.MapHealthChecks("/health/live", new HealthCheckOptions
{
    Predicate = _ => false  // Solo verifica que la app responde
});
```

### Custom Health Checks

```csharp
public class WhatsAppHealthCheck : IHealthCheck
{
    private readonly HttpClient _http;

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var response = await _http.GetAsync("http://whatsapp:3002/health", cancellationToken);

            if (response.IsSuccessStatusCode)
            {
                var data = await response.Content.ReadFromJsonAsync<WhatsAppHealth>();
                return HealthCheckResult.Healthy($"Sessions: {data.ActiveSessions}");
            }

            return HealthCheckResult.Degraded("WhatsApp service responding but unhealthy");
        }
        catch (Exception ex)
        {
            return HealthCheckResult.Unhealthy("Cannot reach WhatsApp service", ex);
        }
    }
}
```

---

## Uptime Monitoring

### Uptime Kuma Config

```yaml
# docker-compose.monitoring.yml
services:
  uptime-kuma:
    image: louislam/uptime-kuma:1
    volumes:
      - uptime-kuma-data:/app/data
    ports:
      - "3001:3001"
    restart: always

volumes:
  uptime-kuma-data:
```

### Monitores Recomendados

| Monitor | URL | Intervalo | Alerta si |
|---------|-----|-----------|-----------|
| API Health | `https://app.mvp.com/health` | 60s | Down > 1m |
| API Ping | `https://app.mvp.com/api/ping` | 30s | Down > 30s |
| MCP Health | `https://app.mvp.com/mcp/health` | 60s | Down > 2m |
| Frontend | `https://app.mvp.com` | 60s | Down > 1m |
| SSL Certificate | `https://app.mvp.com` | 24h | Expira < 14d |

---

## Docker Compose Monitoreo

```yaml
# docker-compose.monitoring.yml
version: '3.8'

services:
  prometheus:
    image: prom/prometheus:latest
    volumes:
      - ./prometheus:/etc/prometheus
      - prometheus_data:/prometheus
    command:
      - '--config.file=/etc/prometheus/prometheus.yml'
      - '--storage.tsdb.path=/prometheus'
      - '--storage.tsdb.retention.time=30d'
    ports:
      - "9090:9090"
    restart: always

  grafana:
    image: grafana/grafana:latest
    volumes:
      - grafana_data:/var/lib/grafana
      - ./grafana/provisioning:/etc/grafana/provisioning
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=${GRAFANA_PASSWORD}
      - GF_USERS_ALLOW_SIGN_UP=false
    ports:
      - "3000:3000"
    restart: always

  loki:
    image: grafana/loki:latest
    volumes:
      - ./loki:/etc/loki
      - loki_data:/loki
    command: -config.file=/etc/loki/loki-config.yml
    ports:
      - "3100:3100"
    restart: always

  alertmanager:
    image: prom/alertmanager:latest
    volumes:
      - ./alertmanager:/etc/alertmanager
    command:
      - '--config.file=/etc/alertmanager/alertmanager.yml'
    ports:
      - "9093:9093"
    restart: always

  node-exporter:
    image: prom/node-exporter:latest
    volumes:
      - /proc:/host/proc:ro
      - /sys:/host/sys:ro
    command:
      - '--path.procfs=/host/proc'
      - '--path.sysfs=/host/sys'
    restart: always

  redis-exporter:
    image: oliver006/redis_exporter:latest
    environment:
      - REDIS_ADDR=redis:6379
    restart: always

volumes:
  prometheus_data:
  grafana_data:
  loki_data:
```

---

## Checklist de Monitoreo

### Antes de Producción

- [ ] Health checks configurados en todos los servicios
- [ ] Métricas Prometheus expuestas
- [ ] Logs enviándose a Loki
- [ ] Dashboards Grafana creados
- [ ] Alertas críticas configuradas
- [ ] Canales de notificación (Slack/PagerDuty) probados
- [ ] Uptime monitoring activo

### Métricas Mínimas

- [ ] Request rate
- [ ] Error rate
- [ ] Latencia (P50, P95, P99)
- [ ] Conexiones DB activas
- [ ] Memoria/CPU por servicio
- [ ] Disco disponible
- [ ] Sesiones WhatsApp
- [ ] Cola de mensajes
