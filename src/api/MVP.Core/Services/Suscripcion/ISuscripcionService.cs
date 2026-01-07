using MVP.Core.DTOs.Suscripcion;

namespace MVP.Core.Services.Suscripcion;

/// <summary>
/// Servicio para manejo de suscripciones de tenants
/// </summary>
public interface ISuscripcionService
{
    /// <summary>
    /// Obtiene la suscripcion actual del tenant
    /// </summary>
    Task<SuscripcionActualDto> ObtenerSuscripcionActual(int tenantId);

    /// <summary>
    /// Obtiene todos los planes disponibles con info de si es upgrade/downgrade
    /// </summary>
    Task<PlanesDisponiblesDto> ObtenerPlanesDisponibles(int tenantId);

    /// <summary>
    /// Inicia el proceso de cambio de plan
    /// </summary>
    Task<CambiarPlanResponseDto> IniciarCambioPlan(int tenantId, CambiarPlanRequestDto request);

    /// <summary>
    /// Obtiene un resumen del cambio de plan propuesto
    /// </summary>
    Task<ResumenCambioDto> ObtenerResumenCambio(int tenantId, int nuevoPlanId, string periodoFacturacion);

    /// <summary>
    /// Confirma el cambio de plan despues del pago exitoso
    /// </summary>
    Task<ConfirmarCambioResponseDto> ConfirmarCambioPlan(int tenantId, ConfirmarCambioRequestDto request);

    /// <summary>
    /// Procesa un webhook de pago de Wompi
    /// </summary>
    Task<bool> ProcesarWebhookPago(string transaccionId, string estado, string referencia);

    /// <summary>
    /// Genera una referencia unica para una transaccion
    /// </summary>
    string GenerarReferenciaTransaccion(int tenantId, int planId);
}
