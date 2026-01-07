using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;

namespace MVP.Core.Services.SuperAdmin;

public interface ISuperAdminTenantService
{
    Task<PaginacionResultado<TenantListDto>> ObtenerTodosAsync(int pageNumber = 1, int pageSize = 20, string? busqueda = null, string? estado = null);
    Task<TenantDetalleDto?> ObtenerPorIdAsync(int id);
    Task<TenantDetalleDto> CrearAsync(TenantCrearDto dto);
    Task<TenantDetalleDto> ActualizarAsync(int id, TenantActualizarDto dto);
    Task<TenantDetalleDto> CambiarEstadoAsync(int id, TenantCambiarEstadoDto dto);
    Task<string> ImpersonarAsync(int tenantId);
}
