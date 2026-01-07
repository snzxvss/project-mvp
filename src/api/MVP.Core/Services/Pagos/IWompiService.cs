using MVP.Core.DTOs.Wompi;

namespace MVP.Core.Services.Pagos;

/// <summary>
/// Servicio para integracion con Wompi
/// </summary>
public interface IWompiService
{
    /// <summary>
    /// Obtiene el token de aceptacion del merchant
    /// </summary>
    Task<string> ObtenerTokenAceptacion();

    /// <summary>
    /// Crea una transaccion en Wompi
    /// </summary>
    Task<WompiTransaccionResponse> CrearTransaccion(WompiCrearTransaccionRequest request);

    /// <summary>
    /// Consulta el estado de una transaccion
    /// </summary>
    Task<WompiTransaccionResponse> ConsultarTransaccion(string transaccionId);

    /// <summary>
    /// Tokeniza una tarjeta de credito
    /// </summary>
    Task<WompiTokenizarResponse> TokenizarTarjeta(WompiTokenizarTarjetaRequest request);

    /// <summary>
    /// Valida la firma de un webhook
    /// </summary>
    bool ValidarWebhookSignature(string payload, string checksum, List<string> properties, long timestamp);

    /// <summary>
    /// Genera los datos necesarios para el widget de checkout
    /// </summary>
    WompiCheckoutDto GenerarDatosCheckout(decimal monto, string referencia, string redirectUrl);

    /// <summary>
    /// Genera la firma de integridad para una transaccion
    /// </summary>
    string GenerarFirmaIntegridad(string referencia, long montoEnCentavos, string moneda);
}
