using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Dashboard;
using MVP.Core.Services.Interfaces;

namespace MVP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public DashboardController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("resumen")]
    public async Task<ActionResult<RespuestaDto<DashboardResumenDto>>> ObtenerResumen()
    {
        var resumen = await _dashboardService.ObtenerResumenAsync();
        return Ok(RespuestaDto<DashboardResumenDto>.Ok(resumen));
    }

    [HttpGet("alertas-stock")]
    public async Task<ActionResult<RespuestaDto<List<AlertaStockDto>>>> ObtenerAlertasStock()
    {
        var alertas = await _dashboardService.ObtenerAlertasStockAsync();
        return Ok(RespuestaDto<List<AlertaStockDto>>.Ok(alertas));
    }

    [HttpGet("productos-mas-vendidos")]
    public async Task<ActionResult<RespuestaDto<List<ProductoMasVendidoDto>>>> ObtenerProductosMasVendidos(
        [FromQuery] int dias = 30,
        [FromQuery] int limite = 10)
    {
        var productos = await _dashboardService.ObtenerProductosMasVendidosAsync(dias, limite);
        return Ok(RespuestaDto<List<ProductoMasVendidoDto>>.Ok(productos));
    }

    [HttpGet("ventas-periodo")]
    public async Task<ActionResult<RespuestaDto<List<VentasPeriodoDto>>>> ObtenerVentasPorPeriodo(
        [FromQuery] DateTime desde,
        [FromQuery] DateTime hasta)
    {
        var ventas = await _dashboardService.ObtenerVentasPorPeriodoAsync(desde, hasta);
        return Ok(RespuestaDto<List<VentasPeriodoDto>>.Ok(ventas));
    }

    [HttpGet("pedidos-recientes")]
    public async Task<ActionResult<RespuestaDto<List<PedidoRecienteDto>>>> ObtenerPedidosRecientes(
        [FromQuery] int limite = 10)
    {
        var pedidos = await _dashboardService.ObtenerPedidosRecientesAsync(limite);
        return Ok(RespuestaDto<List<PedidoRecienteDto>>.Ok(pedidos));
    }
}
