using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Core.Services.SuperAdmin;

namespace MVP.API.Controllers.SuperAdmin;

[ApiController]
[Route("api/super-admin/whatsapp")]
[Authorize(Policy = "SuperAdminOnly")]
public class SuperAdminWhatsAppController : ControllerBase
{
    private readonly ISuperAdminSesionService _sesionService;

    public SuperAdminWhatsAppController(ISuperAdminSesionService sesionService)
    {
        _sesionService = sesionService;
    }

    [HttpGet("sesiones")]
    public async Task<ActionResult<RespuestaDto<PaginacionResultado<WhatsAppSesionDto>>>> ObtenerSesiones(
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? estado = null)
    {
        var resultado = await _sesionService.ObtenerTodosAsync(pageNumber, pageSize, estado);
        return Ok(RespuestaDto<PaginacionResultado<WhatsAppSesionDto>>.Ok(resultado));
    }

    [HttpGet("sesiones/{id}")]
    public async Task<ActionResult<RespuestaDto<WhatsAppSesionDto>>> ObtenerSesion(int id)
    {
        var sesion = await _sesionService.ObtenerPorIdAsync(id);
        if (sesion == null)
            return NotFound(RespuestaDto<WhatsAppSesionDto>.Error("Sesion no encontrada"));

        return Ok(RespuestaDto<WhatsAppSesionDto>.Ok(sesion));
    }

    [HttpGet("estadisticas")]
    public async Task<ActionResult<RespuestaDto<WhatsAppEstadisticasDto>>> ObtenerEstadisticas()
    {
        var estadisticas = await _sesionService.ObtenerEstadisticasAsync();
        return Ok(RespuestaDto<WhatsAppEstadisticasDto>.Ok(estadisticas));
    }

    [HttpPost("sesiones/{id}/desconectar")]
    public async Task<ActionResult<RespuestaDto<bool>>> Desconectar(int id)
    {
        try
        {
            await _sesionService.DesconectarAsync(id);
            return Ok(RespuestaDto<bool>.Ok(true, "Sesion desconectada"));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(RespuestaDto<bool>.Error(ex.Message));
        }
    }

    [HttpPost("sesiones/{id}/rotar-proxy")]
    public async Task<ActionResult<RespuestaDto<WhatsAppSesionDto>>> RotarProxy(int id, [FromBody] WhatsAppRotarProxyDto dto)
    {
        try
        {
            var sesion = await _sesionService.RotarProxyAsync(id, dto);
            return Ok(RespuestaDto<WhatsAppSesionDto>.Ok(sesion, "Proxy rotado exitosamente"));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(RespuestaDto<WhatsAppSesionDto>.Error(ex.Message));
        }
    }
}
