using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Configuracion;
using MVP.Core.Services.Interfaces;

namespace MVP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin,superadmin")]
public class ConfiguracionController : ControllerBase
{
    private readonly IConfiguracionService _configuracionService;

    public ConfiguracionController(IConfiguracionService configuracionService)
    {
        _configuracionService = configuracionService;
    }

    /// <summary>
    /// Obtiene los datos de la empresa/tenant actual
    /// </summary>
    [HttpGet("empresa")]
    public async Task<ActionResult<RespuestaDto<EmpresaDto>>> ObtenerEmpresa()
    {
        var empresa = await _configuracionService.ObtenerEmpresaAsync();
        return Ok(RespuestaDto<EmpresaDto>.Ok(empresa));
    }

    /// <summary>
    /// Actualiza los datos de la empresa/tenant
    /// </summary>
    [HttpPut("empresa")]
    public async Task<ActionResult<RespuestaDto<EmpresaDto>>> ActualizarEmpresa([FromBody] EmpresaActualizarDto dto)
    {
        var empresa = await _configuracionService.ActualizarEmpresaAsync(dto);
        return Ok(RespuestaDto<EmpresaDto>.Ok(empresa, "Datos de empresa actualizados"));
    }

    /// <summary>
    /// Sube el logo de la empresa
    /// </summary>
    [HttpPost("empresa/logo")]
    public async Task<ActionResult<RespuestaDto<string>>> SubirLogo(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(RespuestaDto<string>.Error("Archivo no proporcionado"));

        // Validar extension
        var extensionesPermitidas = new[] { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!extensionesPermitidas.Contains(extension))
            return BadRequest(RespuestaDto<string>.Error("Extension de archivo no permitida"));

        // Validar tamano (max 2MB)
        if (file.Length > 2 * 1024 * 1024)
            return BadRequest(RespuestaDto<string>.Error("El archivo no puede superar 2MB"));

        using var stream = file.OpenReadStream();
        var logoUrl = await _configuracionService.ActualizarLogoAsync(stream, file.FileName);
        return Ok(RespuestaDto<string>.Ok(logoUrl, "Logo actualizado"));
    }

    /// <summary>
    /// Obtiene las preferencias del sistema
    /// </summary>
    [HttpGet("preferencias")]
    public async Task<ActionResult<RespuestaDto<PreferenciasDto>>> ObtenerPreferencias()
    {
        var preferencias = await _configuracionService.ObtenerPreferenciasAsync();
        return Ok(RespuestaDto<PreferenciasDto>.Ok(preferencias));
    }

    /// <summary>
    /// Actualiza las preferencias del sistema
    /// </summary>
    [HttpPut("preferencias")]
    public async Task<ActionResult<RespuestaDto<PreferenciasDto>>> ActualizarPreferencias([FromBody] PreferenciasDto dto)
    {
        var preferencias = await _configuracionService.ActualizarPreferenciasAsync(dto);
        return Ok(RespuestaDto<PreferenciasDto>.Ok(preferencias, "Preferencias actualizadas"));
    }
}
