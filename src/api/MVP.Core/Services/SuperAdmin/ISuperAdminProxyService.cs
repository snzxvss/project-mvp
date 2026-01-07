using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;

namespace MVP.Core.Services.SuperAdmin;

public interface ISuperAdminProxyService
{
    Task<PaginacionResultado<ProxyPoolDto>> ObtenerTodosAsync(int pageNumber = 1, int pageSize = 20, string? estado = null);
    Task<ProxyPoolDto?> ObtenerPorIdAsync(int id);
    Task<ProxyPoolDto> CrearAsync(ProxyPoolCrearDto dto);
    Task<ProxyPoolDto> ActualizarAsync(int id, ProxyPoolActualizarDto dto);
    Task EliminarAsync(int id);
    Task<ProxyImportResultDto> ImportarAsync(ProxyImportDto dto);
    Task<ProxyValidacionResultDto> ValidarAsync(int id);
    Task LiberarAsync(int id);
}
