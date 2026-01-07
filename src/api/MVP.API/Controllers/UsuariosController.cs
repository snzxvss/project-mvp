using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Usuarios;
using MVP.Core.Services.Interfaces;

namespace MVP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UsuariosController : ControllerBase
{
    private readonly IUsuarioService _usuarioService;

    public UsuariosController(IUsuarioService usuarioService)
    {
        _usuarioService = usuarioService;
    }

    [HttpGet]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<ActionResult<RespuestaDto<PaginacionResultado<UsuarioDto>>>> ObtenerTodos(
        [FromQuery] PaginacionParametros paginacion)
    {
        var resultado = await _usuarioService.ObtenerTodosAsync(paginacion);
        return Ok(RespuestaDto<PaginacionResultado<UsuarioDto>>.Ok(resultado));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<UsuarioDto>>> ObtenerPorId(int id)
    {
        // Verificar que sea admin o el mismo usuario
        var usuarioIdActual = GetUsuarioId();
        var rolActual = GetRol();

        if (id != usuarioIdActual && rolActual != "admin" && rolActual != "superadmin")
            return Forbid();

        var usuario = await _usuarioService.ObtenerPorIdAsync(id);
        if (usuario == null)
            return NotFound(RespuestaDto<UsuarioDto>.Error($"Usuario con ID {id} no encontrado"));

        return Ok(RespuestaDto<UsuarioDto>.Ok(usuario));
    }

    [HttpGet("perfil")]
    public async Task<ActionResult<RespuestaDto<UsuarioDto>>> ObtenerPerfil()
    {
        var usuarioId = GetUsuarioId();
        var usuario = await _usuarioService.ObtenerPorIdAsync(usuarioId);
        if (usuario == null)
            return NotFound(RespuestaDto<UsuarioDto>.Error("Usuario no encontrado"));

        return Ok(RespuestaDto<UsuarioDto>.Ok(usuario));
    }

    [HttpPost]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<ActionResult<RespuestaDto<UsuarioDto>>> Crear([FromBody] UsuarioCrearDto dto)
    {
        var usuario = await _usuarioService.CrearAsync(dto);
        return CreatedAtAction(nameof(ObtenerPorId), new { id = usuario.Id },
            RespuestaDto<UsuarioDto>.Ok(usuario, "Usuario creado exitosamente"));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<RespuestaDto<UsuarioDto>>> Actualizar(int id, [FromBody] UsuarioActualizarDto dto)
    {
        // Verificar que sea admin o el mismo usuario
        var usuarioIdActual = GetUsuarioId();
        var rolActual = GetRol();

        if (id != usuarioIdActual && rolActual != "admin" && rolActual != "superadmin")
            return Forbid();

        // Solo admin puede cambiar roles
        if (rolActual != "admin" && rolActual != "superadmin")
        {
            var usuarioActual = await _usuarioService.ObtenerPorIdAsync(id);
            if (usuarioActual != null)
            {
                dto.Rol = usuarioActual.Rol;
            }
        }

        var usuario = await _usuarioService.ActualizarAsync(id, dto);
        return Ok(RespuestaDto<UsuarioDto>.Ok(usuario, "Usuario actualizado exitosamente"));
    }

    [HttpPut("cambiar-password")]
    public async Task<ActionResult<RespuestaDto<bool>>> CambiarPassword([FromBody] CambiarPasswordDto dto)
    {
        var usuarioId = GetUsuarioId();
        await _usuarioService.CambiarPasswordAsync(usuarioId, dto);
        return Ok(RespuestaDto<bool>.Ok(true, "Contraseña actualizada exitosamente"));
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<ActionResult<RespuestaDto<bool>>> Desactivar(int id)
    {
        var resultado = await _usuarioService.DesactivarAsync(id);
        if (!resultado)
            return NotFound(RespuestaDto<bool>.Error($"Usuario con ID {id} no encontrado"));

        return Ok(RespuestaDto<bool>.Ok(true, "Usuario desactivado exitosamente"));
    }

    // ========== Activacion de cuenta ==========

    [HttpGet("activar/validar/{token}")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<bool>>> ValidarTokenActivacion(string token)
    {
        var esValido = await _usuarioService.ValidarTokenActivacionAsync(token);
        return Ok(RespuestaDto<bool>.Ok(esValido));
    }

    [HttpPost("activar")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<UsuarioDto>>> ActivarCuenta([FromBody] ActivarCuentaDto dto)
    {
        var usuario = await _usuarioService.ActivarCuentaAsync(dto);
        return Ok(RespuestaDto<UsuarioDto>.Ok(usuario, "Cuenta activada exitosamente"));
    }

    [HttpPost("{id}/reenviar-activacion")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<ActionResult<RespuestaDto<bool>>> ReenviarActivacion(int id)
    {
        await _usuarioService.ReenviarActivacionAsync(id);
        return Ok(RespuestaDto<bool>.Ok(true, "Email de activacion reenviado"));
    }

    // ========== Recuperacion de password ==========

    [HttpPost("recuperar-password/solicitar")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<bool>>> SolicitarRecuperacion([FromBody] SolicitarRecuperacionDto dto)
    {
        await _usuarioService.SolicitarRecuperacionAsync(dto);
        return Ok(RespuestaDto<bool>.Ok(true, "Si el email existe, recibirás instrucciones para recuperar tu contraseña"));
    }

    [HttpGet("recuperar-password/validar/{token}")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<bool>>> ValidarTokenRecuperacion(string token)
    {
        var esValido = await _usuarioService.ValidarTokenRecuperacionAsync(token);
        return Ok(RespuestaDto<bool>.Ok(esValido));
    }

    [HttpPost("recuperar-password")]
    [AllowAnonymous]
    public async Task<ActionResult<RespuestaDto<bool>>> RecuperarPassword([FromBody] RecuperarPasswordDto dto)
    {
        await _usuarioService.RecuperarPasswordAsync(dto);
        return Ok(RespuestaDto<bool>.Ok(true, "Contraseña actualizada exitosamente"));
    }

    private int GetUsuarioId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        return int.TryParse(claim?.Value, out int id) ? id : 0;
    }

    private string GetRol()
    {
        return User.FindFirst(ClaimTypes.Role)?.Value ?? "";
    }
}
