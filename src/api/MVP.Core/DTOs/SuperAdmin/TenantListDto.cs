namespace MVP.Core.DTOs.SuperAdmin;

public class TenantListDto
{
    public int Id { get; set; }
    public string Codigo { get; set; } = string.Empty;
    public string Nombre { get; set; } = string.Empty;
    public string? Nit { get; set; }
    public string Estado { get; set; } = string.Empty;
    public string? PlanActual { get; set; }
    public int TotalUsuarios { get; set; }
    public DateTime? UltimoAcceso { get; set; }
    public DateTime FechaCreacion { get; set; }
}
