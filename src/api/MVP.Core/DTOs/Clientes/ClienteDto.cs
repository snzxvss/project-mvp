namespace MVP.Core.DTOs.Clientes;

/// <summary>
/// DTO para mostrar un cliente
/// </summary>
public class ClienteDto
{
    public int Id { get; set; }
    public string? TipoDocumento { get; set; }
    public string? Documento { get; set; }
    public string Nombre { get; set; } = null!;
    public string? Telefono { get; set; }
    public string? Whatsapp { get; set; }
    public string? Email { get; set; }
    public string? Direccion { get; set; }
    public string TipoCliente { get; set; } = null!;
    public decimal LimiteCredito { get; set; }
    public decimal SaldoPendiente { get; set; }
    public bool Activo { get; set; }
    public DateTime FechaCreacion { get; set; }
    public DateTime? UltimaCompra { get; set; }
}

/// <summary>
/// DTO para crear un cliente
/// </summary>
public class ClienteCrearDto
{
    public string? TipoDocumento { get; set; }
    public string? Documento { get; set; }
    public string Nombre { get; set; } = null!;
    public string? Telefono { get; set; }
    public string? Whatsapp { get; set; }
    public string? Email { get; set; }
    public string? Direccion { get; set; }
    public string TipoCliente { get; set; } = "regular";
    public decimal LimiteCredito { get; set; } = 0;
}

/// <summary>
/// DTO para actualizar un cliente
/// </summary>
public class ClienteActualizarDto
{
    public string? TipoDocumento { get; set; }
    public string? Documento { get; set; }
    public string Nombre { get; set; } = null!;
    public string? Telefono { get; set; }
    public string? Whatsapp { get; set; }
    public string? Email { get; set; }
    public string? Direccion { get; set; }
    public string TipoCliente { get; set; } = null!;
    public decimal LimiteCredito { get; set; }
    public bool Activo { get; set; } = true;
}

/// <summary>
/// DTO para busqueda de clientes
/// </summary>
public class ClienteBusquedaDto
{
    public string? Busqueda { get; set; }
    public string? TipoCliente { get; set; }
    public bool? SoloActivos { get; set; }
}

/// <summary>
/// DTO simplificado para seleccion de cliente
/// </summary>
public class ClienteSelectDto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = null!;
    public string? Documento { get; set; }
    public string? Telefono { get; set; }
}
