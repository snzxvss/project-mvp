using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;

namespace MVP.Core.Services.SuperAdmin;

public interface ISuperAdminPagoService
{
    Task<PaginacionResultado<PagoListDto>> ObtenerTodosAsync(PagoBusquedaDto filtros);
    Task<PagoListDto?> ObtenerPorIdAsync(int id);
    Task<PagoResumenDto> ObtenerResumenAsync(DateTime? fechaDesde = null, DateTime? fechaHasta = null);
    Task<byte[]> ExportarAsync(PagoBusquedaDto filtros);
}
