using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Core.Services.SuperAdmin;

namespace MVP.API.Controllers.SuperAdmin;

[ApiController]
[Route("api/super-admin/dashboard")]
[Authorize(Policy = "SuperAdminOnly")]
public class SuperAdminDashboardController : ControllerBase
{
    private readonly ISuperAdminDashboardService _dashboardService;

    public SuperAdminDashboardController(ISuperAdminDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<DashboardDto>>> ObtenerDashboard()
    {
        var dashboard = await _dashboardService.ObtenerDashboardAsync();
        return Ok(RespuestaDto<DashboardDto>.Ok(dashboard));
    }

    [HttpGet("tendencias")]
    public async Task<ActionResult<RespuestaDto<TendenciasDto>>> ObtenerTendencias([FromQuery] int dias = 30)
    {
        var tendencias = await _dashboardService.ObtenerTendenciasAsync(dias);
        return Ok(RespuestaDto<TendenciasDto>.Ok(tendencias));
    }

    [HttpGet("actividad")]
    public async Task<ActionResult<RespuestaDto<List<ActividadRecienteDto>>>> ObtenerActividad([FromQuery] int limite = 20)
    {
        var actividad = await _dashboardService.ObtenerActividadRecienteAsync(limite);
        return Ok(RespuestaDto<List<ActividadRecienteDto>>.Ok(actividad));
    }
}
