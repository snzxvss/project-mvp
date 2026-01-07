using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Bodegas;
using MVP.Core.DTOs.Common;
using MVP.Core.Services.Interfaces;

namespace MVP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BodegasController : ControllerBase
{
    private readonly IBodegaService _bodegaService;

    public BodegasController(IBodegaService bodegaService)
    {
        _bodegaService = bodegaService;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<List<BodegaDto>>>> ObtenerTodas()
    {
        var bodegas = await _bodegaService.ObtenerTodasAsync();
        return Ok(RespuestaDto<List<BodegaDto>>.Ok(bodegas));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<BodegaDto>>> ObtenerPorId(int id)
    {
        var bodega = await _bodegaService.ObtenerPorIdAsync(id);
        if (bodega == null)
            return NotFound(RespuestaDto<BodegaDto>.Error($"Bodega con ID {id} no encontrada"));

        return Ok(RespuestaDto<BodegaDto>.Ok(bodega));
    }

    [HttpPost]
    public async Task<ActionResult<RespuestaDto<BodegaDto>>> Crear([FromBody] BodegaCrearDto dto)
    {
        var bodega = await _bodegaService.CrearAsync(dto);
        return CreatedAtAction(nameof(ObtenerPorId), new { id = bodega.Id },
            RespuestaDto<BodegaDto>.Ok(bodega, "Bodega creada exitosamente"));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<RespuestaDto<BodegaDto>>> Actualizar(int id, [FromBody] BodegaActualizarDto dto)
    {
        var bodega = await _bodegaService.ActualizarAsync(id, dto);
        return Ok(RespuestaDto<BodegaDto>.Ok(bodega, "Bodega actualizada exitosamente"));
    }

    [HttpDelete("{id}")]
    public async Task<ActionResult<RespuestaDto<bool>>> Eliminar(int id)
    {
        var resultado = await _bodegaService.EliminarAsync(id);
        if (!resultado)
            return NotFound(RespuestaDto<bool>.Error($"Bodega con ID {id} no encontrada"));

        return Ok(RespuestaDto<bool>.Ok(true, "Bodega eliminada exitosamente"));
    }

    [HttpGet("activas")]
    public async Task<ActionResult<RespuestaDto<List<BodegaSelectDto>>>> ObtenerActivas()
    {
        var bodegas = await _bodegaService.ObtenerActivasAsync();
        return Ok(RespuestaDto<List<BodegaSelectDto>>.Ok(bodegas));
    }
}
