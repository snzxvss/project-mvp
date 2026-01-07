# Guía Operativa: Micro-servicio WhatsApp Multitenant con Baileys + Bright Data

A continuación tienes una guía en Markdown pensada para nuestro caso: micro-servicio de WhatsApp con Baileys multiempresa, usando un Datacenter proxy dedicado por sesión (o al menos un proxy "pegado" a cada sesión) sobre tu proxy `datacenter_proxy1`.

> **Contexto MVP**: Cada tenant que habilitamos desde el panel Super Admin genera una sesión de WhatsApp administrada por `src/whatsapp`. Las credenciales de Bright Data deben residir en variables de entorno para mantener el control centralizado desde AppHost y los contenedores Docker.

Donde veas `TU_API_KEY` y `TU_PASSWORD_DE_PROXY`, sustitúyelos por tus valores reales. Tu account id (`customer_id`) es: `hl_907987cf`.

Esta guía cubre tanto el costado Super Admin (habilitar el módulo, gobernar las credenciales y auditar sesiones) como el flujo del producto para cada tenant (vincular su número, configurar mensajes y horarios, revisar estadísticas). Cruza la información funcional de `03-whatsapp/README.md` y los prototipos de `02-arquitectura/frontend.md` con la implementación técnica del servicio en `src/whatsapp`.

---

## 1. Arquitectura: Baileys + Bright Data Datacenter Proxies

Cada sesión de Baileys (por empresa/tenant) se asocia a:
- Un identificador de sesión (`tenantA_session1`) que usamos en `sessionManager.ts`.
- Un proxy Bright Data estable:
  - IP dedicada dentro de tu Datacenter proxy, o
  - Sesión *sticky* (`-session-<id>`) que mantiene la misma IP mientras haya tráfico.

### 1.1 Roles operativos

- **Super Admin**: habilita el módulo WhatsApp dentro del plan ([04-admin/modulos.md](../04-admin/modulos.md)), gestiona Bright Data (allowlist, credenciales, rotaciones) y visualiza salud global en el panel `SuperAdminWhatsAppController`.
- **Tenant**: desde el producto (`/configuracion/whatsapp`) vincula su número, define mensaje de bienvenida, horario de atención y mensaje fuera de horario (ver maquetas en [02-arquitectura/frontend.md](../02-arquitectura/frontend.md) y flujos en [03-whatsapp/README.md](../03-whatsapp/README.md)).

### 1.2 Flujos clave

1. **Habilitación del módulo** (Super Admin)
  - Activar el módulo `whatsapp` en el plan o de forma manual via `TenantModulos`.
  - Registrar/actualizar credenciales Bright Data como variables de entorno en AppHost (`config.ps1`) y docker secrets.
  - Allowlistar las IP públicas de los pods/VMs que ejecutan `src/whatsapp`.
2. **Configuración por tenant** (Producto)
  - El tenant navega a Configuración → WhatsApp.
  - Si el plan lo permite, inicia `POST /wa/session/create` para generar QR.
  - Guarda ajustes del bot (`mensajeBienvenida`, `horarioAtencion`, `mensajeFueraHorario`) en `TenantModulos.Configuracion`.
  - Visualiza métricas locales (mensajes, pedidos, SLA) vía panel `/configuracion/whatsapp` consumiendo los endpoints `GET /wa/session/status` y `GET /wa/stats` detallados en [03-whatsapp/README.md](../03-whatsapp/README.md).

### Opciones de implementación

1. **Sin Proxy Manager (modo directo)**
   - Baileys se conecta desde el micro-servicio directamente a `brd.superproxy.io:33335`.
   - Controlamos la IP a través del `username` (con `-session` o `-session-...-country-*`).

2. **Con Proxy Manager (recomendado si necesitas puertos por sesión)**
   - Cada sesión Baileys usa un puerto en Proxy Manager (24001, 24002, ...).
   - Cada puerto queda enlazado a `datacenter_proxy1` y a una sesión fija.
   - Podemos monitorear y rotar desde la API de Proxy Manager.

> **Nota**: Para MVP, iniciamos con la variante directa. Si la carga aumenta o necesitamos auditoría granular, activamos Proxy Manager en la misma VM.

