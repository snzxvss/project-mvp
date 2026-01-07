using System.Text.Json.Serialization;

namespace MVP.Core.DTOs.Wompi;

/// <summary>
/// Request para crear una transaccion en Wompi
/// </summary>
public class WompiCrearTransaccionRequest
{
    /// <summary>
    /// Token de aceptacion de terminos (obtenido del merchant)
    /// </summary>
    [JsonPropertyName("acceptance_token")]
    public string AcceptanceToken { get; set; } = string.Empty;

    /// <summary>
    /// Monto en centavos (COP * 100)
    /// </summary>
    [JsonPropertyName("amount_in_cents")]
    public long AmountInCents { get; set; }

    /// <summary>
    /// Moneda (COP)
    /// </summary>
    [JsonPropertyName("currency")]
    public string Currency { get; set; } = "COP";

    /// <summary>
    /// Email del cliente
    /// </summary>
    [JsonPropertyName("customer_email")]
    public string CustomerEmail { get; set; } = string.Empty;

    /// <summary>
    /// Referencia unica de la transaccion
    /// </summary>
    [JsonPropertyName("reference")]
    public string Reference { get; set; } = string.Empty;

    /// <summary>
    /// Metodo de pago (CARD, NEQUI, PSE, BANCOLOMBIA_TRANSFER)
    /// </summary>
    [JsonPropertyName("payment_method")]
    public WompiPaymentMethod PaymentMethod { get; set; } = new();

    /// <summary>
    /// Firma de integridad (SHA256)
    /// </summary>
    [JsonPropertyName("signature")]
    public string? Signature { get; set; }
}

/// <summary>
/// Metodo de pago para transaccion
/// </summary>
public class WompiPaymentMethod
{
    [JsonPropertyName("type")]
    public string Type { get; set; } = "CARD";

    [JsonPropertyName("token")]
    public string Token { get; set; } = string.Empty;

    [JsonPropertyName("installments")]
    public int Installments { get; set; } = 1;
}

/// <summary>
/// Respuesta de transaccion de Wompi
/// </summary>
public class WompiTransaccionResponse
{
    [JsonPropertyName("data")]
    public WompiTransaccionData? Data { get; set; }
}

/// <summary>
/// Datos de la transaccion
/// </summary>
public class WompiTransaccionData
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; }

    [JsonPropertyName("finalized_at")]
    public DateTime? FinalizedAt { get; set; }

    [JsonPropertyName("amount_in_cents")]
    public long AmountInCents { get; set; }

    [JsonPropertyName("reference")]
    public string Reference { get; set; } = string.Empty;

    [JsonPropertyName("customer_email")]
    public string CustomerEmail { get; set; } = string.Empty;

    [JsonPropertyName("currency")]
    public string Currency { get; set; } = string.Empty;

    [JsonPropertyName("payment_method_type")]
    public string PaymentMethodType { get; set; } = string.Empty;

    [JsonPropertyName("payment_method")]
    public WompiPaymentMethodInfo? PaymentMethod { get; set; }

    /// <summary>
    /// Estado: PENDING, APPROVED, DECLINED, VOIDED, ERROR
    /// </summary>
    [JsonPropertyName("status")]
    public string Status { get; set; } = string.Empty;

    [JsonPropertyName("status_message")]
    public string? StatusMessage { get; set; }

    [JsonPropertyName("merchant")]
    public WompiMerchantInfo? Merchant { get; set; }
}

/// <summary>
/// Info del metodo de pago usado
/// </summary>
public class WompiPaymentMethodInfo
{
    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;

    [JsonPropertyName("extra")]
    public WompiPaymentExtra? Extra { get; set; }
}

/// <summary>
/// Datos extra del metodo de pago
/// </summary>
public class WompiPaymentExtra
{
    [JsonPropertyName("bin")]
    public string? Bin { get; set; }

    [JsonPropertyName("name")]
    public string? Name { get; set; }

    [JsonPropertyName("brand")]
    public string? Brand { get; set; }

    [JsonPropertyName("exp_year")]
    public string? ExpYear { get; set; }

    [JsonPropertyName("exp_month")]
    public string? ExpMonth { get; set; }

    [JsonPropertyName("last_four")]
    public string? LastFour { get; set; }

    [JsonPropertyName("card_holder")]
    public string? CardHolder { get; set; }
}

/// <summary>
/// Info del merchant
/// </summary>
public class WompiMerchantInfo
{
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("legal_name")]
    public string LegalName { get; set; } = string.Empty;

    [JsonPropertyName("contact_name")]
    public string ContactName { get; set; } = string.Empty;

    [JsonPropertyName("phone_number")]
    public string PhoneNumber { get; set; } = string.Empty;

    [JsonPropertyName("legal_id")]
    public string LegalId { get; set; } = string.Empty;

    [JsonPropertyName("legal_id_type")]
    public string LegalIdType { get; set; } = string.Empty;

    [JsonPropertyName("public_key")]
    public string PublicKey { get; set; } = string.Empty;
}

/// <summary>
/// Respuesta del token de aceptacion
/// </summary>
public class WompiAcceptanceTokenResponse
{
    [JsonPropertyName("data")]
    public WompiMerchantData? Data { get; set; }
}

/// <summary>
/// Datos del merchant con presigned acceptance
/// </summary>
public class WompiMerchantData
{
    [JsonPropertyName("presigned_acceptance")]
    public WompiPresignedAcceptance? PresignedAcceptance { get; set; }
}

/// <summary>
/// Token de aceptacion pre-firmado
/// </summary>
public class WompiPresignedAcceptance
{
    [JsonPropertyName("acceptance_token")]
    public string AcceptanceToken { get; set; } = string.Empty;

    [JsonPropertyName("permalink")]
    public string Permalink { get; set; } = string.Empty;

    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;
}
