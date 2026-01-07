using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Core.Services.SuperAdmin;

namespace MVP.API.Controllers.SuperAdmin;

[ApiController]
[Route("api/super-admin/proxies")]
[Authorize(Policy = "SuperAdminOnly")]
public class SuperAdminProxiesController : ControllerBase
{
    private readonly ISuperAdminProxyService _proxyService;

    public SuperAdminProxiesController(ISuperAdminProxyService proxyService)
    {
        _proxyService = proxyService;
    }

    [HttpGet]
    public async Task<ActionResult<RespuestaDto<PaginacionResultado<ProxyPoolDto>>>> ObtenerTodos(
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? estado = null)
    {
        var resultado = await _proxyService.ObtenerTodosAsync(pageNumber, pageSize, estado);
        return Ok(RespuestaDto<PaginacionResultado<ProxyPoolDto>>.Ok(resultado));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RespuestaDto<ProxyPoolDto>>> ObtenerPorId(int id)
    {
        var proxy = await _proxyService.ObtenerPorIdAsync(id);
        if (proxy == null)
            return NotFound(RespuestaDto<ProxyPoolDto>.Error("Proxy no encontrado"));

        return Ok(RespuestaDto<ProxyPoolDto>.Ok(proxy));
    }

    [HttpPost]
    public async Task<ActionResult<RespuestaDto<ProxyPoolDto>>> Crear([FromBody] ProxyPoolCrearDto dto)
    {
        try
        {
            var proxy = await _proxyService.CrearAsync(dto);
            return CreatedAtAction(nameof(ObtenerPorId), new { id = proxy.Id },
                RespuestaDto<ProxyPoolDto>.Ok(proxy, "Proxy creado exitosamente"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(RespuestaDto<ProxyPoolDto>.Error(ex.Message));
        }
    }

    [HttpPost("importar")]
    public async Task<ActionResult<RespuestaDto<ProxyImportResultDto>>> Importar([FromBody] ProxyImportDto dto)
    {
        var resultado = await _proxyService.ImportarAsync(dto);
        return Ok(RespuestaDto<ProxyImportResultDto>.Ok(resultado,
            $"Importados: {resultado.Importados}, Duplicados: {resultado.Duplicados}, Errores: {resultado.Errores}"));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<RespuestaDto<ProxyPoolDto>>> Actualizar(int id, [FromBody] ProxyPoolActualizarDto dto)
    {
        try
        {
            var proxy = await _proxyService.ActualizarAsync(id, dto);
            return Ok(RespuestaDto<ProxyPoolDto>.Ok(proxy, "Proxy actualizado"));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(RespuestaDto<ProxyPoolDto>.Error(ex.Message));
        }
    }

    [HttpDelete("{id}")]
    public async Task<ActionResult<RespuestaDto<bool>>> Eliminar(int id)
    {
        try
        {
            await _proxyService.EliminarAsync(id);
            return Ok(RespuestaDto<bool>.Ok(true, "Proxy eliminado"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(RespuestaDto<bool>.Error(ex.Message));
        }
    }

    [HttpPost("{id}/validar")]
    public async Task<ActionResult<RespuestaDto<ProxyValidacionResultDto>>> Validar(int id)
    {
        try
        {
            var resultado = await _proxyService.ValidarAsync(id);
            return Ok(RespuestaDto<ProxyValidacionResultDto>.Ok(resultado,
                resultado.Exitoso ? "Proxy validado exitosamente" : "Fallo la validacion"));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(RespuestaDto<ProxyValidacionResultDto>.Error(ex.Message));
        }
    }

    [HttpPost("{id}/liberar")]
    public async Task<ActionResult<RespuestaDto<bool>>> Liberar(int id)
    {
        try
        {
            await _proxyService.LiberarAsync(id);
            return Ok(RespuestaDto<bool>.Ok(true, "Proxy liberado"));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(RespuestaDto<bool>.Error(ex.Message));
        }
    }
}
