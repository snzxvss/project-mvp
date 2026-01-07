namespace MVP.Core.DTOs.Tenants;

/// <summary>
/// DTO para mostrar un tenant
/// </summary>
public class TenantDto
{
    public int Id { get; set; }
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? NIT { get; set; }
    public string? Direccion { get; set; }
    public string? Telefono { get; set; }
    public string? Email { get; set; }
    public string? LogoUrl { get; set; }
    public bool Activo { get; set; }
    public DateTime FechaCreacion { get; set; }

    // Datos de suscripcion
    public string? PlanActual { get; set; }
    public DateTime? FechaVencimiento { get; set; }
    public string? EstadoSuscripcion { get; set; }
}

/// <summary>
/// DTO para configuracion del tenant
/// </summary>
public class TenantConfiguracionDto
{
    public int TenantId { get; set; }
    public string Clave { get; set; } = null!;
    public string? Valor { get; set; }
}

/// <summary>
/// DTO para actualizar configuracion
/// </summary>
public class TenantConfiguracionActualizarDto
{
    public Dictionary<string, string?> Configuraciones { get; set; } = new();
}

/// <summary>
/// DTO para modulos habilitados del tenant
/// </summary>
public class TenantModuloDto
{
    public int ModuloId { get; set; }
    public string ModuloNombre { get; set; } = null!;
    public string ModuloCodigo { get; set; } = null!;
    public bool Habilitado { get; set; }
}
