using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Inventario;
using MVP.Core.Services.Interfaces;

namespace MVP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class InventarioController : ControllerBase
{
    private readonly IInventarioService _inventarioService;

    public InventarioController(IInventarioService inventarioService)
    {
        _inventarioService = inventarioService;
    }

    /// <summary>
    /// Obtiene lista de productos con stock, filtros server-side y contadores globales
    /// </summary>
    [HttpGet("stock")]
    public async Task<ActionResult<RespuestaDto<StockResultadoDto>>> ObtenerStock(
        [FromQuery] StockBusquedaDto filtros,
        [FromQuery] PaginacionParametros paginacion)
    {
        var resultado = await _inventarioService.ObtenerStockAsync(filtros, paginacion);
        return Ok(RespuestaDto<StockResultadoDto>.Ok(resultado));
    }

    /// <summary>
    /// Obtiene solo contadores de stock (para actualizacion rapida)
    /// </summary>
    [HttpGet("stock/contadores")]
    public async Task<ActionResult<RespuestaDto<StockContadoresDto>>> ObtenerContadores()
    {
        var contadores = await _inventarioService.ObtenerContadoresAsync();
        return Ok(RespuestaDto<StockContadoresDto>.Ok(contadores));
    }
}
