using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;

namespace MVP.Core.Services.SuperAdmin;

public interface ISuperAdminSesionService
{
    Task<PaginacionResultado<WhatsAppSesionDto>> ObtenerTodosAsync(int pageNumber = 1, int pageSize = 20, string? estado = null);
    Task<WhatsAppSesionDto?> ObtenerPorIdAsync(int id);
    Task<WhatsAppEstadisticasDto> ObtenerEstadisticasAsync();
    Task DesconectarAsync(int id);
    Task<WhatsAppSesionDto> RotarProxyAsync(int id, WhatsAppRotarProxyDto dto);
}
