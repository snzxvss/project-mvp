using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using MVP.Core.DTOs.Wompi;
using MVP.Core.Services.Pagos;
using MVP.Core.Services.Suscripcion;

namespace MVP.API.Controllers;

/// <summary>
/// Controller para recibir webhooks de servicios externos
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class WebhooksController : ControllerBase
{
    private readonly IWompiService _wompiService;
    private readonly ISuscripcionService _suscripcionService;
    private readonly ILogger<WebhooksController> _logger;

    public WebhooksController(
        IWompiService wompiService,
        ISuscripcionService suscripcionService,
        ILogger<WebhooksController> logger)
    {
        _wompiService = wompiService;
        _suscripcionService = suscripcionService;
        _logger = logger;
    }

    /// <summary>
    /// Recibe eventos de pago de Wompi
    /// </summary>
    /// <remarks>
    /// Este endpoint es llamado por Wompi cuando hay cambios en el estado de una transaccion.
    /// No requiere autenticacion pero valida la firma del webhook.
    /// </remarks>
    [HttpPost("wompi")]
    public async Task<IActionResult> RecibirWebhookWompi()
    {
        try
        {
            // Leer el body raw para validar firma
            using var reader = new StreamReader(Request.Body);
            var payload = await reader.ReadToEndAsync();

            _logger.LogInformation("Webhook Wompi recibido: {Payload}", payload);

            // Deserializar el payload
            var webhookData = JsonSerializer.Deserialize<WompiWebhookPayload>(payload, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (webhookData == null)
            {
                _logger.LogWarning("Payload de webhook vacio o invalido");
                return BadRequest("Payload invalido");
            }

            // Validar firma si existe
            if (webhookData.Signature != null)
            {
                var isValid = _wompiService.ValidarWebhookSignature(
                    payload,
                    webhookData.Signature.Checksum,
                    webhookData.Signature.Properties,
                    webhookData.Timestamp);

                if (!isValid)
                {
                    _logger.LogWarning("Firma de webhook invalida");
                    return Unauthorized("Firma invalida");
                }
            }

            // Solo procesar eventos de transaccion
            if (webhookData.Event != "transaction.updated")
            {
                _logger.LogInformation("Evento ignorado: {Event}", webhookData.Event);
                return Ok();
            }

            var transaccion = webhookData.Data?.Transaction;
            if (transaccion == null)
            {
                _logger.LogWarning("Transaccion no encontrada en webhook");
                return Ok();
            }

            _logger.LogInformation(
                "Procesando transaccion {TransaccionId}: Estado={Estado}, Referencia={Referencia}",
                transaccion.Id,
                transaccion.Status,
                transaccion.Reference);

            // Procesar el pago
            var procesado = await _suscripcionService.ProcesarWebhookPago(
                transaccion.Id,
                transaccion.Status,
                transaccion.Reference);

            if (procesado)
            {
                _logger.LogInformation("Pago procesado exitosamente: {TransaccionId}", transaccion.Id);
            }
            else
            {
                _logger.LogWarning("No se pudo procesar el pago: {TransaccionId}", transaccion.Id);
            }

            // Siempre devolver 200 para que Wompi no reintente
            return Ok();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error procesando webhook de Wompi");
            // Devolver 200 para evitar reintentos en errores de negocio
            // Los errores reales de infraestructura si deberian devolver 500
            return Ok();
        }
    }

    /// <summary>
    /// Endpoint de prueba para verificar conectividad del webhook
    /// </summary>
    [HttpGet("wompi/test")]
    public IActionResult TestWebhook()
    {
        return Ok(new { status = "ok", timestamp = DateTime.UtcNow });
    }
}
