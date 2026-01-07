using MVP.Core.DTOs.Dashboard;

namespace MVP.Core.Services.Interfaces;

public interface IDashboardService
{
    Task<DashboardResumenDto> ObtenerResumenAsync();
    Task<List<AlertaStockDto>> ObtenerAlertasStockAsync();
    Task<List<ProductoMasVendidoDto>> ObtenerProductosMasVendidosAsync(int dias = 30, int limite = 10);
    Task<List<VentasPeriodoDto>> ObtenerVentasPorPeriodoAsync(DateTime desde, DateTime hasta);
    Task<List<PedidoRecienteDto>> ObtenerPedidosRecientesAsync(int limite = 10);
}
