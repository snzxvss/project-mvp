namespace MVP.Core.DTOs.Configuracion;

/// <summary>
/// DTO para datos de la empresa/tenant
/// </summary>
public class EmpresaDto
{
    public int Id { get; set; }
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Nit { get; set; }
    public string? Telefono { get; set; }
    public string? Email { get; set; }
    public string? Direccion { get; set; }
    public string? Logo { get; set; }
}

/// <summary>
/// DTO para actualizar datos de la empresa
/// </summary>
public class EmpresaActualizarDto
{
    public string Nombre { get; set; } = null!;
    public string? Nit { get; set; }
    public string? Telefono { get; set; }
    public string? Email { get; set; }
    public string? Direccion { get; set; }
}

/// <summary>
/// DTO para preferencias del sistema
/// </summary>
public class PreferenciasDto
{
    public string Moneda { get; set; } = "COP";
    public string FormatoFecha { get; set; } = "dd/MM/yyyy";
    public string ZonaHoraria { get; set; } = "America/Bogota";
    public int DiasVencimientoPedido { get; set; } = 30;
    public bool NotificacionesEmail { get; set; } = true;
    public bool AlertasStockBajo { get; set; } = true;
}
