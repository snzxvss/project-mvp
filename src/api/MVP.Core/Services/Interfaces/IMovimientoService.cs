using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Movimientos;

namespace MVP.Core.Services.Interfaces;

public interface IMovimientoService
{
    Task<PaginacionResultado<MovimientoDto>> ObtenerTodosAsync(MovimientoBusquedaDto filtros, PaginacionParametros paginacion);
    Task<MovimientoDto?> ObtenerPorIdAsync(int id);
    Task<MovimientoDto> RegistrarEntradaAsync(MovimientoEntradaDto dto, int usuarioId);
    Task<MovimientoDto> RegistrarSalidaAsync(MovimientoSalidaDto dto, int usuarioId);
    Task<MovimientoDto> RegistrarAjusteAsync(MovimientoAjusteDto dto, int usuarioId);
    Task<List<MovimientoDto>> ObtenerPorProductoAsync(int productoId, int limite = 20);
}
