using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Inventario;
using MVP.Core.Services.Interfaces;
using MVP.Data;

namespace MVP.Core.Services;

public class InventarioService : IInventarioService
{
    private readonly MVPContext _context;

    public InventarioService(MVPContext context)
    {
        _context = context;
    }

    public async Task<StockResultadoDto> ObtenerStockAsync(StockBusquedaDto filtros, PaginacionParametros paginacion)
    {
        // Query base - productos activos
        var query = _context.Productos
            .Include(p => p.Categoria)
            .Where(p => p.Estado == "activo")
            .AsQueryable();

        // Filtro por busqueda (nombre, codigo)
        if (!string.IsNullOrEmpty(filtros.Busqueda))
        {
            var busqueda = filtros.Busqueda.ToLower();
            query = query.Where(p =>
                p.Codigo.ToLower().Contains(busqueda) ||
                p.Nombre.ToLower().Contains(busqueda));
        }

        // Filtro por categoria
        if (filtros.CategoriaId.HasValue)
        {
            query = query.Where(p => p.CategoriaId == filtros.CategoriaId.Value);
        }

        // Filtro por estado de stock (server-side!)
        if (!string.IsNullOrEmpty(filtros.EstadoStock))
        {
            query = filtros.EstadoStock.ToLower() switch
            {
                "agotado" => query.Where(p => p.StockActual == 0),
                "bajo" => query.Where(p => p.StockActual > 0 && p.StockActual <= p.StockMinimo),
                "ok" => query.Where(p => p.StockActual > p.StockMinimo),
                _ => query
            };
        }

        // Contar total para paginacion (sobre query filtrada)
        var totalCount = await query.CountAsync();

        // Obtener items paginados
        var items = await query
            .OrderBy(p => p.Nombre)
            .Skip((paginacion.PageNumber - 1) * paginacion.PageSize)
            .Take(paginacion.PageSize)
            .Select(p => new StockProductoDto
            {
                Id = p.Id,
                Codigo = p.Codigo,
                Nombre = p.Nombre,
                Descripcion = p.Descripcion,
                Marca = p.Marca,
                UnidadMedida = p.UnidadMedida ?? "unidad",
                PrecioCosto = p.PrecioCosto ?? 0,
                PrecioVenta = p.PrecioVenta ?? 0,
                ImagenUrl = p.Imagen,
                CategoriaId = p.CategoriaId,
                CategoriaNombre = p.Categoria != null ? p.Categoria.Nombre : null,
                StockActual = p.StockActual ?? 0,
                StockMinimo = p.StockMinimo ?? 0,
                EstadoStock = p.StockActual == 0 ? "agotado"
                    : p.StockActual <= p.StockMinimo ? "bajo"
                    : "ok"
            })
            .ToListAsync();

        // Calcular contadores GLOBALES (sobre todos los productos activos, no solo la pagina)
        var contadores = await ObtenerContadoresAsync();

        return new StockResultadoDto
        {
            Items = items,
            TotalCount = totalCount,
            PageNumber = paginacion.PageNumber,
            PageSize = paginacion.PageSize,
            Contadores = contadores
        };
    }

    public async Task<StockContadoresDto> ObtenerContadoresAsync()
    {
        // Usar una sola query con agregaciones condicionales
        var resultado = await _context.Productos
            .Where(p => p.Estado == "activo")
            .GroupBy(p => 1)  // Agrupar todo en un solo grupo
            .Select(g => new StockContadoresDto
            {
                TotalProductos = g.Count(),
                ProductosAgotados = g.Count(p => p.StockActual == 0),
                ProductosBajo = g.Count(p => p.StockActual > 0 && p.StockActual <= p.StockMinimo),
                ProductosOk = g.Count(p => p.StockActual > p.StockMinimo)
            })
            .FirstOrDefaultAsync();

        return resultado ?? new StockContadoresDto();
    }
}
