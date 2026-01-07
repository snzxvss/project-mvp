namespace MVP.Core.DTOs.SuperAdmin;

/// <summary>
/// DTO para la configuracion de Bright Data
/// </summary>
public class BrightDataConfigDto
{
    public string? CustomerId { get; set; }
    public string? Zone { get; set; }
    public string? ApiKey { get; set; }
    public string? ProxyPassword { get; set; }
    public string? DefaultCountry { get; set; }
    public bool IsConfigured { get; set; }
}

/// <summary>
/// DTO para actualizar credenciales de Bright Data
/// </summary>
public class BrightDataConfigUpdateDto
{
    public string? CustomerId { get; set; }
    public string? Zone { get; set; }
    public string? ApiKey { get; set; }
    public string? ProxyPassword { get; set; }
    public string? DefaultCountry { get; set; }
}

/// <summary>
/// DTO para IP de allowlist
/// </summary>
public class BrightDataAllowlistDto
{
    public List<BrightDataIpDto> Ips { get; set; } = new();
}

public class BrightDataIpDto
{
    public string Ip { get; set; } = string.Empty;
    public DateTime? AgregadoEn { get; set; }
}

/// <summary>
/// DTO para agregar IP a allowlist
/// </summary>
public class BrightDataAddIpDto
{
    public string Ip { get; set; } = string.Empty;
}

/// <summary>
/// DTO para resultado de prueba de conexion
/// </summary>
public class BrightDataTestResultDto
{
    public bool Exitoso { get; set; }
    public string Mensaje { get; set; } = string.Empty;
    public string? IpPublica { get; set; }
    public int? TiempoRespuestaMs { get; set; }
}
