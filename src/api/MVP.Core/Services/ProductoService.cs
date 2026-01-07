using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Productos;
using MVP.Core.Services.Interfaces;
using MVP.Data;
using MVP.Data.Entities;

namespace MVP.Core.Services;

public class ProductoService : IProductoService
{
    private readonly MVPContext _context;

    public ProductoService(MVPContext context)
    {
        _context = context;
    }

    public async Task<PaginacionResultado<ProductoDto>> ObtenerTodosAsync(ProductoBusquedaDto filtros, PaginacionParametros paginacion)
    {
        var query = _context.Productos
            .Include(p => p.Categoria)
            .AsQueryable();

        // Aplicar filtros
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

        if (filtros.SoloBajoStock == true)
        {
            query = query.Where(p => p.StockActual <= p.StockMinimo);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderBy(p => p.Nombre)
            .Skip((paginacion.PageNumber - 1) * paginacion.PageSize)
            .Take(paginacion.PageSize)
            .Select(p => MapToDto(p))
            .ToListAsync();

        return new PaginacionResultado<ProductoDto>
        {
            Items = items,
            TotalCount = totalCount,
            PageNumber = paginacion.PageNumber,
            PageSize = paginacion.PageSize
        };
    }

    public async Task<ProductoDto?> ObtenerPorIdAsync(int id)
    {
        var producto = await _context.Productos
            .Include(p => p.Categoria)
            .FirstOrDefaultAsync(p => p.Id == id);

        return producto == null ? null : MapToDto(producto);
    }

    public async Task<ProductoDto?> ObtenerPorCodigoAsync(string codigo)
    {
        var producto = await _context.Productos
            .Include(p => p.Categoria)
            .FirstOrDefaultAsync(p => p.Codigo == codigo);

        return producto == null ? null : MapToDto(producto);
    }

    public async Task<ProductoDto> CrearAsync(ProductoCrearDto dto)
    {
        if (_context.CurrentTenantId == null)
            throw new InvalidOperationException("Tenant no configurado");

        // Verificar codigo unico
        var existeCodigo = await _context.Productos
            .AnyAsync(p => p.Codigo == dto.Codigo);
        if (existeCodigo)
            throw new InvalidOperationException($"Ya existe un producto con el codigo {dto.Codigo}");

        var producto = new Producto
        {
            TenantId = _context.CurrentTenantId.Value,
            Codigo = dto.Codigo,
            Nombre = dto.Nombre,
            Descripcion = dto.Descripcion,
            Marca = dto.Marca,
            UnidadMedida = dto.UnidadMedida,
            PrecioCosto = dto.PrecioCosto,
            PrecioVenta = dto.PrecioVenta,
            PorcentajeIva = dto.PorcentajeIVA,
            StockActual = dto.StockActual,
            StockMinimo = dto.StockMinimo,
            CategoriaId = dto.CategoriaId,
            Imagen = dto.ImagenUrl,
            Estado = "activo",
            CreadoEn = DateTime.UtcNow
        };

        _context.Productos.Add(producto);
        await _context.SaveChangesAsync();

        // Recargar con categoria
        await _context.Entry(producto).Reference(p => p.Categoria).LoadAsync();
        return MapToDto(producto);
    }

    public async Task<ProductoDto> ActualizarAsync(int id, ProductoActualizarDto dto)
    {
        var producto = await _context.Productos.FindAsync(id);
        if (producto == null)
            throw new KeyNotFoundException($"Producto con ID {id} no encontrado");

        // Verificar codigo unico si cambio
        if (producto.Codigo != dto.Codigo)
        {
            var existeCodigo = await _context.Productos
                .AnyAsync(p => p.Codigo == dto.Codigo && p.Id != id);
            if (existeCodigo)
                throw new InvalidOperationException($"Ya existe un producto con el codigo {dto.Codigo}");
        }

        producto.Codigo = dto.Codigo;
        producto.Nombre = dto.Nombre;
        producto.Descripcion = dto.Descripcion;
        producto.Marca = dto.Marca;
        producto.UnidadMedida = dto.UnidadMedida;
        producto.PrecioCosto = dto.PrecioCosto;
        producto.PrecioVenta = dto.PrecioVenta;
        producto.PorcentajeIva = dto.PorcentajeIVA;
        producto.StockMinimo = dto.StockMinimo;
        producto.CategoriaId = dto.CategoriaId;
        producto.Imagen = dto.ImagenUrl;
        producto.Estado = dto.Estado;
        producto.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        await _context.Entry(producto).Reference(p => p.Categoria).LoadAsync();
        return MapToDto(producto);
    }

    public async Task<bool> EliminarAsync(int id)
    {
        var producto = await _context.Productos.FindAsync(id);
        if (producto == null)
            return false;

        // Verificar si tiene movimientos o pedidos
        var tieneMovimientos = await _context.Movimientos.AnyAsync(m => m.ProductoId == id);
        var tienePedidos = await _context.PedidoItems.AnyAsync(pd => pd.ProductoId == id);

        if (tieneMovimientos || tienePedidos)
        {
            // Soft delete
            producto.Estado = "inactivo";
            producto.ActualizadoEn = DateTime.UtcNow;
        }
        else
        {
            // Hard delete
            _context.Productos.Remove(producto);
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<List<ProductoDto>> BuscarAsync(string termino, int limite = 10)
    {
        var busqueda = termino.ToLower();
        return await _context.Productos
            .Include(p => p.Categoria)
            .Where(p => p.Estado == "activo" &&
                (p.Codigo.ToLower().Contains(busqueda) ||
                 p.Nombre.ToLower().Contains(busqueda)))
            .OrderBy(p => p.Nombre)
            .Take(limite)
            .Select(p => MapToDto(p))
            .ToListAsync();
    }

    public async Task<List<ProductoDto>> ObtenerBajoStockAsync()
    {
        return await _context.Productos
            .Include(p => p.Categoria)
            .Where(p => p.Estado == "activo" && p.StockActual <= p.StockMinimo)
            .OrderBy(p => p.StockActual)
            .Select(p => MapToDto(p))
            .ToListAsync();
    }

    private static ProductoDto MapToDto(Producto p)
    {
        return new ProductoDto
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
            CategoriaNombre = p.Categoria?.Nombre,
            FechaCreacion = p.CreadoEn ?? DateTime.MinValue
        };
    }
}
