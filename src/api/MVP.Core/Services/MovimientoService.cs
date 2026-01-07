using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Movimientos;
using MVP.Core.Services.Interfaces;
using MVP.Data;
using MVP.Data.Entities;

namespace MVP.Core.Services;

public class MovimientoService : IMovimientoService
{
    private readonly MVPContext _context;

    public MovimientoService(MVPContext context)
    {
        _context = context;
    }

    public async Task<PaginacionResultado<MovimientoDto>> ObtenerTodosAsync(MovimientoBusquedaDto filtros, PaginacionParametros paginacion)
    {
        var query = _context.Movimientos
            .Include(m => m.Producto)
            .Include(m => m.CreadoPorNavigation)
            .Include(m => m.Bodega)
            .AsQueryable();

        if (filtros.ProductoId.HasValue)
        {
            query = query.Where(m => m.ProductoId == filtros.ProductoId.Value);
        }

        if (!string.IsNullOrEmpty(filtros.TipoMovimiento))
        {
            query = query.Where(m => m.Tipo == filtros.TipoMovimiento);
        }

        if (filtros.FechaDesde.HasValue)
        {
            query = query.Where(m => m.CreadoEn >= filtros.FechaDesde.Value);
        }

        if (filtros.FechaHasta.HasValue)
        {
            query = query.Where(m => m.CreadoEn <= filtros.FechaHasta.Value);
        }

        if (filtros.BodegaId.HasValue)
        {
            query = query.Where(m => m.BodegaId == filtros.BodegaId.Value);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(m => m.CreadoEn)
            .Skip((paginacion.PageNumber - 1) * paginacion.PageSize)
            .Take(paginacion.PageSize)
            .Select(m => MapToDto(m))
            .ToListAsync();

        return new PaginacionResultado<MovimientoDto>
        {
            Items = items,
            TotalCount = totalCount,
            PageNumber = paginacion.PageNumber,
            PageSize = paginacion.PageSize
        };
    }

    public async Task<MovimientoDto?> ObtenerPorIdAsync(int id)
    {
        var movimiento = await _context.Movimientos
            .Include(m => m.Producto)
            .Include(m => m.CreadoPorNavigation)
            .Include(m => m.Bodega)
            .FirstOrDefaultAsync(m => m.Id == id);

        return movimiento == null ? null : MapToDto(movimiento);
    }

    public async Task<MovimientoDto> RegistrarEntradaAsync(MovimientoEntradaDto dto, int usuarioId)
    {
        if (_context.CurrentTenantId == null)
            throw new InvalidOperationException("Tenant no configurado");

        var producto = await _context.Productos.FindAsync(dto.ProductoId);
        if (producto == null)
            throw new KeyNotFoundException($"Producto con ID {dto.ProductoId} no encontrado");

        var stockAnterior = producto.StockActual ?? 0;
        producto.StockActual = stockAnterior + dto.Cantidad;

        // Actualizar costo si se proporciona
        if (dto.CostoUnitario.HasValue && dto.CostoUnitario.Value > 0)
        {
            producto.PrecioCosto = dto.CostoUnitario.Value;
        }

        var movimiento = new Movimiento
        {
            TenantId = _context.CurrentTenantId.Value,
            ProductoId = dto.ProductoId,
            BodegaId = dto.BodegaId,
            CreadoPor = usuarioId,
            Tipo = "entrada",
            Subtipo = "compra",
            Cantidad = dto.Cantidad,
            StockAnterior = stockAnterior,
            StockNuevo = producto.StockActual ?? 0,
            CostoUnitario = dto.CostoUnitario,
            NumeroDocumento = dto.Referencia,
            Notas = dto.Notas,
            CreadoEn = DateTime.UtcNow
        };

        _context.Movimientos.Add(movimiento);
        await _context.SaveChangesAsync();

        await _context.Entry(movimiento).Reference(m => m.Producto).LoadAsync();
        await _context.Entry(movimiento).Reference(m => m.CreadoPorNavigation).LoadAsync();
        if (dto.BodegaId.HasValue)
            await _context.Entry(movimiento).Reference(m => m.Bodega).LoadAsync();

        return MapToDto(movimiento);
    }

    public async Task<MovimientoDto> RegistrarSalidaAsync(MovimientoSalidaDto dto, int usuarioId)
    {
        if (_context.CurrentTenantId == null)
            throw new InvalidOperationException("Tenant no configurado");

        var producto = await _context.Productos.FindAsync(dto.ProductoId);
        if (producto == null)
            throw new KeyNotFoundException($"Producto con ID {dto.ProductoId} no encontrado");

        var stockAnterior = producto.StockActual ?? 0;
        if (stockAnterior < dto.Cantidad)
            throw new InvalidOperationException($"Stock insuficiente. Stock actual: {stockAnterior}, Cantidad solicitada: {dto.Cantidad}");

        producto.StockActual = stockAnterior - dto.Cantidad;

        var movimiento = new Movimiento
        {
            TenantId = _context.CurrentTenantId.Value,
            ProductoId = dto.ProductoId,
            BodegaId = dto.BodegaId,
            CreadoPor = usuarioId,
            Tipo = "salida",
            Subtipo = "manual",
            Cantidad = dto.Cantidad,
            StockAnterior = stockAnterior,
            StockNuevo = producto.StockActual ?? 0,
            NumeroDocumento = dto.Referencia,
            Notas = dto.Notas,
            CreadoEn = DateTime.UtcNow
        };

        _context.Movimientos.Add(movimiento);
        await _context.SaveChangesAsync();

        await _context.Entry(movimiento).Reference(m => m.Producto).LoadAsync();
        await _context.Entry(movimiento).Reference(m => m.CreadoPorNavigation).LoadAsync();
        if (dto.BodegaId.HasValue)
            await _context.Entry(movimiento).Reference(m => m.Bodega).LoadAsync();

        return MapToDto(movimiento);
    }

    public async Task<MovimientoDto> RegistrarAjusteAsync(MovimientoAjusteDto dto, int usuarioId)
    {
        if (_context.CurrentTenantId == null)
            throw new InvalidOperationException("Tenant no configurado");

        var producto = await _context.Productos.FindAsync(dto.ProductoId);
        if (producto == null)
            throw new KeyNotFoundException($"Producto con ID {dto.ProductoId} no encontrado");

        var stockAnterior = producto.StockActual ?? 0;
        var diferencia = dto.NuevoStock - stockAnterior;
        producto.StockActual = dto.NuevoStock;

        var movimiento = new Movimiento
        {
            TenantId = _context.CurrentTenantId.Value,
            ProductoId = dto.ProductoId,
            BodegaId = dto.BodegaId,
            CreadoPor = usuarioId,
            Tipo = "ajuste",
            Subtipo = dto.Motivo,
            Cantidad = Math.Abs(diferencia),
            StockAnterior = stockAnterior,
            StockNuevo = dto.NuevoStock,
            NumeroDocumento = null,
            Notas = dto.Notas,
            CreadoEn = DateTime.UtcNow
        };

        _context.Movimientos.Add(movimiento);
        await _context.SaveChangesAsync();

        await _context.Entry(movimiento).Reference(m => m.Producto).LoadAsync();
        await _context.Entry(movimiento).Reference(m => m.CreadoPorNavigation).LoadAsync();
        if (dto.BodegaId.HasValue)
            await _context.Entry(movimiento).Reference(m => m.Bodega).LoadAsync();

        return MapToDto(movimiento);
    }

    public async Task<List<MovimientoDto>> ObtenerPorProductoAsync(int productoId, int limite = 20)
    {
        return await _context.Movimientos
            .Include(m => m.Producto)
            .Include(m => m.CreadoPorNavigation)
            .Include(m => m.Bodega)
            .Where(m => m.ProductoId == productoId)
            .OrderByDescending(m => m.CreadoEn)
            .Take(limite)
            .Select(m => MapToDto(m))
            .ToListAsync();
    }

    private static MovimientoDto MapToDto(Movimiento m)
    {
        return new MovimientoDto
        {
            Id = (int)m.Id,
            TipoMovimiento = m.Tipo,
            Cantidad = m.Cantidad,
            StockAnterior = m.StockAnterior,
            StockNuevo = m.StockNuevo,
            CostoUnitario = m.CostoUnitario,
            Referencia = m.NumeroDocumento,
            Notas = m.Notas,
            FechaMovimiento = m.CreadoEn ?? DateTime.MinValue,
            ProductoId = m.ProductoId,
            ProductoCodigo = m.Producto?.Codigo ?? "",
            ProductoNombre = m.Producto?.Nombre ?? "",
            UsuarioId = m.CreadoPor,
            UsuarioNombre = m.CreadoPorNavigation?.Nombre,
            BodegaId = m.BodegaId,
            BodegaNombre = m.Bodega?.Nombre
        };
    }
}
