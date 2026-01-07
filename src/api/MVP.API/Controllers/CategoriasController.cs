using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Categorias;
using MVP.Core.DTOs.Common;
using MVP.Core.Services.Interfaces;

namespace MVP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CategoriasController : ControllerBase
{
    private readonly ICategoriaService _categoriaService;

    public CategoriasController(ICategoriaService categoriaService)
    {
        _categoriaService = categoriaService;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<List<CategoriaDto>>>> ObtenerTodas()
    {
        var categorias = await _categoriaService.ObtenerTodasAsync();
        return Ok(RespuestaDto<List<CategoriaDto>>.Ok(categorias));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<CategoriaDto>>> ObtenerPorId(int id)
    {
        var categoria = await _categoriaService.ObtenerPorIdAsync(id);
        if (categoria == null)
            return NotFound(RespuestaDto<CategoriaDto>.Error($"Categoria con ID {id} no encontrada"));

        return Ok(RespuestaDto<CategoriaDto>.Ok(categoria));
    }

    [HttpPost]
    public async Task<ActionResult<RespuestaDto<CategoriaDto>>> Crear([FromBody] CategoriaCrearDto dto)
    {
        var categoria = await _categoriaService.CrearAsync(dto);
        return CreatedAtAction(nameof(ObtenerPorId), new { id = categoria.Id },
            RespuestaDto<CategoriaDto>.Ok(categoria, "Categoria creada exitosamente"));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<RespuestaDto<CategoriaDto>>> Actualizar(int id, [FromBody] CategoriaActualizarDto dto)
    {
        var categoria = await _categoriaService.ActualizarAsync(id, dto);
        return Ok(RespuestaDto<CategoriaDto>.Ok(categoria, "Categoria actualizada exitosamente"));
    }

    [HttpDelete("{id}")]
    public async Task<ActionResult<RespuestaDto<bool>>> Eliminar(int id)
    {
        var resultado = await _categoriaService.EliminarAsync(id);
        if (!resultado)
            return NotFound(RespuestaDto<bool>.Error($"Categoria con ID {id} no encontrada"));

        return Ok(RespuestaDto<bool>.Ok(true, "Categoria eliminada exitosamente"));
    }

    [HttpGet("select")]
    public async Task<ActionResult<RespuestaDto<List<CategoriaSelectDto>>>> ObtenerParaSelect()
    {
        var categorias = await _categoriaService.ObtenerParaSelectAsync();
        return Ok(RespuestaDto<List<CategoriaSelectDto>>.Ok(categorias));
    }
}
