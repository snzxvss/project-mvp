using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Core.Services.SuperAdmin;

namespace MVP.API.Controllers.SuperAdmin;

[ApiController]
[Route("api/super-admin/tenants")]
[Authorize(Policy = "SuperAdminOnly")]
public class SuperAdminTenantsController : ControllerBase
{
    private readonly ISuperAdminTenantService _tenantService;

    public SuperAdminTenantsController(ISuperAdminTenantService tenantService)
    {
        _tenantService = tenantService;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<PaginacionResultado<TenantListDto>>>> ObtenerTodos(
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? busqueda = null,
        [FromQuery] string? estado = null)
    {
        var resultado = await _tenantService.ObtenerTodosAsync(pageNumber, pageSize, busqueda, estado);
        return Ok(RespuestaDto<PaginacionResultado<TenantListDto>>.Ok(resultado));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<TenantDetalleDto>>> ObtenerPorId(int id)
    {
        var tenant = await _tenantService.ObtenerPorIdAsync(id);
        if (tenant == null)
            return NotFound(RespuestaDto<TenantDetalleDto>.Error("Tenant no encontrado"));

        return Ok(RespuestaDto<TenantDetalleDto>.Ok(tenant));
    }

    [HttpPost]
    public async Task<ActionResult<RespuestaDto<TenantDetalleDto>>> Crear([FromBody] TenantCrearDto dto)
    {
        try
        {
            var tenant = await _tenantService.CrearAsync(dto);
            return CreatedAtAction(nameof(ObtenerPorId), new { id = tenant.Id },
                RespuestaDto<TenantDetalleDto>.Ok(tenant, "Tenant creado exitosamente"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(RespuestaDto<TenantDetalleDto>.Error(ex.Message));
        }
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<RespuestaDto<TenantDetalleDto>>> Actualizar(int id, [FromBody] TenantActualizarDto dto)
    {
        try
        {
            var tenant = await _tenantService.ActualizarAsync(id, dto);
            return Ok(RespuestaDto<TenantDetalleDto>.Ok(tenant, "Tenant actualizado"));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(RespuestaDto<TenantDetalleDto>.Error(ex.Message));
        }
    }

    [HttpPatch("{id}/estado")]
    public async Task<ActionResult<RespuestaDto<TenantDetalleDto>>> CambiarEstado(int id, [FromBody] TenantCambiarEstadoDto dto)
    {
        try
        {
            var tenant = await _tenantService.CambiarEstadoAsync(id, dto);
            return Ok(RespuestaDto<TenantDetalleDto>.Ok(tenant, "Estado actualizado"));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(RespuestaDto<TenantDetalleDto>.Error(ex.Message));
        }
    }

    [HttpPost("{id}/impersonar")]
    public async Task<ActionResult<RespuestaDto<ImpersonarResultDto>>> Impersonar(int id)
    {
        try
        {
            var token = await _tenantService.ImpersonarAsync(id);
            return Ok(RespuestaDto<ImpersonarResultDto>.Ok(new ImpersonarResultDto { Token = token }, "Token de impersonacion generado"));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(RespuestaDto<ImpersonarResultDto>.Error(ex.Message));
        }
    }
}

public class ImpersonarResultDto
{
    public string Token { get; set; } = string.Empty;
}
