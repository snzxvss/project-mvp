using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;

namespace MVP.Core.Services.SuperAdmin;

public interface ISuperAdminAuditService
{
    Task<PaginacionResultado<AuditLogDto>> ObtenerTodosAsync(AuditLogBusquedaDto filtros);
    Task<AuditLogDto?> ObtenerPorIdAsync(int id);
    Task<byte[]> ExportarAsync(AuditLogBusquedaDto filtros);
}
