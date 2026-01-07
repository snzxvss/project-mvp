using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Core.Services.SuperAdmin;

namespace MVP.API.Controllers.SuperAdmin;

[ApiController]
[Route("api/super-admin/config")]
[Authorize(Policy = "SuperAdminOnly")]
public class SuperAdminConfigController : ControllerBase
{
    private readonly ISuperAdminConfigService _configService;

    public SuperAdminConfigController(ISuperAdminConfigService configService)
    {
        _configService = configService;
    }

    /// <summary>
    /// Obtener configuracion de Bright Data (sin secretos completos)
    /// </summary>
    [HttpGet("brightdata")]
    public async Task<ActionResult<RespuestaDto<BrightDataConfigDto>>> ObtenerBrightDataConfig()
    {
        var config = await _configService.ObtenerBrightDataConfigAsync();
        return Ok(RespuestaDto<BrightDataConfigDto>.Ok(config));
    }

    /// <summary>
    /// Actualizar configuracion de Bright Data
    /// </summary>
    [HttpPut("brightdata")]
    public async Task<ActionResult<RespuestaDto<string>>> ActualizarBrightDataConfig([FromBody] BrightDataConfigUpdateDto dto)
    {
        await _configService.ActualizarBrightDataConfigAsync(dto);
        return Ok(RespuestaDto<string>.Ok("Configuracion actualizada", "Configuracion de Bright Data actualizada correctamente"));
    }

    /// <summary>
    /// Probar conexion con Bright Data
    /// </summary>
    [HttpPost("brightdata/test")]
    public async Task<ActionResult<RespuestaDto<BrightDataTestResultDto>>> ProbarConexionBrightData()
    {
        var resultado = await _configService.ProbarConexionBrightDataAsync();
        return Ok(RespuestaDto<BrightDataTestResultDto>.Ok(resultado,
            resultado.Exitoso ? "Conexion exitosa" : "Error de conexion"));
    }

    /// <summary>
    /// Obtener lista de IPs permitidas
    /// </summary>
    [HttpGet("brightdata/allowlist")]
    public async Task<ActionResult<RespuestaDto<BrightDataAllowlistDto>>> ObtenerAllowlist()
    {
        var allowlist = await _configService.ObtenerAllowlistAsync();
        return Ok(RespuestaDto<BrightDataAllowlistDto>.Ok(allowlist));
    }

    /// <summary>
    /// Agregar IP a la lista permitida
    /// </summary>
    [HttpPost("brightdata/allowlist")]
    public async Task<ActionResult<RespuestaDto<string>>> AgregarIpAllowlist([FromBody] BrightDataAddIpDto dto)
    {
        try
        {
            await _configService.AgregarIpAllowlistAsync(dto.Ip);
            return Ok(RespuestaDto<string>.Ok("IP agregada", $"IP {dto.Ip} agregada a la lista permitida"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(RespuestaDto<string>.Error(ex.Message));
        }
    }

    /// <summary>
    /// Eliminar IP de la lista permitida
    /// </summary>
    [HttpDelete("brightdata/allowlist/{ip}")]
    public async Task<ActionResult<RespuestaDto<string>>> EliminarIpAllowlist(string ip)
    {
        try
        {
            await _configService.EliminarIpAllowlistAsync(ip);
            return Ok(RespuestaDto<string>.Ok("IP eliminada", $"IP {ip} eliminada de la lista permitida"));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(RespuestaDto<string>.Error(ex.Message));
        }
    }

    // ==================== LLM Configuration ====================

    /// <summary>
    /// Obtener configuracion de LLM (sin secretos completos)
    /// </summary>
    [HttpGet("llm")]
    public async Task<ActionResult<RespuestaDto<LlmConfigDto>>> ObtenerLlmConfig()
    {
        var config = await _configService.ObtenerLlmConfigAsync();
        return Ok(RespuestaDto<LlmConfigDto>.Ok(config));
    }

    /// <summary>
    /// Actualizar configuracion de LLM
    /// </summary>
    [HttpPut("llm")]
    public async Task<ActionResult<RespuestaDto<string>>> ActualizarLlmConfig([FromBody] LlmConfigUpdateDto dto)
    {
        await _configService.ActualizarLlmConfigAsync(dto);
        return Ok(RespuestaDto<string>.Ok("Configuracion actualizada", "Configuracion de LLM actualizada correctamente"));
    }
}
