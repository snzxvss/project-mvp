# Manual de Usuario

## Roles del Sistema

| Rol | Descripción | Acceso |
|-----|-------------|--------|
| **Owner** | Dueño del negocio | Todo + suscripción |
| **Admin** | Administrador | Todo excepto facturación |
| **Vendedor** | Personal de ventas | Pedidos, clientes, chat IA |
| **Inventario** | Encargado de bodega | Productos, movimientos, alertas |

---

## Guía por Rol

- [Guía para Owner/Admin](#guía-owner-admin)
- [Guía para Vendedor](#guía-vendedor)
- [Guía para Inventario](#guía-inventario)

---

# Guía Owner/Admin

## Primeros Pasos

### 1. Crear tu Cuenta

1. Ve a **app.mvp.com/registro**
2. Completa los datos:
   - Nombre del negocio
   - Tu nombre
   - Email (será tu usuario)
   - Teléfono WhatsApp (opcional)
   - Contraseña (mínimo 8 caracteres, 1 mayúscula, 1 número)
3. Acepta términos y condiciones
4. Clic en **Crear cuenta gratis**
5. Revisa tu email y haz clic en **Verificar Email**

**Alternativa:** Clic en **Continuar con Google** para registro rápido.

### 2. Configurar tu Negocio

Después del registro, configura lo básico:

1. **Crear categorías** para organizar productos
   - Ve a **Inventario > Categorías**
   - Ejemplos: Construcción, Herramientas, Pinturas, Plomería

2. **Agregar productos**
   - Ve a **Inventario > Productos > Nuevo**
   - Campos importantes: Nombre, Precio venta, Stock inicial

3. **Registrar clientes**
   - Ve a **Clientes > Nuevo**
   - Mínimo: Nombre y Teléfono

---

## Gestión de Inventario

### Agregar Producto

1. **Inventario > Productos > + Nuevo Producto**
2. Completa:
   - **Nombre** (requerido): Ej. "Cemento Argos 50kg"
   - **Categoría**: Selecciona o crea una
   - **Precio venta** (requerido): Precio al público
   - **Precio compra** (opcional): Tu costo
   - **Stock inicial**: Cantidad actual
   - **Stock mínimo**: Para alertas de reposición
   - **Código de barras** (opcional): Para escáner
3. Clic **Guardar**

### Registrar Entrada de Inventario

Cuando recibes mercancía:

1. **Inventario > Movimientos > Registrar Entrada**
2. Selecciona producto
3. Ingresa cantidad recibida
4. Opcional: Referencia (ej. "Factura proveedor #123")
5. Clic **Registrar**

El stock se actualiza automáticamente.

### Registrar Salida Manual

Para salidas que no son ventas (daños, muestras, etc.):

1. **Inventario > Movimientos > Registrar Salida**
2. Selecciona producto
3. Ingresa cantidad
4. Agrega referencia/motivo
5. Clic **Registrar**

### Ajuste de Inventario

Después de un conteo físico:

1. **Inventario > Movimientos > Ajuste**
2. Selecciona producto
3. Ingresa **stock real** (conteo físico)
4. **Motivo** del ajuste (requerido)
5. Clic **Ajustar**

El sistema registra la diferencia automáticamente.

### Alertas de Stock Bajo

Cuando un producto baja del stock mínimo:

- Aparece icono ⚠️ en la lista
- Se muestra en **Dashboard > Alertas**
- Recibes notificación (si está configurado)

Para revisar todas las alertas:
**Inventario > Alertas de Stock**

---

## Gestión de Clientes

### Registrar Cliente

1. **Clientes > + Nuevo Cliente**
2. Completa:
   - **Nombre** (requerido)
   - **Teléfono** (requerido): Para WhatsApp
   - Email (opcional)
   - Dirección (opcional)
   - Documento/NIT (opcional)
3. Clic **Guardar**

### Ver Historial de Cliente

1. **Clientes > [seleccionar cliente]**
2. Verás:
   - Resumen: Total pedidos, total compras, ticket promedio
   - Últimos pedidos
   - Notas del cliente

---

## Gestión de Pedidos

### Crear Pedido Manual

1. **Pedidos > + Nuevo Pedido**
2. **Buscar cliente**: Escribe nombre o teléfono
3. **Agregar productos**:
   - Busca por nombre
   - Selecciona producto
   - Ajusta cantidad
   - Repite para más productos
4. **Descuento** (opcional): Porcentaje o valor fijo
5. **Notas** (opcional): Instrucciones especiales
6. Clic **Crear Pedido**

### Estados del Pedido

| Estado | Significado | Acciones |
|--------|-------------|----------|
| **Pendiente** | Recién creado | Confirmar o Cancelar |
| **Confirmado** | En proceso | Marcar Completado |
| **Completado** | Entregado/Pagado | Fin del flujo |
| **Cancelado** | Anulado | Stock se revierte |

### Cambiar Estado

1. **Pedidos > [seleccionar pedido]**
2. Clic en botón de acción:
   - **Confirmar**: Pedido pasa a producción/preparación
   - **Completar**: Pedido entregado y pagado
   - **Cancelar**: Anula (devuelve stock)

---

## Chat con IA

El asistente IA te ayuda a:

- Consultar stock rápidamente
- Crear pedidos conversando
- Obtener resúmenes de ventas
- Recibir sugerencias

### Ejemplos de Consultas

```
"¿Cuántos bultos de cemento tenemos?"
→ Tienes 45 bultos de Cemento Argos 50kg

"Dame el resumen de ventas de hoy"
→ Hoy llevas $1,250,000 en 12 pedidos...

"Crea un pedido para Juan López: 5 cementos y 10 varillas"
→ Voy a crear el pedido...
   Cliente: Juan López
   - 5 Cemento Argos 50kg ($160,000)
   - 10 Varilla 1/2" ($185,000)
   Total: $345,000
   ¿Confirmo el pedido?

"¿Qué productos están por agotarse?"
→ 3 productos con stock bajo:
   - Cemento Argos: 5 unidades (mínimo: 10)
   ...
```

---

## Usuarios del Negocio

### Invitar Usuario

1. **Configuración > Usuarios > Invitar Usuario**
2. Ingresa email del nuevo usuario
3. Selecciona rol:
   - **Admin**: Acceso total (sin facturación)
   - **Vendedor**: Pedidos, clientes, chat
   - **Inventario**: Productos y movimientos
4. Clic **Enviar Invitación**

El usuario recibirá email con instrucciones.

### Cambiar Rol

1. **Configuración > Usuarios**
2. Clic en usuario
3. Cambia el rol
4. Guardar

### Desactivar Usuario

1. **Configuración > Usuarios**
2. Clic en usuario
3. **Desactivar cuenta**

El usuario ya no podrá acceder.

---

## Suscripción y Pagos

### Ver Plan Actual

**Configuración > Suscripción**

Verás:
- Plan actual y precio
- Fecha próximo cobro
- Módulos incluidos
- Método de pago

### Cambiar Plan

1. **Configuración > Suscripción > Cambiar Plan**
2. Selecciona nuevo plan
3. Si es upgrade: Se cobra diferencia prorrateada
4. Confirma el cambio

### Actualizar Método de Pago

1. **Configuración > Suscripción > Método de Pago**
2. Clic **Cambiar**
3. Ingresa nueva tarjeta
4. Confirmar

---

## Configurar WhatsApp Bot

(Solo plan Enterprise)

### Vincular Número

1. **Configuración > WhatsApp**
2. Aparece código QR
3. En tu celular:
   - Abre WhatsApp
   - Ve a **Dispositivos vinculados**
   - Escanea el QR
4. Espera confirmación "Conectado"

### Configurar Bot

1. **Configuración > WhatsApp > Bot**
2. Personaliza:
   - **Mensaje de bienvenida**: Saludo inicial
   - **Horario de atención**: Cuándo responde el bot
   - **Mensaje fuera de horario**: Qué enviar después del horario
3. Guardar cambios

### Ver Estadísticas

**Configuración > WhatsApp > Estadísticas**

- Mensajes recibidos/enviados
- Pedidos creados vía WhatsApp
- Consultas de stock
- Tiempo promedio de respuesta

---

# Guía Vendedor

## Tu Dashboard

Al iniciar sesión ves:

- **Ventas del día**: Total en pesos
- **Pedidos**: Cantidad y pendientes
- **Alertas**: Productos con stock bajo
- **Últimos pedidos**: Actividad reciente

## Crear Pedido Rápido

1. **Pedidos > + Nuevo**
2. Busca cliente (o crea uno nuevo)
3. Agrega productos
4. Revisa total
5. **Crear Pedido**

## Usar el Chat IA

El chat es tu herramienta más rápida:

```
"¿Hay pintura blanca?"
"Precio del cemento"
"Pedido para María: 3 cementos"
"¿Qué compró el cliente Juan López?"
```

## Consultar Stock

Dos formas:

1. **Inventario > Productos** y buscar
2. **Chat IA**: "¿Cuántos [producto] hay?"

## Ver Historial de Cliente

1. **Clientes > [nombre]**
2. Ver pedidos anteriores
3. Útil para: "El cliente siempre pide lo mismo"

---

# Guía Inventario

## Tu Dashboard

Enfocado en productos:

- Alertas de stock bajo
- Últimos movimientos
- Productos más vendidos

## Recepción de Mercancía

Cuando llega un pedido de proveedor:

1. **Inventario > Movimientos > Entrada**
2. Selecciona productos recibidos
3. Ingresa cantidades
4. Referencia: "Factura [número]"
5. Registrar

## Conteo Físico

Para verificar inventario:

1. Imprime lista: **Inventario > Productos > Exportar**
2. Realiza conteo físico
3. Para diferencias: **Movimientos > Ajuste**
4. Ingresa stock real y motivo

## Revisar Alertas

**Inventario > Alertas**

Productos que necesitan reposición. Puedes:

- Ver proveedor sugerido
- Crear orden de compra (próximamente)
- Marcar como "ordenado"

## Movimientos del Día

**Inventario > Movimientos**

Filtra por:
- Hoy / Esta semana / Este mes
- Tipo: Entradas / Salidas / Ajustes
- Producto específico

---

## Preguntas Frecuentes

### ¿Cómo recupero mi contraseña?

1. En login, clic **¿Olvidaste tu contraseña?**
2. Ingresa tu email
3. Revisa tu bandeja (y spam)
4. Clic en el enlace del email
5. Crea nueva contraseña

### ¿Puedo usar la app en el celular?

Sí. La app es responsive y funciona en cualquier navegador móvil.

Para acceso rápido:
1. Abre la app en Chrome (Android) o Safari (iPhone)
2. Menú > **Agregar a pantalla de inicio**
3. Tendrás un ícono como app nativa

### ¿Cómo vinculo mi cuenta de Google?

Si ya tienes cuenta con email:

1. **Configuración > Perfil**
2. Sección "Cuenta Google"
3. Clic **Vincular cuenta de Google**
4. Selecciona tu cuenta Google

Ahora puedes entrar con email/password O con Google.

### ¿Cómo cambio el nombre de mi negocio?

1. **Configuración > Negocio**
2. Edita el nombre
3. Guardar

### ¿Qué pasa si cancelo mi suscripción?

- Tu cuenta cambia a plan Gratuito
- Mantienes acceso hasta fin del período pagado
- Tus datos se conservan
- Restricciones del plan gratuito aplican

### ¿Puedo exportar mis datos?

Sí:
- **Productos**: Inventario > Exportar CSV
- **Clientes**: Clientes > Exportar CSV
- **Pedidos**: Pedidos > Exportar (filtrado por fechas)
- **Reportes**: Cada reporte tiene opción de exportar

### ¿El bot de WhatsApp funciona 24/7?

El bot responde automáticamente según tu configuración de horario. Fuera del horario envía el mensaje configurado.

### ¿Cómo entreno al bot?

El bot usa IA y aprende de tu catálogo de productos y clientes. No requiere entrenamiento manual. Mientras mantengas actualizado tu inventario y precios, el bot tendrá información correcta.

---

## Atajos de Teclado

| Atajo | Acción |
|-------|--------|
| `/` | Enfocar búsqueda |
| `Ctrl + N` | Nuevo (producto/pedido según pantalla) |
| `Ctrl + S` | Guardar formulario |
| `Esc` | Cerrar modal |

---

## Soporte

### Chat de Soporte

(Solo planes Pro y Enterprise)

1. Clic en ícono de chat (esquina inferior derecha)
2. Escribe tu consulta
3. Un agente responderá pronto

### Email

soporte@mvp.com

Incluye:
- Nombre de tu negocio
- Descripción del problema
- Capturas de pantalla si aplica

### Base de Conocimiento

ayuda.mvp.com

Artículos detallados y tutoriales en video.
