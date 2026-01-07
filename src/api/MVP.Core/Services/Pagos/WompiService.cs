using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MVP.Core.DTOs.Wompi;

namespace MVP.Core.Services.Pagos;

/// <summary>
/// Implementacion del servicio Wompi
/// </summary>
public class WompiService : IWompiService
{
    private readonly HttpClient _httpClient;
    private readonly WompiConfig _config;
    private readonly ILogger<WompiService> _logger;

    public WompiService(
        HttpClient httpClient,
        IOptions<WompiConfig> config,
        ILogger<WompiService> logger)
    {
        _httpClient = httpClient;
        _config = config.Value;
        _logger = logger;

        _httpClient.BaseAddress = new Uri(_config.BaseUrl);
    }

    /// <inheritdoc />
    public async Task<string> ObtenerTokenAceptacion()
    {
        try
        {
            var response = await _httpClient.GetAsync($"/merchants/{_config.PublicKey}");
            response.EnsureSuccessStatusCode();

            var result = await response.Content.ReadFromJsonAsync<WompiAcceptanceTokenResponse>();
            return result?.Data?.PresignedAcceptance?.AcceptanceToken ?? string.Empty;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error obteniendo token de aceptacion de Wompi");
            throw;
        }
    }

    /// <inheritdoc />
    public async Task<WompiTransaccionResponse> CrearTransaccion(WompiCrearTransaccionRequest request)
    {
        try
        {
            _logger.LogInformation("Creando transaccion Wompi: {Reference}, Monto: {Amount}",
                request.Reference, request.AmountInCents);

            // Generar firma de integridad
            request.Signature = GenerarFirmaIntegridad(
                request.Reference,
                request.AmountInCents,
                request.Currency);

            var httpRequest = new HttpRequestMessage(HttpMethod.Post, "/transactions")
            {
                Content = JsonContent.Create(request)
            };
            httpRequest.Headers.Add("Authorization", $"Bearer {_config.PrivateKey}");

            var response = await _httpClient.SendAsync(httpRequest);
            var content = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("Error en Wompi: {StatusCode} - {Content}",
                    response.StatusCode, content);
                throw new Exception($"Error en Wompi: {content}");
            }

            var result = JsonSerializer.Deserialize<WompiTransaccionResponse>(content);
            _logger.LogInformation("Transaccion creada: {Id}, Estado: {Status}",
                result?.Data?.Id, result?.Data?.Status);

            return result ?? new WompiTransaccionResponse();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creando transaccion en Wompi");
            throw;
        }
    }

    /// <inheritdoc />
    public async Task<WompiTransaccionResponse> ConsultarTransaccion(string transaccionId)
    {
        try
        {
            var response = await _httpClient.GetAsync($"/transactions/{transaccionId}");
            response.EnsureSuccessStatusCode();

            var result = await response.Content.ReadFromJsonAsync<WompiTransaccionResponse>();
            return result ?? new WompiTransaccionResponse();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error consultando transaccion {TransaccionId}", transaccionId);
            throw;
        }
    }

    /// <inheritdoc />
    public async Task<WompiTokenizarResponse> TokenizarTarjeta(WompiTokenizarTarjetaRequest request)
    {
        try
        {
            var httpRequest = new HttpRequestMessage(HttpMethod.Post, "/tokens/cards")
            {
                Content = JsonContent.Create(request)
            };
            httpRequest.Headers.Add("Authorization", $"Bearer {_config.PublicKey}");

            var response = await _httpClient.SendAsync(httpRequest);
            response.EnsureSuccessStatusCode();

            var result = await response.Content.ReadFromJsonAsync<WompiTokenizarResponse>();
            return result ?? new WompiTokenizarResponse();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error tokenizando tarjeta en Wompi");
            throw;
        }
    }

    /// <inheritdoc />
    public bool ValidarWebhookSignature(string payload, string checksum, List<string> properties, long timestamp)
    {
        try
        {
            // Concatenar valores de las propiedades + timestamp + events_secret
            var jsonDoc = JsonDocument.Parse(payload);
            var values = new StringBuilder();

            foreach (var prop in properties)
            {
                var pathParts = prop.Split('.');
                var current = jsonDoc.RootElement;

                foreach (var part in pathParts)
                {
                    if (current.TryGetProperty(part, out var next))
                    {
                        current = next;
                    }
                }

                values.Append(current.ToString());
            }

            values.Append(timestamp);
            values.Append(_config.EventsSecret);

            // Calcular SHA256
            var hash = SHA256.HashData(Encoding.UTF8.GetBytes(values.ToString()));
            var calculatedChecksum = Convert.ToHexString(hash).ToLowerInvariant();

            var isValid = calculatedChecksum == checksum.ToLowerInvariant();

            if (!isValid)
            {
                _logger.LogWarning("Firma de webhook invalida. Esperado: {Expected}, Calculado: {Calculated}",
                    checksum, calculatedChecksum);
            }

            return isValid;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error validando firma de webhook");
            return false;
        }
    }

    /// <inheritdoc />
    public WompiCheckoutDto GenerarDatosCheckout(decimal monto, string referencia, string redirectUrl)
    {
        var montoEnCentavos = (long)(monto * 100);

        return new WompiCheckoutDto
        {
            PublicKey = _config.PublicKey,
            AmountInCents = montoEnCentavos,
            Reference = referencia,
            Currency = "COP",
            RedirectUrl = redirectUrl,
            Signature = GenerarFirmaIntegridad(referencia, montoEnCentavos, "COP")
        };
    }

    /// <inheritdoc />
    public string GenerarFirmaIntegridad(string referencia, long montoEnCentavos, string moneda)
    {
        // Formato: referencia + monto_en_centavos + moneda + integrity_secret
        var concatenado = $"{referencia}{montoEnCentavos}{moneda}{_config.IntegritySecret}";
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(concatenado));
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}
