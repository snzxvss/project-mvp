using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Core.Services.SuperAdmin;

namespace MVP.API.Controllers.SuperAdmin;

[ApiController]
[Route("api/super-admin/planes")]
[Authorize(Policy = "SuperAdminOnly")]
public class SuperAdminPlanesController : ControllerBase
{
    private readonly ISuperAdminPlanService _planService;

    public SuperAdminPlanesController(ISuperAdminPlanService planService)
    {
        _planService = planService;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<List<PlanListDto>>>> ObtenerTodos()
    {
        var planes = await _planService.ObtenerTodosAsync();
        return Ok(RespuestaDto<List<PlanListDto>>.Ok(planes));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<PlanListDto>>> ObtenerPorId(int id)
    {
        var plan = await _planService.ObtenerPorIdAsync(id);
        if (plan == null)
            return NotFound(RespuestaDto<PlanListDto>.Error("Plan no encontrado"));

        return Ok(RespuestaDto<PlanListDto>.Ok(plan));
    }

    [HttpPost]
    public async Task<ActionResult<RespuestaDto<PlanListDto>>> Crear([FromBody] PlanCrearDto dto)
    {
        var plan = await _planService.CrearAsync(dto);
        return CreatedAtAction(nameof(ObtenerPorId), new { id = plan.Id },
            RespuestaDto<PlanListDto>.Ok(plan, "Plan creado exitosamente"));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<RespuestaDto<PlanListDto>>> Actualizar(int id, [FromBody] PlanActualizarDto dto)
    {
        try
        {
            var plan = await _planService.ActualizarAsync(id, dto);
            return Ok(RespuestaDto<PlanListDto>.Ok(plan, "Plan actualizado"));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(RespuestaDto<PlanListDto>.Error(ex.Message));
        }
    }

    [HttpPut("{id}/modulos")]
    public async Task<ActionResult<RespuestaDto<PlanListDto>>> ActualizarModulos(int id, [FromBody] PlanModulosDto dto)
    {
        try
        {
            var plan = await _planService.ActualizarModulosAsync(id, dto);
            return Ok(RespuestaDto<PlanListDto>.Ok(plan, "Modulos actualizados"));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(RespuestaDto<PlanListDto>.Error(ex.Message));
        }
    }
}
