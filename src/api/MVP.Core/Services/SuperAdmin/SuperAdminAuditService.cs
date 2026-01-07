using System.Text;
using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Data;

namespace MVP.Core.Services.SuperAdmin;

public class SuperAdminAuditService : ISuperAdminAuditService
{
    private readonly MVPContext _context;

    public SuperAdminAuditService(MVPContext context)
    {
        _context = context;
    }

    public async Task<PaginacionResultado<AuditLogDto>> ObtenerTodosAsync(AuditLogBusquedaDto filtros)
    {
        var query = _context.AuditLogs
            .AsNoTracking()
            .Include(a => a.Tenant)
            .Include(a => a.Usuario)
            .AsQueryable();

        if (filtros.TenantId.HasValue)
            query = query.Where(a => a.TenantId == filtros.TenantId.Value);

        if (filtros.UsuarioId.HasValue)
            query = query.Where(a => a.UsuarioId == filtros.UsuarioId.Value);

        if (!string.IsNullOrEmpty(filtros.Tabla))
            query = query.Where(a => a.Tabla == filtros.Tabla);

        if (!string.IsNullOrEmpty(filtros.Accion))
            query = query.Where(a => a.Accion == filtros.Accion);

        if (filtros.FechaDesde.HasValue)
            query = query.Where(a => a.CreadoEn >= filtros.FechaDesde.Value);

        if (filtros.FechaHasta.HasValue)
            query = query.Where(a => a.CreadoEn <= filtros.FechaHasta.Value);

        var totalItems = await query.CountAsync();

        var logs = await query
            .OrderByDescending(a => a.CreadoEn)
            .Skip((filtros.PageNumber - 1) * filtros.PageSize)
            .Take(filtros.PageSize)
            .Select(a => new AuditLogDto
            {
                Id = (int)a.Id,
                Tabla = a.Tabla,
                RegistroId = a.RegistroId,
                Accion = a.Accion,
                ValoresAnteriores = a.ValoresAnteriores,
                ValoresNuevos = a.ValoresNuevos,
                TenantId = a.TenantId,
                TenantNombre = a.Tenant != null ? a.Tenant.Nombre : null,
                UsuarioId = a.UsuarioId,
                UsuarioNombre = a.Usuario != null ? a.Usuario.Nombre : null,
                Ip = a.Ip,
                Fecha = a.CreadoEn ?? DateTime.MinValue
            })
            .ToListAsync();

        return new PaginacionResultado<AuditLogDto>
        {
            Items = logs,
            PageNumber = filtros.PageNumber,
            PageSize = filtros.PageSize,
            TotalCount = totalItems
        };
    }

    public async Task<AuditLogDto?> ObtenerPorIdAsync(int id)
    {
        return await _context.AuditLogs
            .AsNoTracking()
            .Include(a => a.Tenant)
            .Include(a => a.Usuario)
            .Where(a => a.Id == id)
            .Select(a => new AuditLogDto
            {
                Id = (int)a.Id,
                Tabla = a.Tabla,
                RegistroId = a.RegistroId,
                Accion = a.Accion,
                ValoresAnteriores = a.ValoresAnteriores,
                ValoresNuevos = a.ValoresNuevos,
                TenantId = a.TenantId,
                TenantNombre = a.Tenant != null ? a.Tenant.Nombre : null,
                UsuarioId = a.UsuarioId,
                UsuarioNombre = a.Usuario != null ? a.Usuario.Nombre : null,
                Ip = a.Ip,
                Fecha = a.CreadoEn ?? DateTime.MinValue
            })
            .FirstOrDefaultAsync();
    }

    public async Task<byte[]> ExportarAsync(AuditLogBusquedaDto filtros)
    {
        var exportFiltros = new AuditLogBusquedaDto
        {
            TenantId = filtros.TenantId,
            UsuarioId = filtros.UsuarioId,
            Tabla = filtros.Tabla,
            Accion = filtros.Accion,
            FechaDesde = filtros.FechaDesde,
            FechaHasta = filtros.FechaHasta,
            PageNumber = 1,
            PageSize = 50000
        };

        var resultado = await ObtenerTodosAsync(exportFiltros);

        var sb = new StringBuilder();
        sb.AppendLine("ID,Tabla,RegistroId,Accion,Tenant,Usuario,IP,Fecha");

        foreach (var log in resultado.Items)
        {
            sb.AppendLine($"{log.Id},{EscapeCsv(log.Tabla)},{log.RegistroId},{log.Accion},{EscapeCsv(log.TenantNombre)},{EscapeCsv(log.UsuarioNombre)},{log.Ip},{log.Fecha:yyyy-MM-dd HH:mm:ss}");
        }

        return Encoding.UTF8.GetBytes(sb.ToString());
    }

    private static string EscapeCsv(string? value)
    {
        if (string.IsNullOrEmpty(value)) return "";
        if (value.Contains(',') || value.Contains('"') || value.Contains('\n'))
        {
            return $"\"{value.Replace("\"", "\"\"")}\"";
        }
        return value;
    }
}
