using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Productos;
using MVP.Core.Services.Interfaces;

namespace MVP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProductosController : ControllerBase
{
    private readonly IProductoService _productoService;

    public ProductosController(IProductoService productoService)
    {
        _productoService = productoService;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<PaginacionResultado<ProductoDto>>>> ObtenerTodos(
        [FromQuery] ProductoBusquedaDto filtros,
        [FromQuery] PaginacionParametros paginacion)
    {
        var resultado = await _productoService.ObtenerTodosAsync(filtros, paginacion);
        return Ok(RespuestaDto<PaginacionResultado<ProductoDto>>.Ok(resultado));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<ProductoDto>>> ObtenerPorId(int id)
    {
        var producto = await _productoService.ObtenerPorIdAsync(id);
        if (producto == null)
            return NotFound(RespuestaDto<ProductoDto>.Error($"Producto con ID {id} no encontrado"));

        return Ok(RespuestaDto<ProductoDto>.Ok(producto));
    }

    [HttpGet("codigo/{codigo}")]
    public async Task<ActionResult<RespuestaDto<ProductoDto>>> ObtenerPorCodigo(string codigo)
    {
        var producto = await _productoService.ObtenerPorCodigoAsync(codigo);
        if (producto == null)
            return NotFound(RespuestaDto<ProductoDto>.Error($"Producto con codigo {codigo} no encontrado"));

        return Ok(RespuestaDto<ProductoDto>.Ok(producto));
    }

    [HttpPost]
    public async Task<ActionResult<RespuestaDto<ProductoDto>>> Crear([FromBody] ProductoCrearDto dto)
    {
        var producto = await _productoService.CrearAsync(dto);
        return CreatedAtAction(nameof(ObtenerPorId), new { id = producto.Id },
            RespuestaDto<ProductoDto>.Ok(producto, "Producto creado exitosamente"));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<RespuestaDto<ProductoDto>>> Actualizar(int id, [FromBody] ProductoActualizarDto dto)
    {
        var producto = await _productoService.ActualizarAsync(id, dto);
        return Ok(RespuestaDto<ProductoDto>.Ok(producto, "Producto actualizado exitosamente"));
    }

    [HttpDelete("{id}")]
    public async Task<ActionResult<RespuestaDto<bool>>> Eliminar(int id)
    {
        var resultado = await _productoService.EliminarAsync(id);
        if (!resultado)
            return NotFound(RespuestaDto<bool>.Error($"Producto con ID {id} no encontrado"));

        return Ok(RespuestaDto<bool>.Ok(true, "Producto eliminado exitosamente"));
    }

    [HttpGet("buscar")]
    public async Task<ActionResult<RespuestaDto<List<ProductoDto>>>> Buscar([FromQuery] string termino, [FromQuery] int limite = 10)
    {
        var productos = await _productoService.BuscarAsync(termino, limite);
        return Ok(RespuestaDto<List<ProductoDto>>.Ok(productos));
    }

    [HttpGet("bajo-stock")]
    public async Task<ActionResult<RespuestaDto<List<ProductoDto>>>> ObtenerBajoStock()
    {
        var productos = await _productoService.ObtenerBajoStockAsync();
        return Ok(RespuestaDto<List<ProductoDto>>.Ok(productos));
    }
}