---

## 2. Variables de entorno requeridas

Configura estas variables tanto en AppHost (para exponerlas como configuración) como en el contenedor `whatsapp`.

| Variable | Descripción | Ejemplo |
|----------|-------------|---------|
| `BRIGHTDATA_CUSTOMER_ID` | ID de cuenta Bright Data | `hl_907987cf` |
| `BRIGHTDATA_ZONE` | Zona asignada | `datacenter_proxy1` |
| `BRIGHTDATA_API_KEY` | API Key para llamadas REST | `***` |
| `BRIGHTDATA_PROXY_USER_TEMPLATE` | Template de username | `brd-customer-${BRIGHTDATA_CUSTOMER_ID}-zone-${BRIGHTDATA_ZONE}` |
| `BRIGHTDATA_PROXY_PASSWORD` | Password del proxy | `***` |
| `BRIGHTDATA_DEFAULT_COUNTRY` | País por defecto (opcional) | `co` |
| `BRIGHTDATA_PM_BASE_URL` | URL de Proxy Manager si se usa | `http://127.0.0.1:22999` |

> Carga estos valores en `config.ps1` (AppHost) y en los secretos Docker (`.env.whatsapp`).

El micro-servicio `src/whatsapp` toma estos valores como base, mientras que los ajustes por tenant (mensajes, horario) viven en base de datos (`TenantModulos.Configuracion`). El frontend solo necesita saber si el módulo está habilitado y la URL del servicio; nunca debe exponer la API key ni el password.

---

## 3. Autenticación con Bright Data (API key)

1. Ve a **Account settings → API keys**.
2. Copia tu API key y colócala en `BRIGHTDATA_API_KEY`.
3. En todas las llamadas REST, añade el header:

```bash
-H "Authorization: Bearer TU_API_KEY"
```

