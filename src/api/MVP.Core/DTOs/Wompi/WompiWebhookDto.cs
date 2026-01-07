using System.Text.Json.Serialization;

namespace MVP.Core.DTOs.Wompi;

/// <summary>
/// Payload del webhook de Wompi
/// </summary>
public class WompiWebhookPayload
{
    [JsonPropertyName("event")]
    public string Event { get; set; } = string.Empty;

    [JsonPropertyName("data")]
    public WompiWebhookData? Data { get; set; }

    [JsonPropertyName("sent_at")]
    public DateTime SentAt { get; set; }

    [JsonPropertyName("timestamp")]
    public long Timestamp { get; set; }

    [JsonPropertyName("signature")]
    public WompiWebhookSignature? Signature { get; set; }

    [JsonPropertyName("environment")]
    public string Environment { get; set; } = string.Empty;
}

/// <summary>
/// Datos del evento webhook
/// </summary>
public class WompiWebhookData
{
    [JsonPropertyName("transaction")]
    public WompiTransaccionData? Transaction { get; set; }
}

/// <summary>
/// Firma del webhook para validacion
/// </summary>
public class WompiWebhookSignature
{
    /// <summary>
    /// Propiedades usadas para generar el checksum
    /// </summary>
    [JsonPropertyName("properties")]
    public List<string> Properties { get; set; } = new();

    /// <summary>
    /// Checksum SHA256 para validar autenticidad
    /// </summary>
    [JsonPropertyName("checksum")]
    public string Checksum { get; set; } = string.Empty;
}

/// <summary>
/// Estados posibles de transaccion Wompi
/// </summary>
public static class WompiEstados
{
    public const string PENDING = "PENDING";
    public const string APPROVED = "APPROVED";
    public const string DECLINED = "DECLINED";
    public const string VOIDED = "VOIDED";
    public const string ERROR = "ERROR";
}

/// <summary>
/// Tipos de evento webhook
/// </summary>
public static class WompiEventos
{
    public const string TRANSACTION_UPDATED = "transaction.updated";
    public const string NEQUI_TOKEN_UPDATED = "nequi_token.updated";
}
