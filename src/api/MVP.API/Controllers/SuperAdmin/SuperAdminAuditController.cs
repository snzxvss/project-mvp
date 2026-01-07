using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Core.Services.SuperAdmin;

namespace MVP.API.Controllers.SuperAdmin;

[ApiController]
[Route("api/super-admin/audit")]
[Authorize(Policy = "SuperAdminOnly")]
public class SuperAdminAuditController : ControllerBase
{
    private readonly ISuperAdminAuditService _auditService;

    public SuperAdminAuditController(ISuperAdminAuditService auditService)
    {
        _auditService = auditService;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<PaginacionResultado<AuditLogDto>>>> ObtenerTodos([FromQuery] AuditLogBusquedaDto filtros)
    {
        var resultado = await _auditService.ObtenerTodosAsync(filtros);
        return Ok(RespuestaDto<PaginacionResultado<AuditLogDto>>.Ok(resultado));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<AuditLogDto>>> ObtenerPorId(int id)
    {
        var log = await _auditService.ObtenerPorIdAsync(id);
        if (log == null)
            return NotFound(RespuestaDto<AuditLogDto>.Error("Registro no encontrado"));

        return Ok(RespuestaDto<AuditLogDto>.Ok(log));
    }

    [HttpGet("exportar")]
    public async Task<IActionResult> Exportar([FromQuery] AuditLogBusquedaDto filtros)
    {
        var csv = await _auditService.ExportarAsync(filtros);
        return File(csv, "text/csv", $"audit_{DateTime.UtcNow:yyyyMMdd}.csv");
    }
}
