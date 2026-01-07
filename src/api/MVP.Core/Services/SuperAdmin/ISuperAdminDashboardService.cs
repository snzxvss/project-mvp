using MVP.Core.DTOs.SuperAdmin;

namespace MVP.Core.Services.SuperAdmin;

public interface ISuperAdminDashboardService
{
    Task<DashboardDto> ObtenerDashboardAsync();
    Task<TendenciasDto> ObtenerTendenciasAsync(int dias = 30);
    Task<List<ActividadRecienteDto>> ObtenerActividadRecienteAsync(int limite = 20);
}
