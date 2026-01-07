using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Pedidos;

namespace MVP.Core.Services.Interfaces;

public interface IPedidoService
{
    Task<PaginacionResultado<PedidoListadoDto>> ObtenerTodosAsync(PedidoBusquedaDto filtros, PaginacionParametros paginacion);
    Task<PedidoDto?> ObtenerPorIdAsync(int id);
    Task<PedidoDto?> ObtenerPorNumeroAsync(string numeroPedido);
    Task<PedidoDto> CrearAsync(PedidoCrearDto dto, int usuarioId);
    Task<PedidoDto> CambiarEstadoAsync(int id, PedidoCambiarEstadoDto dto, int usuarioId);
    Task<bool> CancelarAsync(int id, string? motivo);
    Task<List<PedidoListadoDto>> ObtenerPendientesAsync();
    Task<List<PedidoListadoDto>> ObtenerPorClienteAsync(int clienteId, int limite = 10);
}
