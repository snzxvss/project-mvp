namespace MVP.Core.DTOs.SuperAdmin;

public class AuditLogDto
{
    public int Id { get; set; }
    public string Tabla { get; set; } = string.Empty;
    public string? RegistroId { get; set; }
    public string Accion { get; set; } = string.Empty;
    public string? ValoresAnteriores { get; set; }
    public string? ValoresNuevos { get; set; }
    public int? TenantId { get; set; }
    public string? TenantNombre { get; set; }
    public int? UsuarioId { get; set; }
    public string? UsuarioNombre { get; set; }
    public string? Ip { get; set; }
    public DateTime Fecha { get; set; }
}

public class AuditLogBusquedaDto
{
    public int? TenantId { get; set; }
    public int? UsuarioId { get; set; }
    public string? Tabla { get; set; }
    public string? Accion { get; set; }
    public DateTime? FechaDesde { get; set; }
    public DateTime? FechaHasta { get; set; }
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 50;
}
