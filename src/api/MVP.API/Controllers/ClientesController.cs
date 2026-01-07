using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Clientes;
using MVP.Core.DTOs.Common;
using MVP.Core.Services.Interfaces;

namespace MVP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ClientesController : ControllerBase
{
    private readonly IClienteService _clienteService;

    public ClientesController(IClienteService clienteService)
    {
        _clienteService = clienteService;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<PaginacionResultado<ClienteDto>>>> ObtenerTodos(
        [FromQuery] ClienteBusquedaDto filtros,
        [FromQuery] PaginacionParametros paginacion)
    {
        var resultado = await _clienteService.ObtenerTodosAsync(filtros, paginacion);
        return Ok(RespuestaDto<PaginacionResultado<ClienteDto>>.Ok(resultado));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<ClienteDto>>> ObtenerPorId(int id)
    {
        var cliente = await _clienteService.ObtenerPorIdAsync(id);
        if (cliente == null)
            return NotFound(RespuestaDto<ClienteDto>.Error($"Cliente con ID {id} no encontrado"));

        return Ok(RespuestaDto<ClienteDto>.Ok(cliente));
    }

    [HttpGet("documento/{documento}")]
    public async Task<ActionResult<RespuestaDto<ClienteDto>>> ObtenerPorDocumento(string documento)
    {
        var cliente = await _clienteService.ObtenerPorDocumentoAsync(documento);
        if (cliente == null)
            return NotFound(RespuestaDto<ClienteDto>.Error($"Cliente con documento {documento} no encontrado"));

        return Ok(RespuestaDto<ClienteDto>.Ok(cliente));
    }

    [HttpPost]
    public async Task<ActionResult<RespuestaDto<ClienteDto>>> Crear([FromBody] ClienteCrearDto dto)
    {
        var cliente = await _clienteService.CrearAsync(dto);
        return CreatedAtAction(nameof(ObtenerPorId), new { id = cliente.Id },
            RespuestaDto<ClienteDto>.Ok(cliente, "Cliente creado exitosamente"));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<RespuestaDto<ClienteDto>>> Actualizar(int id, [FromBody] ClienteActualizarDto dto)
    {
        var cliente = await _clienteService.ActualizarAsync(id, dto);
        return Ok(RespuestaDto<ClienteDto>.Ok(cliente, "Cliente actualizado exitosamente"));
    }

    [HttpDelete("{id}")]
    public async Task<ActionResult<RespuestaDto<bool>>> Eliminar(int id)
    {
        var resultado = await _clienteService.EliminarAsync(id);
        if (!resultado)
            return NotFound(RespuestaDto<bool>.Error($"Cliente con ID {id} no encontrado"));

        return Ok(RespuestaDto<bool>.Ok(true, "Cliente eliminado exitosamente"));
    }

    [HttpGet("buscar")]
    public async Task<ActionResult<RespuestaDto<List<ClienteSelectDto>>>> Buscar([FromQuery] string termino, [FromQuery] int limite = 10)
    {
        var clientes = await _clienteService.BuscarAsync(termino, limite);
        return Ok(RespuestaDto<List<ClienteSelectDto>>.Ok(clientes));
    }
}
