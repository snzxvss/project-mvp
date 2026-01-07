using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Movimientos;
using MVP.Core.Services.Interfaces;

namespace MVP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class MovimientosController : ControllerBase
{
    private readonly IMovimientoService _movimientoService;

    public MovimientosController(IMovimientoService movimientoService)
    {
        _movimientoService = movimientoService;
    }

    private int GetUsuarioId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (claim == null || !int.TryParse(claim.Value, out var usuarioId))
            throw new UnauthorizedAccessException("Usuario no autenticado");
        return usuarioId;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<PaginacionResultado<MovimientoDto>>>> ObtenerTodos(
        [FromQuery] MovimientoBusquedaDto filtros,
        [FromQuery] PaginacionParametros paginacion)
    {
        var resultado = await _movimientoService.ObtenerTodosAsync(filtros, paginacion);
        return Ok(RespuestaDto<PaginacionResultado<MovimientoDto>>.Ok(resultado));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<MovimientoDto>>> ObtenerPorId(int id)
    {
        var movimiento = await _movimientoService.ObtenerPorIdAsync(id);
        if (movimiento == null)
            return NotFound(RespuestaDto<MovimientoDto>.Error($"Movimiento con ID {id} no encontrado"));

        return Ok(RespuestaDto<MovimientoDto>.Ok(movimiento));
    }

    [HttpPost("entrada")]
    public async Task<ActionResult<RespuestaDto<MovimientoDto>>> RegistrarEntrada([FromBody] MovimientoEntradaDto dto)
    {
        var usuarioId = GetUsuarioId();
        var movimiento = await _movimientoService.RegistrarEntradaAsync(dto, usuarioId);
        return CreatedAtAction(nameof(ObtenerPorId), new { id = movimiento.Id },
            RespuestaDto<MovimientoDto>.Ok(movimiento, "Entrada registrada exitosamente"));
    }

    [HttpPost("salida")]
    public async Task<ActionResult<RespuestaDto<MovimientoDto>>> RegistrarSalida([FromBody] MovimientoSalidaDto dto)
    {
        var usuarioId = GetUsuarioId();
        var movimiento = await _movimientoService.RegistrarSalidaAsync(dto, usuarioId);
        return CreatedAtAction(nameof(ObtenerPorId), new { id = movimiento.Id },
            RespuestaDto<MovimientoDto>.Ok(movimiento, "Salida registrada exitosamente"));
    }

    [HttpPost("ajuste")]
    public async Task<ActionResult<RespuestaDto<MovimientoDto>>> RegistrarAjuste([FromBody] MovimientoAjusteDto dto)
    {
        var usuarioId = GetUsuarioId();
        var movimiento = await _movimientoService.RegistrarAjusteAsync(dto, usuarioId);
        return CreatedAtAction(nameof(ObtenerPorId), new { id = movimiento.Id },
            RespuestaDto<MovimientoDto>.Ok(movimiento, "Ajuste registrado exitosamente"));
    }

    [HttpGet("producto/{productoId}")]
    public async Task<ActionResult<RespuestaDto<List<MovimientoDto>>>> ObtenerPorProducto(int productoId, [FromQuery] int limite = 20)
    {
        var movimientos = await _movimientoService.ObtenerPorProductoAsync(productoId, limite);
        return Ok(RespuestaDto<List<MovimientoDto>>.Ok(movimientos));
    }
}
