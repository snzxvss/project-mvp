using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Suscripcion;
using MVP.Core.Services.Suscripcion;
using MVP.Data.Services;

namespace MVP.API.Controllers;

/// <summary>
/// Controller para manejo de suscripciones y cambios de plan
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SuscripcionController : ControllerBase
{
    private readonly ISuscripcionService _suscripcionService;
    private readonly ITenantService _tenantService;
    private readonly ILogger<SuscripcionController> _logger;

    public SuscripcionController(
        ISuscripcionService suscripcionService,
        ITenantService tenantService,
        ILogger<SuscripcionController> logger)
    {
        _suscripcionService = suscripcionService;
        _tenantService = tenantService;
        _logger = logger;
    }

    private int GetTenantId()
    {
        var tenantId = _tenantService.TenantId;
        if (tenantId == null)
            throw new UnauthorizedAccessException("Tenant no identificado");
        return tenantId.Value;
    }

    /// <summary>
    /// Obtiene la suscripcion actual del tenant
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<RespuestaDto<SuscripcionActualDto>>> ObtenerSuscripcionActual()
    {
        try
        {
            var tenantId = GetTenantId();
            var suscripcion = await _suscripcionService.ObtenerSuscripcionActual(tenantId);
            return Ok(RespuestaDto<SuscripcionActualDto>.Ok(suscripcion));
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(RespuestaDto<SuscripcionActualDto>.Error(ex.Message));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error obteniendo suscripcion actual");
            return StatusCode(500, RespuestaDto<SuscripcionActualDto>.Error("Error interno del servidor"));
        }
    }

    /// <summary>
    /// Obtiene todos los planes disponibles con indicacion de upgrade/downgrade
    /// </summary>
    [HttpGet("planes")]
    public async Task<ActionResult<RespuestaDto<PlanesDisponiblesDto>>> ObtenerPlanesDisponibles()
    {
        try
        {
            var tenantId = GetTenantId();
            var planes = await _suscripcionService.ObtenerPlanesDisponibles(tenantId);
            return Ok(RespuestaDto<PlanesDisponiblesDto>.Ok(planes));
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(RespuestaDto<PlanesDisponiblesDto>.Error(ex.Message));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error obteniendo planes disponibles");
            return StatusCode(500, RespuestaDto<PlanesDisponiblesDto>.Error("Error interno del servidor"));
        }
    }

    /// <summary>
    /// Obtiene un resumen del cambio de plan propuesto antes de confirmar
    /// </summary>
    [HttpGet("resumen-cambio")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<ActionResult<RespuestaDto<ResumenCambioDto>>> ObtenerResumenCambio(
        [FromQuery] int nuevoPlanId,
        [FromQuery] string periodoFacturacion = "mensual")
    {
        try
        {
            var tenantId = GetTenantId();
            var resumen = await _suscripcionService.ObtenerResumenCambio(tenantId, nuevoPlanId, periodoFacturacion);
            return Ok(RespuestaDto<ResumenCambioDto>.Ok(resumen));
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(RespuestaDto<ResumenCambioDto>.Error(ex.Message));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(RespuestaDto<ResumenCambioDto>.Error(ex.Message));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error obteniendo resumen de cambio");
            return StatusCode(500, RespuestaDto<ResumenCambioDto>.Error("Error interno del servidor"));
        }
    }

    /// <summary>
    /// Inicia el proceso de cambio de plan (upgrade o downgrade)
    /// </summary>
    [HttpPost("cambiar-plan")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<ActionResult<RespuestaDto<CambiarPlanResponseDto>>> IniciarCambioPlan(
        [FromBody] CambiarPlanRequestDto request)
    {
        try
        {
            var tenantId = GetTenantId();
            _logger.LogInformation("Tenant {TenantId} iniciando cambio a plan {PlanId}",
                tenantId, request.NuevoPlanId);

            var resultado = await _suscripcionService.IniciarCambioPlan(tenantId, request);
            return Ok(RespuestaDto<CambiarPlanResponseDto>.Ok(resultado, resultado.Mensaje));
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(RespuestaDto<CambiarPlanResponseDto>.Error(ex.Message));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(RespuestaDto<CambiarPlanResponseDto>.Error(ex.Message));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error iniciando cambio de plan");
            return StatusCode(500, RespuestaDto<CambiarPlanResponseDto>.Error("Error interno del servidor"));
        }
    }

    /// <summary>
    /// Confirma el cambio de plan despues de un pago exitoso
    /// </summary>
    [HttpPost("confirmar-cambio")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<ActionResult<RespuestaDto<ConfirmarCambioResponseDto>>> ConfirmarCambioPlan(
        [FromBody] ConfirmarCambioRequestDto request)
    {
        try
        {
            var tenantId = GetTenantId();
            _logger.LogInformation("Tenant {TenantId} confirmando cambio de plan con transaccion {TransaccionId}",
                tenantId, request.TransaccionId);

            var resultado = await _suscripcionService.ConfirmarCambioPlan(tenantId, request);

            if (!resultado.Exitoso)
            {
                return BadRequest(RespuestaDto<ConfirmarCambioResponseDto>.Error(resultado.Mensaje));
            }

            return Ok(RespuestaDto<ConfirmarCambioResponseDto>.Ok(resultado, resultado.Mensaje));
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(RespuestaDto<ConfirmarCambioResponseDto>.Error(ex.Message));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(RespuestaDto<ConfirmarCambioResponseDto>.Error(ex.Message));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error confirmando cambio de plan");
            return StatusCode(500, RespuestaDto<ConfirmarCambioResponseDto>.Error("Error interno del servidor"));
        }
    }
}
