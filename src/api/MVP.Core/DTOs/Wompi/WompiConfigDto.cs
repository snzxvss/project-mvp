namespace MVP.Core.DTOs.Wompi;

/// <summary>
/// Configuracion de Wompi desde appsettings
/// </summary>
public class WompiConfig
{
    public string BaseUrl { get; set; } = string.Empty;
    public string PublicKey { get; set; } = string.Empty;
    public string PrivateKey { get; set; } = string.Empty;
    public string EventsSecret { get; set; } = string.Empty;
    public string IntegritySecret { get; set; } = string.Empty;
}
