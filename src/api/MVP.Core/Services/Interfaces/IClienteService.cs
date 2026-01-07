using MVP.Core.DTOs.Clientes;
using MVP.Core.DTOs.Common;

namespace MVP.Core.Services.Interfaces;

public interface IClienteService
{
    Task<PaginacionResultado<ClienteDto>> ObtenerTodosAsync(ClienteBusquedaDto filtros, PaginacionParametros paginacion);
    Task<ClienteDto?> ObtenerPorIdAsync(int id);
    Task<ClienteDto?> ObtenerPorDocumentoAsync(string documento);
    Task<ClienteDto> CrearAsync(ClienteCrearDto dto);
    Task<ClienteDto> ActualizarAsync(int id, ClienteActualizarDto dto);
    Task<bool> EliminarAsync(int id);
    Task<List<ClienteSelectDto>> BuscarAsync(string termino, int limite = 10);
}
