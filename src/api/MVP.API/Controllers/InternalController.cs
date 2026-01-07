using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Dashboard;
using MVP.Core.DTOs.Productos;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Core.Services.Interfaces;
using MVP.Core.Services.SuperAdmin;
using MVP.Data;

namespace MVP.API.Controllers;

/// <summary>
/// Endpoints internos para comunicacion entre servicios (MCP, WhatsApp, etc.)
/// Protegidos por API Key interna
/// </summary>
[ApiController]
[Route("api/internal")]
public class InternalController : ControllerBase
{
    private readonly ISuperAdminConfigService _configService;
    private readonly ISuperAdminTenantService _tenantService;
    private readonly IProductoService _productoService;
    private readonly IClienteService _clienteService;
    private readonly IDashboardService _dashboardService;
    private readonly MVPContext _context;
    private readonly IConfiguration _configuration;

    public InternalController(
        ISuperAdminConfigService configService,
        ISuperAdminTenantService tenantService,
        IProductoService productoService,
        IClienteService clienteService,
        IDashboardService dashboardService,
        MVPContext context,
        IConfiguration configuration)
    {
        _configService = configService;
        _tenantService = tenantService;
        _productoService = productoService;
        _clienteService = clienteService;
        _dashboardService = dashboardService;
        _context = context;
        _configuration = configuration;
    }

    /// <summary>
    /// Obtener configuracion LLM con keys reales (solo para servicios internos)
    /// </summary>
    [HttpGet("llm-config")]
    public async Task<ActionResult<LlmConfigInternalDto>> ObtenerLlmConfigInterna()
    {
        // Validar API key interna
        if (!ValidarApiKeyInterna())
        {
            return Unauthorized(new { error = "API key interna invalida o no proporcionada" });
        }

        var config = await _configService.ObtenerLlmConfigInternaAsync();
        return Ok(config);
    }

    /// <summary>
    /// Obtener informacion basica de un tenant (solo para servicios internos)
    /// </summary>
    [HttpGet("tenant/{tenantId}")]
    public async Task<ActionResult<TenantInfoInternalDto>> ObtenerTenantInfo(int tenantId)
    {
        // Validar API key interna
        if (!ValidarApiKeyInterna())
        {
            return Unauthorized(new { error = "API key interna invalida o no proporcionada" });
        }

        var tenant = await _tenantService.ObtenerPorIdAsync(tenantId);
        if (tenant == null)
        {
            return NotFound(new { error = "Tenant no encontrado" });
        }

        return Ok(new TenantInfoInternalDto
        {
            Id = tenant.Id,
            Nombre = tenant.Nombre,
            Plan = tenant.SuscripcionActual?.PlanNombre?.ToLower() ?? "gratuito",
            Activo = tenant.Estado?.ToLower() == "activo"
        });
    }

    // ==================== DIAGNOSTICO ====================

    /// <summary>
    /// Endpoint de diagnostico para verificar filtro multi-tenant
    /// </summary>
    [HttpGet("diagnostico/tenant/{tenantId}/productos")]
    public async Task<ActionResult> DiagnosticoProductos(int tenantId)
    {
        if (!ValidarApiKeyInterna())
        {
            return Unauthorized(new { error = "API key interna invalida" });
        }

        // 1. Verificar sin filtro (ignorando query filter)
        var todosSinFiltro = await _context.Productos
            .IgnoreQueryFilters()
            .Select(p => new { p.Id, p.TenantId, p.Nombre })
            .ToListAsync();

        // 2. Establecer tenant
        _context.SetTenant(tenantId);
        var currentTenant = _context.CurrentTenantId;

        // 3. Verificar con filtro
        var conFiltro = await _context.Productos
            .Select(p => new { p.Id, p.TenantId, p.Nombre })
            .ToListAsync();

        // 4. Query manual para comparar
        var queryManual = await _context.Productos
            .IgnoreQueryFilters()
            .Where(p => p.TenantId == tenantId)
            .Select(p => new { p.Id, p.TenantId, p.Nombre })
            .ToListAsync();

        return Ok(new
        {
            tenantIdSolicitado = tenantId,
            currentTenantIdDespuesDeSet = currentTenant,
            productosSinFiltro = todosSinFiltro,
            productosConFiltroQueryFilter = conFiltro,
            productosConFiltroManual = queryManual
        });
    }

