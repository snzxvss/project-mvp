using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Core.Services.SuperAdmin;

namespace MVP.API.Controllers.SuperAdmin;

[ApiController]
[Route("api/super-admin/pagos")]
[Authorize(Policy = "SuperAdminOnly")]
public class SuperAdminPagosController : ControllerBase
{
    private readonly ISuperAdminPagoService _pagoService;

    public SuperAdminPagosController(ISuperAdminPagoService pagoService)
    {
        _pagoService = pagoService;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<PaginacionResultado<PagoListDto>>>> ObtenerTodos([FromQuery] PagoBusquedaDto filtros)
    {
        var resultado = await _pagoService.ObtenerTodosAsync(filtros);
        return Ok(RespuestaDto<PaginacionResultado<PagoListDto>>.Ok(resultado));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<PagoListDto>>> ObtenerPorId(int id)
    {
        var pago = await _pagoService.ObtenerPorIdAsync(id);
        if (pago == null)
            return NotFound(RespuestaDto<PagoListDto>.Error("Pago no encontrado"));

        return Ok(RespuestaDto<PagoListDto>.Ok(pago));
    }

    [HttpGet("resumen")]
    public async Task<ActionResult<RespuestaDto<PagoResumenDto>>> ObtenerResumen(
        [FromQuery] DateTime? fechaDesde = null,
        [FromQuery] DateTime? fechaHasta = null)
    {
        var resumen = await _pagoService.ObtenerResumenAsync(fechaDesde, fechaHasta);
        return Ok(RespuestaDto<PagoResumenDto>.Ok(resumen));
    }

    [HttpGet("exportar")]
    public async Task<IActionResult> Exportar([FromQuery] PagoBusquedaDto filtros)
    {
        var csv = await _pagoService.ExportarAsync(filtros);
        return File(csv, "text/csv", $"pagos_{DateTime.UtcNow:yyyyMMdd}.csv");
    }
}
