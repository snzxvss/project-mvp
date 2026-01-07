using MVP.Core.DTOs.SuperAdmin;

namespace MVP.Core.Services.SuperAdmin;

public interface ISuperAdminPlanService
{
    Task<List<PlanListDto>> ObtenerTodosAsync();
    Task<PlanListDto?> ObtenerPorIdAsync(int id);
    Task<PlanListDto> CrearAsync(PlanCrearDto dto);
    Task<PlanListDto> ActualizarAsync(int id, PlanActualizarDto dto);
    Task<PlanListDto> ActualizarModulosAsync(int id, PlanModulosDto dto);
}
