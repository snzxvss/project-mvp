# API OpenAPI / Swagger

## Configuración Swagger

```csharp
// MVP.API/Program.cs
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "MVP API",
        Version = "v1",
        Description = "API para sistema de gestión de inventario, pedidos y clientes",
        Contact = new OpenApiContact
        {
            Name = "Soporte MVP",
            Email = "soporte@mvp.com"
        }
    });

    // JWT Authentication
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header usando el esquema Bearer. Ejemplo: 'Bearer {token}'",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });

    // XML Documentation
    var xmlFile = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
    var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
    options.IncludeXmlComments(xmlPath);

    // Custom Schema IDs
    options.CustomSchemaIds(type => type.FullName?.Replace("+", "."));
});

// Habilitar en desarrollo y staging
if (app.Environment.IsDevelopment() || app.Environment.IsStaging())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "MVP API v1");
        options.RoutePrefix = "swagger";
        options.DocExpansion(DocExpansion.None);
        options.DefaultModelsExpandDepth(-1);
    });
}
```

---

## Especificación OpenAPI

```yaml
# openapi.yaml (generado automáticamente, aquí como referencia)
openapi: 3.0.1
info:
  title: MVP API
  description: API para sistema de gestión de inventario, pedidos y clientes
  version: v1
  contact:
    name: Soporte MVP
    email: soporte@mvp.com

servers:
  - url: https://api.mvp.com
    description: Production
  - url: https://staging-api.mvp.com
    description: Staging
  - url: http://localhost:5000
    description: Development

tags:
  - name: Auth
    description: Autenticación y autorización
  - name: Productos
    description: Gestión de productos e inventario
  - name: Clientes
    description: Gestión de clientes
  - name: Pedidos
    description: Gestión de pedidos
  - name: Movimientos
    description: Movimientos de inventario
  - name: Categorias
    description: Categorías de productos
  - name: Reportes
    description: Reportes y estadísticas
  - name: Configuracion
    description: Configuración del tenant

security:
  - Bearer: []

paths:
  # ═══════════════════════════════════════════════════════════════
  # AUTH
  # ═══════════════════════════════════════════════════════════════
  /api/auth/login:
    post:
      tags: [Auth]
      summary: Iniciar sesión
      security: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/LoginRequest'
      responses:
        '200':
          description: Login exitoso
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/LoginResponse'
        '401':
          description: Credenciales inválidas
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'

  /api/auth/registro:
    post:
      tags: [Auth]
      summary: Registrar nuevo tenant
      security: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/RegistroRequest'
      responses:
        '201':
          description: Registro exitoso
        '400':
          description: Datos inválidos
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ValidationErrorResponse'

  /api/auth/refresh:
    post:
      tags: [Auth]
      summary: Renovar access token
      security: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                refreshToken:
                  type: string
      responses:
        '200':
          description: Token renovado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/LoginResponse'
        '401':
          description: Refresh token inválido o expirado

  /api/auth/google:
    post:
      tags: [Auth]
      summary: Login/Registro con Google OAuth
      security: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                credential:
                  type: string
                  description: Google ID Token
      responses:
        '200':
          description: Login exitoso
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/GoogleAuthResponse'

  /api/auth/logout:
    post:
      tags: [Auth]
      summary: Cerrar sesión
      responses:
        '204':
          description: Logout exitoso

  /api/auth/me:
    get:
      tags: [Auth]
      summary: Obtener usuario actual
      responses:
        '200':
          description: Datos del usuario
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UsuarioDto'

  # ═══════════════════════════════════════════════════════════════
  # PRODUCTOS
  # ═══════════════════════════════════════════════════════════════
  /api/productos:
    get:
      tags: [Productos]
      summary: Listar productos
      parameters:
        - name: busqueda
          in: query
          schema:
            type: string
          description: Buscar por nombre o código
        - name: categoriaId
          in: query
          schema:
            type: integer
          description: Filtrar por categoría
        - name: estado
          in: query
          schema:
            type: string
            enum: [activo, inactivo, todos]
            default: activo
        - name: stockBajo
          in: query
          schema:
            type: boolean
          description: Solo productos con stock bajo
        - $ref: '#/components/parameters/PageNumber'
        - $ref: '#/components/parameters/PageSize'
      responses:
        '200':
          description: Lista de productos
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PaginatedProductos'

    post:
      tags: [Productos]
      summary: Crear producto
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ProductoCreateRequest'
      responses:
        '201':
          description: Producto creado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProductoDto'
        '400':
          description: Datos inválidos
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ValidationErrorResponse'

  /api/productos/{id}:
    get:
      tags: [Productos]
      summary: Obtener producto por ID
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        '200':
          description: Producto encontrado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProductoDetalleDto'
        '404':
          description: Producto no encontrado

    put:
      tags: [Productos]
      summary: Actualizar producto
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ProductoUpdateRequest'
      responses:
        '200':
          description: Producto actualizado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProductoDto'
        '404':
          description: Producto no encontrado

    delete:
      tags: [Productos]
      summary: Eliminar producto (soft delete)
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        '204':
          description: Producto eliminado
        '404':
          description: Producto no encontrado

  /api/productos/buscar:
    get:
      tags: [Productos]
      summary: Buscar productos (autocompletado)
      parameters:
        - name: q
          in: query
          required: true
          schema:
            type: string
            minLength: 2
          description: Término de búsqueda (mínimo 2 caracteres)
        - name: limite
          in: query
          schema:
            type: integer
            default: 10
            maximum: 50
      responses:
        '200':
          description: Resultados de búsqueda
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/ProductoBusquedaDto'

  /api/productos/alertas:
    get:
      tags: [Productos]
      summary: Productos con stock bajo
      responses:
        '200':
          description: Lista de alertas
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/AlertaStockDto'

  # ═══════════════════════════════════════════════════════════════
  # CLIENTES
  # ═══════════════════════════════════════════════════════════════
  /api/clientes:
    get:
      tags: [Clientes]
      summary: Listar clientes
      parameters:
        - name: busqueda
          in: query
          schema:
            type: string
        - $ref: '#/components/parameters/PageNumber'
        - $ref: '#/components/parameters/PageSize'
      responses:
        '200':
          description: Lista de clientes
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PaginatedClientes'

    post:
      tags: [Clientes]
      summary: Crear cliente
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ClienteCreateRequest'
      responses:
        '201':
          description: Cliente creado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ClienteDto'

  /api/clientes/{id}:
    get:
      tags: [Clientes]
      summary: Obtener cliente por ID
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        '200':
          description: Cliente encontrado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ClienteDetalleDto'
        '404':
          description: Cliente no encontrado

    put:
      tags: [Clientes]
      summary: Actualizar cliente
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ClienteUpdateRequest'
      responses:
        '200':
          description: Cliente actualizado

  /api/clientes/{id}/pedidos:
    get:
      tags: [Clientes]
      summary: Historial de pedidos del cliente
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
        - $ref: '#/components/parameters/PageNumber'
        - $ref: '#/components/parameters/PageSize'
      responses:
        '200':
          description: Historial de pedidos
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PaginatedPedidos'

  /api/clientes/buscar:
    get:
      tags: [Clientes]
      summary: Buscar clientes (autocompletado)
      parameters:
        - name: q
          in: query
          required: true
          schema:
            type: string
            minLength: 2
      responses:
        '200':
          description: Resultados de búsqueda
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/ClienteBusquedaDto'

  # ═══════════════════════════════════════════════════════════════
  # PEDIDOS
  # ═══════════════════════════════════════════════════════════════
  /api/pedidos:
    get:
      tags: [Pedidos]
      summary: Listar pedidos
      parameters:
        - name: estado
          in: query
          schema:
            type: string
            enum: [pendiente, confirmado, completado, cancelado, todos]
        - name: fechaDesde
          in: query
          schema:
            type: string
            format: date
        - name: fechaHasta
          in: query
          schema:
            type: string
            format: date
        - name: clienteId
          in: query
          schema:
            type: integer
        - $ref: '#/components/parameters/PageNumber'
        - $ref: '#/components/parameters/PageSize'
      responses:
        '200':
          description: Lista de pedidos
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PaginatedPedidos'

    post:
      tags: [Pedidos]
      summary: Crear pedido
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/PedidoCreateRequest'
      responses:
        '201':
          description: Pedido creado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PedidoDto'
        '400':
          description: Error de validación (ej. stock insuficiente)
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'

  /api/pedidos/{id}:
    get:
      tags: [Pedidos]
      summary: Obtener pedido por ID
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        '200':
          description: Pedido encontrado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PedidoDetalleDto'
        '404':
          description: Pedido no encontrado

  /api/pedidos/{id}/estado:
    patch:
      tags: [Pedidos]
      summary: Cambiar estado del pedido
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [estado]
              properties:
                estado:
                  type: string
                  enum: [confirmado, completado, cancelado]
                notas:
                  type: string
      responses:
        '200':
          description: Estado actualizado
        '400':
          description: Transición de estado inválida

  # ═══════════════════════════════════════════════════════════════
  # MOVIMIENTOS
  # ═══════════════════════════════════════════════════════════════
  /api/movimientos:
    get:
      tags: [Movimientos]
      summary: Listar movimientos de inventario
      parameters:
        - name: productoId
          in: query
          schema:
            type: integer
        - name: tipo
          in: query
          schema:
            type: string
            enum: [entrada, salida, ajuste]
        - name: fechaDesde
          in: query
          schema:
            type: string
            format: date
        - name: fechaHasta
          in: query
          schema:
            type: string
            format: date
        - $ref: '#/components/parameters/PageNumber'
        - $ref: '#/components/parameters/PageSize'
      responses:
        '200':
          description: Lista de movimientos
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PaginatedMovimientos'

  /api/movimientos/entrada:
    post:
      tags: [Movimientos]
      summary: Registrar entrada de inventario
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MovimientoEntradaRequest'
      responses:
        '201':
          description: Entrada registrada

  /api/movimientos/salida:
    post:
      tags: [Movimientos]
      summary: Registrar salida de inventario
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MovimientoSalidaRequest'
      responses:
        '201':
          description: Salida registrada
        '400':
          description: Stock insuficiente

  /api/movimientos/ajuste:
    post:
      tags: [Movimientos]
      summary: Registrar ajuste de inventario
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MovimientoAjusteRequest'
      responses:
        '201':
          description: Ajuste registrado

  # ═══════════════════════════════════════════════════════════════
  # CATEGORIAS
  # ═══════════════════════════════════════════════════════════════
  /api/categorias:
    get:
      tags: [Categorias]
      summary: Listar categorías
      responses:
        '200':
          description: Lista de categorías
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/CategoriaDto'

    post:
      tags: [Categorias]
      summary: Crear categoría
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CategoriaCreateRequest'
      responses:
        '201':
          description: Categoría creada

  # ═══════════════════════════════════════════════════════════════
  # REPORTES
  # ═══════════════════════════════════════════════════════════════
  /api/reportes/dashboard:
    get:
      tags: [Reportes]
      summary: Datos para dashboard
      responses:
        '200':
          description: Métricas del dashboard
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/DashboardDto'

  /api/reportes/ventas:
    get:
      tags: [Reportes]
      summary: Reporte de ventas
      parameters:
        - name: fechaDesde
          in: query
          required: true
          schema:
            type: string
            format: date
        - name: fechaHasta
          in: query
          required: true
          schema:
            type: string
            format: date
        - name: agruparPor
          in: query
          schema:
            type: string
            enum: [dia, semana, mes]
            default: dia
      responses:
        '200':
          description: Datos de ventas
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ReporteVentasDto'

  /api/reportes/inventario:
    get:
      tags: [Reportes]
      summary: Reporte de inventario
      parameters:
        - name: categoriaId
          in: query
          schema:
            type: integer
      responses:
        '200':
          description: Estado del inventario
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ReporteInventarioDto'

  # ═══════════════════════════════════════════════════════════════
  # MCP / IA
  # ═══════════════════════════════════════════════════════════════
  /api/ia/chat:
    post:
      tags: [IA]
      summary: Enviar mensaje al asistente IA
      description: Requiere módulo ia_asistente activo
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/IAChatRequest'
      responses:
        '200':
          description: Respuesta del asistente
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/IAChatResponse'
        '403':
          description: Módulo IA no disponible en el plan actual

components:
  # ═══════════════════════════════════════════════════════════════
  # PARAMETERS
  # ═══════════════════════════════════════════════════════════════
  parameters:
    PageNumber:
      name: pagina
      in: query
      schema:
        type: integer
        minimum: 1
        default: 1
      description: Número de página

    PageSize:
      name: porPagina
      in: query
      schema:
        type: integer
        minimum: 1
        maximum: 100
        default: 20
      description: Elementos por página

  # ═══════════════════════════════════════════════════════════════
  # SCHEMAS
  # ═══════════════════════════════════════════════════════════════
  schemas:
    # --- Auth ---
    LoginRequest:
      type: object
      required: [email, password]
      properties:
        email:
          type: string
          format: email
        password:
          type: string
          minLength: 8

    LoginResponse:
      type: object
      properties:
        accessToken:
          type: string
        refreshToken:
          type: string
        expiresIn:
          type: integer
          description: Segundos hasta expiración
        usuario:
          $ref: '#/components/schemas/UsuarioDto'

    RegistroRequest:
      type: object
      required: [nombreNegocio, nombre, email, password]
      properties:
        nombreNegocio:
          type: string
          minLength: 3
          maxLength: 200
        nombre:
          type: string
          minLength: 2
          maxLength: 200
        email:
          type: string
          format: email
        telefono:
          type: string
          pattern: '^\+?[0-9]{10,15}$'
        password:
          type: string
          minLength: 8
          description: Mínimo 8 caracteres, 1 mayúscula, 1 número

    GoogleAuthResponse:
      type: object
      properties:
        accessToken:
          type: string
        refreshToken:
          type: string
        esNuevo:
          type: boolean
          description: True si es registro nuevo
        usuario:
          $ref: '#/components/schemas/UsuarioDto'

    UsuarioDto:
      type: object
      properties:
        id:
          type: integer
        nombre:
          type: string
        email:
          type: string
        rol:
          type: string
          enum: [owner, admin, vendedor, inventario]
        tenant:
          $ref: '#/components/schemas/TenantDto'

    TenantDto:
      type: object
      properties:
        id:
          type: integer
        codigo:
          type: string
        nombre:
          type: string
        plan:
          type: string
          enum: [gratuito, pro, enterprise]

    # --- Productos ---
    ProductoDto:
      type: object
      properties:
        id:
          type: integer
        nombre:
          type: string
        codigo:
          type: string
        codigoBarras:
          type: string
        categoriaId:
          type: integer
        categoriaNombre:
          type: string
        stockActual:
          type: integer
        stockMinimo:
          type: integer
        precioCompra:
          type: number
          format: decimal
        precioVenta:
          type: number
          format: decimal
        estado:
          type: string
          enum: [activo, inactivo]
        imagenUrl:
          type: string
          format: uri

    ProductoDetalleDto:
      allOf:
        - $ref: '#/components/schemas/ProductoDto'
        - type: object
          properties:
            descripcion:
              type: string
            stockMaximo:
              type: integer
            unidadMedida:
              type: string
            ultimosMovimientos:
              type: array
              items:
                $ref: '#/components/schemas/MovimientoDto'
            creadoEn:
              type: string
              format: date-time
            actualizadoEn:
              type: string
              format: date-time

    ProductoCreateRequest:
      type: object
      required: [nombre, precioVenta]
      properties:
        nombre:
          type: string
          minLength: 3
          maxLength: 200
        codigo:
          type: string
          description: Auto-generado si no se proporciona
        codigoBarras:
          type: string
        categoriaId:
          type: integer
        descripcion:
          type: string
          maxLength: 1000
        stockActual:
          type: integer
          minimum: 0
          default: 0
        stockMinimo:
          type: integer
          minimum: 0
          default: 0
        stockMaximo:
          type: integer
        precioCompra:
          type: number
          minimum: 0
        precioVenta:
          type: number
          minimum: 0
        unidadMedida:
          type: string
          default: unidad

    ProductoUpdateRequest:
      type: object
      properties:
        nombre:
          type: string
        categoriaId:
          type: integer
        descripcion:
          type: string
        stockMinimo:
          type: integer
        stockMaximo:
          type: integer
        precioCompra:
          type: number
        precioVenta:
          type: number
        estado:
          type: string
          enum: [activo, inactivo]

    ProductoBusquedaDto:
      type: object
      properties:
        id:
          type: integer
        nombre:
          type: string
        codigo:
          type: string
        stockActual:
          type: integer
        precioVenta:
          type: number

    AlertaStockDto:
      type: object
      properties:
        productoId:
          type: integer
        nombre:
          type: string
        stockActual:
          type: integer
        stockMinimo:
          type: integer
        diferencia:
          type: integer

    # --- Clientes ---
    ClienteDto:
      type: object
      properties:
        id:
          type: integer
        nombre:
          type: string
        telefono:
          type: string
        email:
          type: string
        documento:
          type: string
        direccion:
          type: string
        totalPedidos:
          type: integer
        totalCompras:
          type: number

    ClienteDetalleDto:
      allOf:
        - $ref: '#/components/schemas/ClienteDto'
        - type: object
          properties:
            notas:
              type: string
            creadoEn:
              type: string
              format: date-time
            ultimoPedido:
              type: string
              format: date-time
            ultimosPedidos:
              type: array
              items:
                $ref: '#/components/schemas/PedidoResumenDto'

    ClienteCreateRequest:
      type: object
      required: [nombre, telefono]
      properties:
        nombre:
          type: string
          minLength: 2
          maxLength: 200
        telefono:
          type: string
        email:
          type: string
          format: email
        documento:
          type: string
        direccion:
          type: string
        notas:
          type: string

    ClienteUpdateRequest:
      type: object
      properties:
        nombre:
          type: string
        telefono:
          type: string
        email:
          type: string
        documento:
          type: string
        direccion:
          type: string
        notas:
          type: string

    ClienteBusquedaDto:
      type: object
      properties:
        id:
          type: integer
        nombre:
          type: string
        telefono:
          type: string

    # --- Pedidos ---
    PedidoDto:
      type: object
      properties:
        id:
          type: integer
        numero:
          type: string
        clienteId:
          type: integer
        clienteNombre:
          type: string
        fecha:
          type: string
          format: date-time
        subtotal:
          type: number
        descuento:
          type: number
        total:
          type: number
        estado:
          type: string
          enum: [pendiente, confirmado, completado, cancelado]
        origen:
          type: string
          enum: [web, whatsapp]

    PedidoDetalleDto:
      allOf:
        - $ref: '#/components/schemas/PedidoDto'
        - type: object
          properties:
            items:
              type: array
              items:
                $ref: '#/components/schemas/PedidoItemDto'
            notas:
              type: string
            historial:
              type: array
              items:
                $ref: '#/components/schemas/PedidoHistorialDto'
            creadoPor:
              type: string
            creadoEn:
              type: string
              format: date-time

    PedidoResumenDto:
      type: object
      properties:
        id:
          type: integer
        numero:
          type: string
        fecha:
          type: string
          format: date-time
        total:
          type: number
        estado:
          type: string

    PedidoItemDto:
      type: object
      properties:
        productoId:
          type: integer
        productoNombre:
          type: string
        cantidad:
          type: integer
        precioUnitario:
          type: number
        subtotal:
          type: number

    PedidoHistorialDto:
      type: object
      properties:
        fecha:
          type: string
          format: date-time
        accion:
          type: string
        usuario:
          type: string
        notas:
          type: string

    PedidoCreateRequest:
      type: object
      required: [clienteId, items]
      properties:
        clienteId:
          type: integer
        items:
          type: array
          minItems: 1
          items:
            type: object
            required: [productoId, cantidad]
            properties:
              productoId:
                type: integer
              cantidad:
                type: integer
                minimum: 1
              precioUnitario:
                type: number
                description: Opcional, usa precio del producto si no se especifica
        descuento:
          type: number
          minimum: 0
        notas:
          type: string

    # --- Movimientos ---
    MovimientoDto:
      type: object
      properties:
        id:
          type: integer
        productoId:
          type: integer
        productoNombre:
          type: string
        tipo:
          type: string
          enum: [entrada, salida, ajuste]
        cantidad:
          type: integer
        stockAnterior:
          type: integer
        stockNuevo:
          type: integer
        referencia:
          type: string
          description: "Ej: Pedido #1234, Compra a proveedor"
        notas:
          type: string
        fecha:
          type: string
          format: date-time
        usuario:
          type: string

    MovimientoEntradaRequest:
      type: object
      required: [productoId, cantidad]
      properties:
        productoId:
          type: integer
        cantidad:
          type: integer
          minimum: 1
        referencia:
          type: string
        notas:
          type: string

    MovimientoSalidaRequest:
      type: object
      required: [productoId, cantidad]
      properties:
        productoId:
          type: integer
        cantidad:
          type: integer
          minimum: 1
        referencia:
          type: string
        notas:
          type: string

    MovimientoAjusteRequest:
      type: object
      required: [productoId, stockNuevo, motivo]
      properties:
        productoId:
          type: integer
        stockNuevo:
          type: integer
          minimum: 0
        motivo:
          type: string
          description: Razón del ajuste

    # --- Categorías ---
    CategoriaDto:
      type: object
      properties:
        id:
          type: integer
        nombre:
          type: string
        descripcion:
          type: string
        productosCount:
          type: integer

    CategoriaCreateRequest:
      type: object
      required: [nombre]
      properties:
        nombre:
          type: string
          minLength: 2
          maxLength: 100
        descripcion:
          type: string

    # --- Reportes ---
    DashboardDto:
      type: object
      properties:
        ventasHoy:
          type: number
        ventasSemana:
          type: number
        pedidosHoy:
          type: integer
        pedidosPendientes:
          type: integer
        productosActivos:
          type: integer
        alertasStock:
          type: integer
        ventasUltimos7Dias:
          type: array
          items:
            type: object
            properties:
              fecha:
                type: string
                format: date
              total:
                type: number

    ReporteVentasDto:
      type: object
      properties:
        totalVentas:
          type: number
        totalPedidos:
          type: integer
        ticketPromedio:
          type: number
        ventasPorPeriodo:
          type: array
          items:
            type: object
            properties:
              periodo:
                type: string
              total:
                type: number
              pedidos:
                type: integer
        topProductos:
          type: array
          items:
            type: object
            properties:
              productoId:
                type: integer
              nombre:
                type: string
              cantidadVendida:
                type: integer
              totalVentas:
                type: number

    ReporteInventarioDto:
      type: object
      properties:
        totalProductos:
          type: integer
        valorInventario:
          type: number
        productosStockBajo:
          type: integer
        productosSinStock:
          type: integer
        porCategoria:
          type: array
          items:
            type: object
            properties:
              categoriaId:
                type: integer
              nombre:
                type: string
              productos:
                type: integer
              valor:
                type: number

    # --- IA ---
    IAChatRequest:
      type: object
      required: [mensaje]
      properties:
        mensaje:
          type: string
          maxLength: 1000
        sessionId:
          type: string
          description: Para mantener contexto de conversación

    IAChatResponse:
      type: object
      properties:
        respuesta:
          type: string
        sessionId:
          type: string
        accionesRealizadas:
          type: array
          items:
            type: string
        requiereConfirmacion:
          type: object
          properties:
            accion:
              type: string
            detalles:
              type: object

    # --- Paginación ---
    PaginatedProductos:
      allOf:
        - $ref: '#/components/schemas/PaginationMeta'
        - type: object
          properties:
            items:
              type: array
              items:
                $ref: '#/components/schemas/ProductoDto'

    PaginatedClientes:
      allOf:
        - $ref: '#/components/schemas/PaginationMeta'
        - type: object
          properties:
            items:
              type: array
              items:
                $ref: '#/components/schemas/ClienteDto'

    PaginatedPedidos:
      allOf:
        - $ref: '#/components/schemas/PaginationMeta'
        - type: object
          properties:
            items:
              type: array
              items:
                $ref: '#/components/schemas/PedidoDto'

    PaginatedMovimientos:
      allOf:
        - $ref: '#/components/schemas/PaginationMeta'
        - type: object
          properties:
            items:
              type: array
              items:
                $ref: '#/components/schemas/MovimientoDto'

    PaginationMeta:
      type: object
      properties:
        pagina:
          type: integer
        porPagina:
          type: integer
        totalItems:
          type: integer
        totalPaginas:
          type: integer

    # --- Errores ---
    ErrorResponse:
      type: object
      properties:
        error:
          type: string
        mensaje:
          type: string
        codigo:
          type: string

    ValidationErrorResponse:
      type: object
      properties:
        error:
          type: string
          default: Validation Error
        errores:
          type: object
          additionalProperties:
            type: array
            items:
              type: string

  securitySchemes:
    Bearer:
      type: http
      scheme: bearer
      bearerFormat: JWT
```

---

## Acceso a Swagger

| Ambiente | URL |
|----------|-----|
| Development | http://localhost:5000/swagger |
| Staging | https://staging.mvp.com/swagger |
| Production | No disponible (deshabilitado) |