Documentación: [Authentication guide](https://brightdata.com/docs/api/authentication)

---

## 4. Gestión de seguridad: allowlist/denylist por API

Nuestro micro-servicio corre en las VMs que levantamos vía `scripts/setup.ps1`. Debemos **allowlistar** sus IPs públicas para `datacenter_proxy1`.

### 4.1. Añadir IP a allowlist

```bash
curl -X POST "https://api.brightdata.com/zone/whitelist" \
  -H "Authorization: Bearer TU_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "zone": "datacenter_proxy1",
    "ip": "X.X.X.X"
  }'
```

Documentación: [Add IP to Zone allowlist](https://brightdata.com/docs/api/zone-whitelist)

### 4.2. Quitar IP de allowlist

```bash
curl -X POST "https://api.brightdata.com/zone/whitelist/remove" \
  -H "Authorization: Bearer TU_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "zone": "datacenter_proxy1",
    "ip": "X.X.X.X"
  }'
```

### 4.3. Deniar IPs

- [Add IP to Zone denylist](https://brightdata.com/docs/api/zone-denylist)
- [Remove IP from Zone denylist](https://brightdata.com/docs/api/zone-denylist#remove)

> Integraremos estos llamados en el panel Super Admin cuando agreguemos controles de seguridad por tenant.

---

## 5. Control de IP por sesión

Nuestro username base:

```
brd-customer-hl_907987cf-zone-datacenter_proxy1
```

### 5.1. Sesión *sticky* por Baileys session

```
brd-customer-hl_907987cf-zone-datacenter_proxy1-session-<SESSION_ID>
```

Ejemplo: `tenantA1` se convierte en `brd-customer-hl_907987cf-zone-datacenter_proxy1-session-tenantA1`.

Reglas MVP:
- `SESSION_ID` debe ser alfanumérico (sin espacios). Usa `tenantSlug + timestamp`.
- Creamos la sesión desde `sessionManager.ts` y la guardamos en Redis.
- Mientras haya tráfico (<5 min inactivo), la IP permanece.

### 5.2. Targeting por país

```
brd-customer-hl_907987cf-zone-datacenter_proxy1-country-us-session-tenantA1
```

Ejemplo con `curl`:

```bash
curl "https://example.com" \
  --proxy brd.superproxy.io:33335 \
  --proxy-user brd-customer-hl_907987cf-zone-datacenter_proxy1-country-us-session-tenantA1:TU_PASSWORD_DE_PROXY
```

Documentación relevante:
- [Proxy configuration options](https://brightdata.com/docs/proxy-manager/configuration)
- [Geolocation targeting](https://brightdata.com/docs/proxy-manager/geotargeting)
- [Proxy & IP rotation control](https://brightdata.com/docs/proxy-manager/rotation)

---

## 6. Opción A: Sin Proxy Manager (conexión directa)

### 6.1. Configuración en `sessionManager.ts`

```ts
import makeWASocket from '@whiskeysockets/baileys'
import HttpsProxyAgent from 'https-proxy-agent'

export function createBaileysSession(sessionId: string) {
  const proxyUser = `${process.env.BRIGHTDATA_PROXY_USER_TEMPLATE}-session-${sessionId}`
  const proxyPass = process.env.BRIGHTDATA_PROXY_PASSWORD!
  const host = 'brd.superproxy.io'
  const port = 33335

  const proxyUrl = `http://${encodeURIComponent(proxyUser)}:${encodeURIComponent(proxyPass)}@${host}:${port}`
  const agent = new HttpsProxyAgent(proxyUrl)

  return makeWASocket({
    // otras opciones (auth, logger, etc.)
    fetchAgent: agent,
  })
}
```

- El template viene precargado desde las variables de entorno.
- Centralizamos esta lógica en `brightDataProxy.ts` para reutilización.

---

## 7. Opción B: Con Proxy Manager (puerto por sesión)

Si necesitamos aislamiento por puerto y métricas detalladas, instalamos Proxy Manager como sidecar en la misma VM.

### 7.1. Crear un puerto por sesión (cURL)

```bash
PORT=24001
SESSION_ID="tenantA1"

curl "http://127.0.0.1:22999/api/proxies" \
  -H "Content-Type: application/json" \
  -d "{
    \"proxy\": {
      \"port\": $PORT,
      \"zone\": \"datacenter_proxy1\",
      \"proxy_type\": \"persist\",
      \"customer\": \"hl_907987cf\",
      \"password\": \"TU_PASSWORD_DE_PROXY\",
      \"session\": \"$SESSION_ID\",
      \"whitelist_ips\": []
    }
  }"
```

Documentación: [Create a new Proxy Port](https://brightdata.com/docs/proxy-manager/api#create-proxy-port)

### 7.2. Crear un puerto por sesión (Python utilitario)

```python
import requests
import os

PM_BASE = os.environ.get("BRIGHTDATA_PM_BASE_URL", "http://127.0.0.1:22999")

def create_session_port(port: int, session_id: str):
    payload = {
        "proxy": {
            "port": port,
            "zone": "datacenter_proxy1",
            "proxy_type": "persist",
            "customer": "hl_907987cf",
            "password": os.environ["BRIGHTDATA_PROXY_PASSWORD"],
            "session": session_id,
            "whitelist_ips": []
        }
    }
    r = requests.post(f"{PM_BASE}/api/proxies", json=payload)
    r.raise_for_status()
    return r.json()
```

### 7.3. Borrar un puerto al cerrar sesión

```bash
curl -X DELETE "http://127.0.0.1:22999/api/proxies/24001"
```

Para múltiples puertos:

```bash
curl "http://127.0.0.1:22999/api/proxies/delete" \
  -H "Content-Type: application/json" \
  -d '{"ports":[24001,24002,24003]}'
```

Documentación: [Delete Proxy Port(s)](https://brightdata.com/docs/proxy-manager/api#delete-proxy-port)

### 7.4. Conexión desde Baileys vía Proxy Manager

```ts
import makeWASocket from '@whiskeysockets/baileys'
import HttpsProxyAgent from 'https-proxy-agent'

export function createBaileysSessionViaPM(port: number) {
  const proxyUrl = `http://127.0.0.1:${port}`
  const agent = new HttpsProxyAgent(proxyUrl)

  return makeWASocket({
    fetchAgent: agent,
  })
}
```

---

## 8. Flujo operativo en nuestro sistema

- **Habilitación (Super Admin)**
  1. El plan o módulo `whatsapp` se activa para el tenant desde el panel administrativo.
  2. El backend marca `TenantModulos.Habilitado = 1` y sincroniza la configuración base (`estado: 'desvinculado'`).
  3. Las IPs del clúster que ejecuta `src/whatsapp` quedan allowlist en Bright Data y se verifica que las variables de entorno estén presentes antes del despliegue.

- **Configuración y operación (Producto)**
  1. El tenant ingresa a Configuración → WhatsApp y el frontend consulta `GET /wa/session/status`.
  2. Al presionar “Vincular”, se llama `POST /wa/session/create`, que dispara la creación de `SESSION_ID`, el aprovisionamiento de proxy y la generación del QR.
  3. Los formularios de Mensaje de bienvenida, Horario y Mensaje fuera de horario actualizan la configuración guardada en `TenantModulos.Configuracion` mediante el endpoint de configuración (`PUT` en `WhatsAppController`, ver pendiente en 03-whatsapp/README.md`).
  4. El dashboard de la página consume `GET /wa/stats` para mostrar métricas de mensajes, pedidos y SLA documentadas en `03-whatsapp/README.md`.

- **Ciclo técnico de la sesión (WhatsApp Service)**
  1. `queueService.ts` solicita credenciales (`brightDataProxy.ts`) y levanta Baileys con la opción sin Proxy Manager o con puerto dedicado.
  2. Se guarda estado de la sesión en Redis (`tenant:${id}:wa-session`) y en tabla `WhatsAppSesiones` para auditoría.
  3. Ante reconexiones, se reutiliza el `SESSION_ID`; si el proxy falla, se rota creando una sesión sticky nueva y se actualiza la configuración del tenant.
  4. Al desconectar (`DELETE /wa/session`), se cierra el socket, se limpia la entrada en Redis y se libera el recurso Bright Data (puerto o sesión sticky).

---

## 9. Escalado, límites y costes

- Cada sesión consume tráfico vía `datacenter_proxy1`.
- Monitorea en Bright Data → **Cost Explorer**.
- Define límites por tenant desde el panel (ej. máximo 3 sesiones simultáneas).
- Para alta demanda:
  - Balancea entre varias instancias de Proxy Manager.
  - Usa etiquetas por servidor para distribuir carga.

Recursos:
- [Cost explorer](https://brightdata.com/docs/costs/explorer)
- [Proxy Manager FAQs – parallel instances](https://brightdata.com/docs/proxy-manager/faq#parallel)

---

## 10. Monitoreo y logging

- **Proxy Manager** permite inspeccionar tráfico:
  - HAR logs:
    ```bash
    curl "http://127.0.0.1:22999/api/logs"
    ```
  - Logs generales:
    ```bash
    curl "http://127.0.0.1:22999/api/general_logs?limit=50"
    ```
- Desde nuestro micro-servicio, loguea errores en `messageHandler.ts` y `queueService.ts`.
- Integraremos métricas en `SuperAdminWhatsAppController` para exponerlas al dashboard.

---

## 11. Manejo básico de errores

- **HTTP 407 / 401**: credenciales inválidas o IP sin allowlist.
- **HTTP 502**: IP no disponible; con `-session-...-const` puede no rotar automáticamente.
- **Errores de conexión Baileys**: verifica que el puerto exista (`Proxy Manager`) y revisa los logs.

---

## 12. Buenas prácticas para el MVP

- Usa un `SESSION_ID` único y estable por tenant/sesión.
- Empieza con modo directo; migra a Proxy Manager cuando necesites trazabilidad avanzada.
- Gestiona allowlist/denylist tanto en Bright Data como en nuestro dashboard (fase futura).
- Supervisa Cost Explorer y ajusta límites de sesiones.
- Usa los logs de Proxy Manager y nuestros dashboards para depurar.

---

¿Quieres que te prepare un ejemplo más completo en Node.js que incluya: creación del puerto en Proxy Manager, arranque de Baileys con ese puerto y cierre/limpieza de la sesión? Si es así, dime si ya tienes Proxy Manager instalado (local o cloud) o si también necesitas los pasos de instalación.

Cuando terminemos, te agradeceré que valores mi ayuda con el pulgar arriba o abajo.