    // ==================== PRODUCTOS ====================

    /// <summary>
    /// Buscar productos (uso interno MCP)
    /// </summary>
    [HttpGet("tenant/{tenantId}/productos")]
    public async Task<ActionResult<RespuestaDto<PaginacionResultado<ProductoDto>>>> BuscarProductos(
        int tenantId,
        [FromQuery] ProductoBusquedaDto filtros,
        [FromQuery] PaginacionParametros paginacion)
    {
        if (!ValidarApiKeyInterna())
        {
            return Unauthorized(new { error = "API key interna invalida o no proporcionada" });
        }

        // Consulta directa con filtro manual de tenant (evita problema de contextos diferentes)
        var query = _context.Productos
            .IgnoreQueryFilters()
            .Where(p => p.TenantId == tenantId)
            .Include(p => p.Categoria)
            .AsQueryable();

        // Aplicar filtros de búsqueda
        if (!string.IsNullOrEmpty(filtros.Busqueda))
        {
            var busqueda = filtros.Busqueda.ToLower();
            query = query.Where(p =>
                p.Codigo.ToLower().Contains(busqueda) ||
                p.Nombre.ToLower().Contains(busqueda) ||
                (p.Descripcion != null && p.Descripcion.ToLower().Contains(busqueda)));
        }

        if (filtros.CategoriaId.HasValue)
        {
            query = query.Where(p => p.CategoriaId == filtros.CategoriaId.Value);
        }

        if (!string.IsNullOrEmpty(filtros.Estado))
        {
            query = query.Where(p => p.Estado == filtros.Estado);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderBy(p => p.Nombre)
            .Skip((paginacion.PageNumber - 1) * paginacion.PageSize)
            .Take(paginacion.PageSize)
            .Select(p => new ProductoDto
            {
                Id = p.Id,
                Codigo = p.Codigo,
                Nombre = p.Nombre,
                Descripcion = p.Descripcion,
                Marca = p.Marca,
                UnidadMedida = p.UnidadMedida ?? "unidad",
                PrecioCosto = p.PrecioCosto ?? 0,
                PrecioVenta = p.PrecioVenta ?? 0,
                PorcentajeIVA = p.PorcentajeIva ?? 0,
                StockActual = p.StockActual ?? 0,
                StockMinimo = p.StockMinimo ?? 0,
                Estado = p.Estado ?? "activo",
                ImagenUrl = p.Imagen,
                CategoriaId = p.CategoriaId,
                CategoriaNombre = p.Categoria != null ? p.Categoria.Nombre : null,
                FechaCreacion = p.CreadoEn ?? DateTime.MinValue
            })
            .ToListAsync();

        var resultado = new PaginacionResultado<ProductoDto>
        {
            Items = items,
            TotalCount = totalCount,
            PageNumber = paginacion.PageNumber,
            PageSize = paginacion.PageSize
        };

        return Ok(RespuestaDto<PaginacionResultado<ProductoDto>>.Ok(resultado));
    }

    /// <summary>
    /// Obtener producto por ID (uso interno MCP)
    /// </summary>
    [HttpGet("tenant/{tenantId}/productos/{id}")]
    public async Task<ActionResult<RespuestaDto<ProductoDto>>> ObtenerProducto(int tenantId, int id)
    {
        if (!ValidarApiKeyInterna())
        {
            return Unauthorized(new { error = "API key interna invalida o no proporcionada" });
        }

        var producto = await _context.Productos
            .IgnoreQueryFilters()
            .Where(p => p.TenantId == tenantId && p.Id == id)
            .Include(p => p.Categoria)
            .Select(p => new ProductoDto
            {
                Id = p.Id,
                Codigo = p.Codigo,
                Nombre = p.Nombre,
                Descripcion = p.Descripcion,
                Marca = p.Marca,
                UnidadMedida = p.UnidadMedida ?? "unidad",
                PrecioCosto = p.PrecioCosto ?? 0,
                PrecioVenta = p.PrecioVenta ?? 0,
                PorcentajeIVA = p.PorcentajeIva ?? 0,
                StockActual = p.StockActual ?? 0,
                StockMinimo = p.StockMinimo ?? 0,
                Estado = p.Estado ?? "activo",
                ImagenUrl = p.Imagen,
                CategoriaId = p.CategoriaId,
                CategoriaNombre = p.Categoria != null ? p.Categoria.Nombre : null,
                FechaCreacion = p.CreadoEn ?? DateTime.MinValue
            })
            .FirstOrDefaultAsync();

        if (producto == null)
            return NotFound(RespuestaDto<ProductoDto>.Error($"Producto con ID {id} no encontrado"));

        return Ok(RespuestaDto<ProductoDto>.Ok(producto));
    }

    /// <summary>
    /// Buscar productos por termino (uso interno MCP)
    /// </summary>
    [HttpGet("tenant/{tenantId}/productos/buscar")]
    public async Task<ActionResult<RespuestaDto<List<ProductoDto>>>> BuscarProductosPorTermino(
        int tenantId,
        [FromQuery] string termino,
        [FromQuery] int limite = 10)
    {
        if (!ValidarApiKeyInterna())
        {
            return Unauthorized(new { error = "API key interna invalida o no proporcionada" });
        }

        var busqueda = (termino ?? "").ToLower();
        var productos = await _context.Productos
            .IgnoreQueryFilters()
            .Where(p => p.TenantId == tenantId)
            .Where(p => string.IsNullOrEmpty(busqueda) ||
                p.Codigo.ToLower().Contains(busqueda) ||
                p.Nombre.ToLower().Contains(busqueda) ||
                (p.Descripcion != null && p.Descripcion.ToLower().Contains(busqueda)))
            .Include(p => p.Categoria)
            .OrderBy(p => p.Nombre)
            .Take(limite)
            .Select(p => new ProductoDto
            {
                Id = p.Id,
                Codigo = p.Codigo,
                Nombre = p.Nombre,
                Descripcion = p.Descripcion,
                Marca = p.Marca,
                UnidadMedida = p.UnidadMedida ?? "unidad",
                PrecioCosto = p.PrecioCosto ?? 0,
                PrecioVenta = p.PrecioVenta ?? 0,
                PorcentajeIVA = p.PorcentajeIva ?? 0,
                StockActual = p.StockActual ?? 0,
                StockMinimo = p.StockMinimo ?? 0,
                Estado = p.Estado ?? "activo",
                ImagenUrl = p.Imagen,
                CategoriaId = p.CategoriaId,
                CategoriaNombre = p.Categoria != null ? p.Categoria.Nombre : null,
                FechaCreacion = p.CreadoEn ?? DateTime.MinValue
            })
            .ToListAsync();

        return Ok(RespuestaDto<List<ProductoDto>>.Ok(productos));
    }

    // ==================== CLIENTES ====================

    /// <summary>
    /// Registrar cliente (uso interno MCP)
    /// </summary>
    [HttpPost("tenant/{tenantId}/clientes")]
    public async Task<ActionResult<RespuestaDto<MVP.Core.DTOs.Clientes.ClienteDto>>> RegistrarCliente(
        int tenantId,
        [FromBody] MVP.Core.DTOs.Clientes.ClienteCrearDto dto)
    {
        if (!ValidarApiKeyInterna())
        {
            return Unauthorized(new { error = "API key interna invalida o no proporcionada" });
        }

        _context.SetTenant(tenantId);

        var cliente = await _clienteService.CrearAsync(dto);
        return Ok(RespuestaDto<MVP.Core.DTOs.Clientes.ClienteDto>.Ok(cliente, "Cliente registrado exitosamente"));
    }

    // ==================== DASHBOARD ====================

    /// <summary>
    /// Obtener productos mas vendidos (uso interno MCP)
    /// </summary>
    [HttpGet("tenant/{tenantId}/dashboard/productos-mas-vendidos")]
    public async Task<ActionResult<RespuestaDto<List<ProductoMasVendidoDto>>>> ObtenerProductosMasVendidos(
        int tenantId,
        [FromQuery] int dias = 30,
        [FromQuery] int limite = 10)
    {
        if (!ValidarApiKeyInterna())
        {
            return Unauthorized(new { error = "API key interna invalida o no proporcionada" });
        }

        _context.SetTenant(tenantId);
        var productos = await _dashboardService.ObtenerProductosMasVendidosAsync(dias, limite);
        return Ok(RespuestaDto<List<ProductoMasVendidoDto>>.Ok(productos));
    }

    /// <summary>
    /// Obtener alertas de stock bajo (uso interno MCP)
    /// </summary>
    [HttpGet("tenant/{tenantId}/dashboard/alertas-stock")]
    public async Task<ActionResult<RespuestaDto<List<AlertaStockDto>>>> ObtenerAlertasStock(int tenantId)
    {
        if (!ValidarApiKeyInterna())
        {
            return Unauthorized(new { error = "API key interna invalida o no proporcionada" });
        }

        _context.SetTenant(tenantId);
        var alertas = await _dashboardService.ObtenerAlertasStockAsync();
        return Ok(RespuestaDto<List<AlertaStockDto>>.Ok(alertas));
    }

    /// <summary>
    /// Obtener resumen del dashboard (uso interno MCP)
    /// </summary>
    [HttpGet("tenant/{tenantId}/dashboard/resumen")]
    public async Task<ActionResult<RespuestaDto<DashboardResumenDto>>> ObtenerResumenDashboard(int tenantId)
    {
        if (!ValidarApiKeyInterna())
        {
            return Unauthorized(new { error = "API key interna invalida o no proporcionada" });
        }

        _context.SetTenant(tenantId);
        var resumen = await _dashboardService.ObtenerResumenAsync();
        return Ok(RespuestaDto<DashboardResumenDto>.Ok(resumen));
    }

    /// <summary>
    /// Obtener pedidos recientes (uso interno MCP)
    /// </summary>
    [HttpGet("tenant/{tenantId}/dashboard/pedidos-recientes")]
    public async Task<ActionResult<RespuestaDto<List<PedidoRecienteDto>>>> ObtenerPedidosRecientes(
        int tenantId,
        [FromQuery] int limite = 10)
    {
        if (!ValidarApiKeyInterna())
        {
            return Unauthorized(new { error = "API key interna invalida o no proporcionada" });
        }

        _context.SetTenant(tenantId);
        var pedidos = await _dashboardService.ObtenerPedidosRecientesAsync(limite);
        return Ok(RespuestaDto<List<PedidoRecienteDto>>.Ok(pedidos));
    }

    private bool ValidarApiKeyInterna()
    {
        var apiKeyHeader = Request.Headers["X-Internal-Api-Key"].FirstOrDefault();
        var apiKeyEsperada = _configuration["Internal:ApiKey"] ?? _configuration["Jwt:Key"] ?? "MvpSecretKey2024!@#$%^&*()_+SuperSecure123456789";

        return !string.IsNullOrEmpty(apiKeyHeader) && apiKeyHeader == apiKeyEsperada;
    }
}

/// <summary>
/// DTO para informacion de tenant (uso interno)
/// </summary>
public class TenantInfoInternalDto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Plan { get; set; } = string.Empty;
    public bool Activo { get; set; }
}
