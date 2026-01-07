using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Auth;
using MVP.Core.DTOs.Common;
using MVP.Core.Services.Interfaces;

namespace MVP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<AuthRespuestaDto>>> Login([FromBody] LoginDto dto)
    {
        var resultado = await _authService.LoginAsync(dto);
        if (resultado == null)
            return Unauthorized(RespuestaDto<AuthRespuestaDto>.Error("Credenciales invalidas"));

        return Ok(RespuestaDto<AuthRespuestaDto>.Ok(resultado, "Login exitoso"));
    }

    [HttpPost("registro")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<RegistroRespuestaDto>>> Registro([FromBody] RegistroDto dto)
    {
        var resultado = await _authService.RegistrarAsync(dto);
        return Ok(RespuestaDto<RegistroRespuestaDto>.Ok(resultado, resultado.Mensaje));
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<AuthRespuestaDto>>> RefreshToken([FromBody] RefreshTokenDto dto)
    {
        var resultado = await _authService.RefreshTokenAsync(dto);
        if (resultado == null)
            return Unauthorized(RespuestaDto<AuthRespuestaDto>.Error("Token invalido o expirado"));

        return Ok(RespuestaDto<AuthRespuestaDto>.Ok(resultado));
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<ActionResult<RespuestaDto<bool>>> Logout([FromBody] RefreshTokenDto dto)
    {
        await _authService.RevocarTokenAsync(dto.RefreshToken);
        return Ok(RespuestaDto<bool>.Ok(true, "Sesion cerrada exitosamente"));
    }

    [HttpPost("google")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<AuthRespuestaDto>>> LoginGoogle([FromBody] GoogleLoginDto dto)
    {
        var resultado = await _authService.LoginGoogleAsync(dto);
        if (resultado == null)
            return BadRequest(RespuestaDto<AuthRespuestaDto>.Error("Error al autenticar con Google"));

        return Ok(RespuestaDto<AuthRespuestaDto>.Ok(resultado, "Login con Google exitoso"));
    }

    [HttpGet("validar")]
    [Authorize]
    public ActionResult<RespuestaDto<bool>> ValidarToken()
    {
        return Ok(RespuestaDto<bool>.Ok(true, "Token valido"));
    }

    [HttpGet("verificar-email")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<bool>>> VerificarEmail([FromQuery] string token)
    {
        if (string.IsNullOrEmpty(token))
            return BadRequest(RespuestaDto<bool>.Error("Token requerido"));

        var resultado = await _authService.VerificarEmailAsync(token);
        if (!resultado)
            return BadRequest(RespuestaDto<bool>.Error("Token invalido o expirado"));

        return Ok(RespuestaDto<bool>.Ok(true, "Email verificado exitosamente. Ya puedes iniciar sesion."));
    }

    [HttpPost("reenviar-verificacion")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<bool>>> ReenviarVerificacion([FromBody] ReenviarVerificacionDto dto)
    {
        // Siempre retornamos OK para no revelar si el email existe
        await _authService.ReenviarVerificacionAsync(dto.Email);
        return Ok(RespuestaDto<bool>.Ok(true, "Si el email existe y no esta verificado, recibiras un nuevo correo de verificacion."));
    }
}
