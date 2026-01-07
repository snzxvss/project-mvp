using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Core.Services.SuperAdmin;

namespace MVP.API.Controllers.SuperAdmin;

[ApiController]
[Route("api/super-admin/auth")]
public class SuperAdminAuthController : ControllerBase
{
    private readonly ISuperAdminAuthService _authService;

    public SuperAdminAuthController(ISuperAdminAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<SuperAdminAuthRespuestaDto>>> Login([FromBody] SuperAdminLoginDto dto)
    {
        try
        {
            var resultado = await _authService.LoginAsync(dto);
            return Ok(RespuestaDto<SuperAdminAuthRespuestaDto>.Ok(resultado, "Login exitoso"));
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(RespuestaDto<SuperAdminAuthRespuestaDto>.Error(ex.Message));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(RespuestaDto<SuperAdminAuthRespuestaDto>.Error(ex.Message));
        }
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<SuperAdminAuthRespuestaDto>>> RefreshToken([FromBody] SuperAdminRefreshTokenDto dto)
    {
        var resultado = await _authService.RefreshTokenAsync(dto.RefreshToken);
        if (resultado == null)
            return Unauthorized(RespuestaDto<SuperAdminAuthRespuestaDto>.Error("Token invalido o expirado"));

        return Ok(RespuestaDto<SuperAdminAuthRespuestaDto>.Ok(resultado));
    }

    [HttpPost("logout")]
    [Authorize(Policy = "SuperAdminOnly")]
    public async Task<ActionResult<RespuestaDto<bool>>> Logout([FromBody] SuperAdminRefreshTokenDto dto)
    {
        await _authService.RevocarTokenAsync(dto.RefreshToken);
        return Ok(RespuestaDto<bool>.Ok(true, "Sesion cerrada exitosamente"));
    }

    [HttpGet("me")]
    [Authorize(Policy = "SuperAdminOnly")]
    public async Task<ActionResult<RespuestaDto<SuperAdminDto>>> ObtenerUsuarioActual()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (claim == null || !int.TryParse(claim.Value, out var superAdminId))
            return Unauthorized(RespuestaDto<SuperAdminDto>.Error("No autenticado"));

        var usuario = await _authService.ObtenerPorIdAsync(superAdminId);
        if (usuario == null)
            return NotFound(RespuestaDto<SuperAdminDto>.Error("Usuario no encontrado"));

        return Ok(RespuestaDto<SuperAdminDto>.Ok(usuario));
    }

    [HttpPost("validar-licencia")]
    [AllowAnonymous]
    public ActionResult<RespuestaDto<bool>> ValidarLicencia([FromBody] ValidarLicenciaDto dto)
    {
        var valida = _authService.ValidarLicencia(dto.Licencia);
        return Ok(RespuestaDto<bool>.Ok(valida, valida ? "Licencia valida" : "Licencia invalida"));
    }
}

public class ValidarLicenciaDto
{
    public string Licencia { get; set; } = string.Empty;
}
