namespace MVP.Core.DTOs.SuperAdmin;

public class TenantDetalleDto
{
    public int Id { get; set; }
    public string Codigo { get; set; } = string.Empty;
    public string Nombre { get; set; } = string.Empty;
    public string? Nit { get; set; }
    public string? Telefono { get; set; }
    public string? Email { get; set; }
    public string? Direccion { get; set; }
    public string? Logo { get; set; }
    public string Estado { get; set; } = string.Empty;
    public DateTime? UltimoAcceso { get; set; }
    public DateTime FechaCreacion { get; set; }

    // Suscripcion actual
    public SuscripcionDetalleDto? SuscripcionActual { get; set; }

    // Estadisticas
    public int TotalUsuarios { get; set; }
    public int TotalProductos { get; set; }
    public int TotalPedidos { get; set; }
    public int TotalClientes { get; set; }

    // WhatsApp
    public WhatsAppSesionResumenDto? WhatsAppSesion { get; set; }
}

public class SuscripcionDetalleDto
{
    public int Id { get; set; }
    public int PlanId { get; set; }
    public string PlanNombre { get; set; } = string.Empty;
    public decimal PrecioMensual { get; set; }
    public DateOnly FechaInicio { get; set; }
    public DateOnly? FechaFin { get; set; }
    public string Estado { get; set; } = string.Empty;
    public int? LimiteUsuarios { get; set; }
    public int? LimiteProductos { get; set; }
}

public class WhatsAppSesionResumenDto
{
    public int Id { get; set; }
    public string? Numero { get; set; }
    public string Estado { get; set; } = string.Empty;
    public DateTime? UltimaConexion { get; set; }
}
