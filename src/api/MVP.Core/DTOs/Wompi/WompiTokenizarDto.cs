using System.Text.Json.Serialization;

namespace MVP.Core.DTOs.Wompi;

/// <summary>
/// Request para tokenizar tarjeta de credito
/// </summary>
public class WompiTokenizarTarjetaRequest
{
    [JsonPropertyName("number")]
    public string Number { get; set; } = string.Empty;

    [JsonPropertyName("cvc")]
    public string Cvc { get; set; } = string.Empty;

    [JsonPropertyName("exp_month")]
    public string ExpMonth { get; set; } = string.Empty;

    [JsonPropertyName("exp_year")]
    public string ExpYear { get; set; } = string.Empty;

    [JsonPropertyName("card_holder")]
    public string CardHolder { get; set; } = string.Empty;
}

/// <summary>
/// Respuesta de tokenizacion
/// </summary>
public class WompiTokenizarResponse
{
    [JsonPropertyName("status")]
    public string Status { get; set; } = string.Empty;

    [JsonPropertyName("data")]
    public WompiTokenData? Data { get; set; }
}

/// <summary>
/// Datos del token generado
/// </summary>
public class WompiTokenData
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; }

    [JsonPropertyName("brand")]
    public string Brand { get; set; } = string.Empty;

    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("last_four")]
    public string LastFour { get; set; } = string.Empty;

    [JsonPropertyName("bin")]
    public string Bin { get; set; } = string.Empty;

    [JsonPropertyName("exp_year")]
    public string ExpYear { get; set; } = string.Empty;

    [JsonPropertyName("exp_month")]
    public string ExpMonth { get; set; } = string.Empty;

    [JsonPropertyName("card_holder")]
    public string CardHolder { get; set; } = string.Empty;

    [JsonPropertyName("expires_at")]
    public DateTime ExpiresAt { get; set; }
}

/// <summary>
/// DTO para iniciar checkout desde frontend
/// </summary>
public class WompiCheckoutDto
{
    /// <summary>
    /// Llave publica para el widget
    /// </summary>
    [JsonPropertyName("publicKey")]
    public string PublicKey { get; set; } = string.Empty;

    /// <summary>
    /// Monto en centavos
    /// </summary>
    [JsonPropertyName("amountInCents")]
    public long AmountInCents { get; set; }

    /// <summary>
    /// Referencia unica
    /// </summary>
    [JsonPropertyName("reference")]
    public string Reference { get; set; } = string.Empty;

    /// <summary>
    /// Moneda
    /// </summary>
    [JsonPropertyName("currency")]
    public string Currency { get; set; } = "COP";

    /// <summary>
    /// URL de redireccion despues del pago
    /// </summary>
    [JsonPropertyName("redirectUrl")]
    public string RedirectUrl { get; set; } = string.Empty;

    /// <summary>
    /// Firma de integridad
    /// </summary>
    [JsonPropertyName("signature")]
    public string Signature { get; set; } = string.Empty;
}
