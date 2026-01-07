namespace MVP.Core.DTOs.SuperAdmin;

public class WhatsAppSesionDto
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    public string TenantNombre { get; set; } = string.Empty;
    public string? Numero { get; set; }
    public string Estado { get; set; } = string.Empty;
    public int? ProxyId { get; set; }
    public string? ProxyUrl { get; set; }
    public string? Qrcode { get; set; }
    public DateTime? UltimaConexion { get; set; }
    public DateTime? UltimoMensaje { get; set; }
    public int MensajesEnviados { get; set; }
    public int MensajesRecibidos { get; set; }
    public DateTime FechaCreacion { get; set; }
}

public class WhatsAppEstadisticasDto
{
    public int TotalSesiones { get; set; }
    public int SesionesConectadas { get; set; }
    public int SesionesDesconectadas { get; set; }
    public int SesionesConError { get; set; }
    public int ProxiesDisponibles { get; set; }
    public int ProxiesEnUso { get; set; }
    public int MensajesTotalesHoy { get; set; }
    public int MensajesTotalesMes { get; set; }
}

public class WhatsAppRotarProxyDto
{
    public int? NuevoProxyId { get; set; } // Si es null, asigna uno disponible automaticamente
}
