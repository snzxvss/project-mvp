using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Pedidos;
using MVP.Core.Services.Interfaces;

namespace MVP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PedidosController : ControllerBase
{
    private readonly IPedidoService _pedidoService;

    public PedidosController(IPedidoService pedidoService)
    {
        _pedidoService = pedidoService;
    }

    private int GetUsuarioId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (claim == null || !int.TryParse(claim.Value, out var usuarioId))
            throw new UnauthorizedAccessException("Usuario no autenticado");
        return usuarioId;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<PaginacionResultado<PedidoListadoDto>>>> ObtenerTodos(
        [FromQuery] PedidoBusquedaDto filtros,
        [FromQuery] PaginacionParametros paginacion)
    {
        var resultado = await _pedidoService.ObtenerTodosAsync(filtros, paginacion);
        return Ok(RespuestaDto<PaginacionResultado<PedidoListadoDto>>.Ok(resultado));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<PedidoDto>>> ObtenerPorId(int id)
    {
        var pedido = await _pedidoService.ObtenerPorIdAsync(id);
        if (pedido == null)
            return NotFound(RespuestaDto<PedidoDto>.Error($"Pedido con ID {id} no encontrado"));

        return Ok(RespuestaDto<PedidoDto>.Ok(pedido));
    }

    [HttpGet("numero/{numero}")]
    public async Task<ActionResult<RespuestaDto<PedidoDto>>> ObtenerPorNumero(string numero)
    {
        var pedido = await _pedidoService.ObtenerPorNumeroAsync(numero);
        if (pedido == null)
            return NotFound(RespuestaDto<PedidoDto>.Error($"Pedido con numero {numero} no encontrado"));

        return Ok(RespuestaDto<PedidoDto>.Ok(pedido));
    }

    [HttpPost]
    public async Task<ActionResult<RespuestaDto<PedidoDto>>> Crear([FromBody] PedidoCrearDto dto)
    {
        var usuarioId = GetUsuarioId();
        var pedido = await _pedidoService.CrearAsync(dto, usuarioId);
        return CreatedAtAction(nameof(ObtenerPorId), new { id = pedido.Id },
            RespuestaDto<PedidoDto>.Ok(pedido, "Pedido creado exitosamente"));
    }

    [HttpPut("{id}/estado")]
    public async Task<ActionResult<RespuestaDto<PedidoDto>>> CambiarEstado(int id, [FromBody] PedidoCambiarEstadoDto dto)
    {
        var usuarioId = GetUsuarioId();
        var pedido = await _pedidoService.CambiarEstadoAsync(id, dto, usuarioId);
        return Ok(RespuestaDto<PedidoDto>.Ok(pedido, "Estado del pedido actualizado"));
    }

    [HttpPost("{id}/cancelar")]
    public async Task<ActionResult<RespuestaDto<bool>>> Cancelar(int id, [FromBody] string? motivo)
    {
        var resultado = await _pedidoService.CancelarAsync(id, motivo);
        if (!resultado)
            return NotFound(RespuestaDto<bool>.Error($"Pedido con ID {id} no encontrado"));

        return Ok(RespuestaDto<bool>.Ok(true, "Pedido cancelado exitosamente"));
    }

    [HttpGet("pendientes")]
    public async Task<ActionResult<RespuestaDto<List<PedidoListadoDto>>>> ObtenerPendientes()
    {
        var pedidos = await _pedidoService.ObtenerPendientesAsync();
        return Ok(RespuestaDto<List<PedidoListadoDto>>.Ok(pedidos));
    }

    [HttpGet("cliente/{clienteId}")]
    public async Task<ActionResult<RespuestaDto<List<PedidoListadoDto>>>> ObtenerPorCliente(int clienteId, [FromQuery] int limite = 10)
    {
        var pedidos = await _pedidoService.ObtenerPorClienteAsync(clienteId, limite);
        return Ok(RespuestaDto<List<PedidoListadoDto>>.Ok(pedidos));
    }
}
