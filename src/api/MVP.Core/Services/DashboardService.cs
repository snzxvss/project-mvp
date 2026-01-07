using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Dashboard;
using MVP.Core.Services.Interfaces;
using MVP.Data;

namespace MVP.Core.Services;

public class DashboardService : IDashboardService
{
    private readonly MVPContext _context;

    public DashboardService(MVPContext context)
    {
        _context = context;
    }

    public async Task<DashboardResumenDto> ObtenerResumenAsync()
    {
        var hoy = DateTime.UtcNow.Date;
        var inicioMes = new DateTime(hoy.Year, hoy.Month, 1);

        var ventasHoy = await _context.Pedidos
            .Where(p => p.CreadoEn >= hoy && p.Estado != "cancelado")
            .SumAsync(p => p.Total) ?? 0;

        var ventasMes = await _context.Pedidos
            .Where(p => p.CreadoEn >= inicioMes && p.Estado != "cancelado")
            .SumAsync(p => p.Total) ?? 0;

        var pedidosPendientes = await _context.Pedidos
            .CountAsync(p => p.Estado == "pendiente" || p.Estado == "confirmado");

        var productosBajoStock = await _context.Productos
            .CountAsync(p => p.Estado == "activo" && p.StockActual <= p.StockMinimo);

        var clientesActivos = await _context.Clientes
            .CountAsync(c => c.Estado == "activo");

        var productosActivos = await _context.Productos
            .CountAsync(p => p.Estado == "activo");

        return new DashboardResumenDto
        {
            VentasHoy = ventasHoy,
            VentasMes = ventasMes,
            PedidosPendientes = pedidosPendientes,
            ProductosBajoStock = productosBajoStock,
            ClientesActivos = clientesActivos,
            ProductosActivos = productosActivos
        };
    }

    public async Task<List<AlertaStockDto>> ObtenerAlertasStockAsync()
    {
        return await _context.Productos
            .Where(p => p.Estado == "activo" && p.StockActual <= p.StockMinimo)
            .OrderBy(p => p.StockActual)
            .Select(p => new AlertaStockDto
            {
                ProductoId = p.Id,
                ProductoCodigo = p.Codigo,
                ProductoNombre = p.Nombre,
                StockActual = p.StockActual ?? 0,
                StockMinimo = p.StockMinimo ?? 0,
                Severidad = p.StockActual == 0 ? "critico" : "bajo"
            })
            .ToListAsync();
    }

    public async Task<List<ProductoMasVendidoDto>> ObtenerProductosMasVendidosAsync(int dias = 30, int limite = 10)
    {
        var fechaDesde = DateTime.UtcNow.AddDays(-dias);

        return await _context.PedidoItems
            .Include(d => d.Pedido)
            .Include(d => d.Producto)
            .Where(d => d.Pedido.CreadoEn >= fechaDesde && d.Pedido.Estado != "cancelado")
            .GroupBy(d => new { d.ProductoId, d.Producto.Codigo, d.Producto.Nombre })
            .Select(g => new ProductoMasVendidoDto
            {
                ProductoId = g.Key.ProductoId,
                ProductoCodigo = g.Key.Codigo,
                ProductoNombre = g.Key.Nombre,
                CantidadVendida = g.Sum(d => d.Cantidad),
                TotalVentas = g.Sum(d => d.Total)
            })
            .OrderByDescending(p => p.CantidadVendida)
            .Take(limite)
            .ToListAsync();
    }

    public async Task<List<VentasPeriodoDto>> ObtenerVentasPorPeriodoAsync(DateTime desde, DateTime hasta)
    {
        return await _context.Pedidos
            .Where(p => p.CreadoEn >= desde && p.CreadoEn <= hasta && p.Estado != "cancelado")
            .GroupBy(p => p.CreadoEn!.Value.Date)
            .Select(g => new VentasPeriodoDto
            {
                Fecha = g.Key,
                Total = g.Sum(p => p.Total) ?? 0,
                CantidadPedidos = g.Count()
            })
            .OrderBy(v => v.Fecha)
            .ToListAsync();
    }

    public async Task<List<PedidoRecienteDto>> ObtenerPedidosRecientesAsync(int limite = 10)
    {
        return await _context.Pedidos
            .Include(p => p.Cliente)
            .OrderByDescending(p => p.CreadoEn)
            .Take(limite)
            .Select(p => new PedidoRecienteDto
            {
                Id = (int)p.Id,
                NumeroPedido = p.Numero,
                ClienteNombre = p.Cliente.Nombre,
                Total = p.Total ?? 0,
                Estado = p.Estado ?? "pendiente",
                Fecha = p.CreadoEn ?? DateTime.MinValue
            })
            .ToListAsync();
    }
}
