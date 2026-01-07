# API Backend - .NET 8

## Responsabilidades

- Logica de negocio
- Validaciones
- Acceso a datos (Entity Framework Core + LINQ)
- Autenticacion JWT
- Autorizacion RBAC
- Auditoria

## Stack de Datos

| Componente | Tecnologia |
|------------|------------|
| ORM | Entity Framework Core 8 (Database-First) |
| Consultas | LINQ (sin SQL crudo en codigo) |
| Esquema BD | Scripts SQL manuales (sin migraciones EF) |

**Enfoque Database-First:**
- Tu controlas la BD con scripts SQL
- EF Core mapea tablas existentes via scaffold
- Sin `dotnet ef migrations` - tu decides el esquema
- Cambios en BD = ejecutar scaffold para regenerar entidades

## Estructura (3 Capas)

```
src/api/
├── MVP.API/                    # Capa Presentacion
│   ├── Controllers/
│   │   ├── ProductosController.cs
│   │   ├── ClientesController.cs
│   │   ├── PedidosController.cs
│   │   └── AuthController.cs
│   ├── Middleware/
│   │   ├── TenantMiddleware.cs
│   │   └── ErrorHandlingMiddleware.cs
│   └── Program.cs
│
├── MVP.Core/                   # Capa Negocio
│   ├── Services/
│   │   ├── ProductoService.cs
│   │   ├── ClienteService.cs
│   │   └── PedidoService.cs
│   ├── DTOs/
│   │   ├── ProductoDto.cs
│   │   └── PedidoDto.cs
│   └── Interfaces/
│       ├── IProductoService.cs
│       └── ITenantContext.cs
│
└── MVP.Data/                   # Capa Datos (Auto-generada)
    ├── Entities/               # Scaffold genera estas
    │   ├── Producto.cs
    │   ├── Cliente.cs
    │   └── Pedido.cs
    └── MVPContext.cs           # DbContext generado
```

## Auto-Scaffold (Pre-Build)

```xml
<!-- MVP.Data.csproj -->
<Target Name="ScaffoldEntities" BeforeTargets="BeforeCompile">
  <Exec Command="dotnet ef dbcontext scaffold
    &quot;Name=ConnectionStrings:Default&quot;
    Microsoft.EntityFrameworkCore.SqlServer
    --output-dir Entities
    --context MVPContext
    --force
    --no-onconfiguring" />
</Target>
```

**Flujo:**
```
1. Modificas BD con script SQL
2. Compilas proyecto (F5 o dotnet build)
3. Entidades se regeneran automaticamente
4. LINQ funciona con nueva estructura
```

## DbContext con Multi-Tenant

```csharp
public class MVPContext : DbContext
{
    private readonly ITenantContext _tenant;

    public DbSet<Producto> Productos => Set<Producto>();
    public DbSet<Cliente> Clientes => Set<Cliente>();
    public DbSet<Pedido> Pedidos => Set<Pedido>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Filtro global automatico por tenant
        modelBuilder.Entity<Producto>()
            .HasQueryFilter(p => p.TenantId == _tenant.TenantId);

        modelBuilder.Entity<Cliente>()
            .HasQueryFilter(c => c.TenantId == _tenant.TenantId);

        modelBuilder.Entity<Pedido>()
            .HasQueryFilter(p => p.TenantId == _tenant.TenantId);
    }
}
```

## Servicios con LINQ

```csharp
public class ProductoService : IProductoService
{
    private readonly MVPContext _db;

    // Listar con filtros
    public async Task<List<ProductoDto>> GetAllAsync(string? busqueda = null)
    {
        var query = _db.Productos
            .Include(p => p.Categoria)
            .Where(p => p.Estado == "activo");

        if (!string.IsNullOrEmpty(busqueda))
            query = query.Where(p =>
                p.Nombre.Contains(busqueda) ||
                p.Codigo.Contains(busqueda));

        return await query
            .OrderBy(p => p.Nombre)
            .Select(p => new ProductoDto(p))
            .ToListAsync();
    }

    // Alertas de stock bajo
    public async Task<List<ProductoDto>> GetAlertasStockAsync()
    {
        return await _db.Productos
            .Where(p => p.StockActual <= p.StockMinimo)
            .OrderBy(p => p.StockActual)
            .Select(p => new ProductoDto(p))
            .ToListAsync();
    }
}
```

## Transacciones

```csharp
public async Task RegistrarSalida(SalidaRequest request)
{
    using var transaction = await _db.Database.BeginTransactionAsync();

    try
    {
        // 1. Actualizar stock
        var producto = await _db.Productos.FindAsync(request.ProductoId);
        var stockAnterior = producto.StockActual;
        producto.StockActual -= request.Cantidad;

        // 2. Crear movimiento
        _db.Movimientos.Add(new Movimiento
        {
            ProductoId = request.ProductoId,
            Tipo = "salida",
            Cantidad = request.Cantidad,
            StockAnterior = stockAnterior,
            StockNuevo = producto.StockActual
        });

        await _db.SaveChangesAsync();
        await transaction.CommitAsync();
    }
    catch
    {
        await transaction.RollbackAsync();
        throw;
    }
}
```

## Endpoints

### Productos
```
GET    /api/productos              # Listar (paginado)
GET    /api/productos/{id}         # Detalle
GET    /api/productos/buscar?q=    # Busqueda
POST   /api/productos              # Crear
PUT    /api/productos/{id}         # Actualizar
DELETE /api/productos/{id}         # Eliminar (soft)
GET    /api/productos/alertas      # Stock bajo
```

### Clientes
```
GET    /api/clientes               # Listar
GET    /api/clientes/{id}          # Detalle
GET    /api/clientes/buscar?q=     # Busqueda
POST   /api/clientes               # Crear
PUT    /api/clientes/{id}          # Actualizar
```

### Pedidos
```
GET    /api/pedidos                # Listar
GET    /api/pedidos/{id}           # Detalle
POST   /api/pedidos                # Crear
PUT    /api/pedidos/{id}/estado    # Cambiar estado
GET    /api/clientes/{id}/pedidos  # Historial cliente
```

### Movimientos
```
GET    /api/movimientos            # Historial
POST   /api/movimientos/entrada    # Registrar entrada
POST   /api/movimientos/salida     # Registrar salida
```

## Middleware Pipeline

```
Request
  → CORS
  → Rate Limiting
  → Authentication (JWT)
  → TenantMiddleware (extrae tenant_id del JWT)
  → Authorization
  → Controller
  → Response
```

## Tenant Context

```csharp
public interface ITenantContext
{
    int TenantId { get; }
    string TenantCode { get; }
}

// Se inyecta como Scoped, se setea en TenantMiddleware
public class TenantContext : ITenantContext
{
    public int TenantId { get; set; }
    public string TenantCode { get; set; }
}
```
