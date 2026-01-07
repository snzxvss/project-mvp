using MVP.Core.DTOs.Wompi;

namespace MVP.Core.DTOs.Suscripcion;

/// <summary>
/// Request para cambiar de plan (upgrade o downgrade)
/// </summary>
public class CambiarPlanRequestDto
{
    /// <summary>
    /// ID del nuevo plan
    /// </summary>
    public int NuevoPlanId { get; set; }

    /// <summary>
    /// Periodo de facturacion: "mensual" o "anual"
    /// </summary>
    public string PeriodoFacturacion { get; set; } = "mensual";
}

/// <summary>
/// Respuesta al solicitar cambio de plan
/// </summary>
public class CambiarPlanResponseDto
{
    /// <summary>
    /// Tipo de operacion: "upgrade", "downgrade", "cambio_periodo"
    /// </summary>
    public string TipoOperacion { get; set; } = string.Empty;

    /// <summary>
    /// Si requiere pago inmediato
    /// </summary>
    public bool RequierePago { get; set; }

    /// <summary>
    /// Monto a pagar (si aplica)
    /// </summary>
    public decimal? MontoAPagar { get; set; }

    /// <summary>
    /// Descripcion del cargo
    /// </summary>
    public string? DescripcionCargo { get; set; }

    /// <summary>
    /// Si el cambio es diferido al proximo ciclo
    /// </summary>
    public bool CambioDiferido { get; set; }

    /// <summary>
    /// Fecha en que aplica el cambio
    /// </summary>
    public DateTime FechaEfectiva { get; set; }

    /// <summary>
    /// Datos para el widget de Wompi (si requiere pago)
    /// </summary>
    public WompiCheckoutDto? DatosCheckout { get; set; }

    /// <summary>
    /// Referencia de la transaccion (para tracking)
    /// </summary>
    public string? ReferenciaTransaccion { get; set; }

    /// <summary>
    /// Mensaje informativo
    /// </summary>
    public string Mensaje { get; set; } = string.Empty;

    /// <summary>
    /// Advertencias (ej: excede limites del nuevo plan)
    /// </summary>
    public List<string> Advertencias { get; set; } = new();
}

/// <summary>
/// Request para confirmar cambio de plan despues del pago
/// </summary>
public class ConfirmarCambioRequestDto
{
    /// <summary>
    /// ID de la transaccion de Wompi
    /// </summary>
    public string TransaccionId { get; set; } = string.Empty;

    /// <summary>
    /// Referencia de la transaccion
    /// </summary>
    public string Referencia { get; set; } = string.Empty;
}

/// <summary>
/// Respuesta de confirmacion de cambio
/// </summary>
public class ConfirmarCambioResponseDto
{
    public bool Exitoso { get; set; }
    public string Mensaje { get; set; } = string.Empty;
    public SuscripcionActualDto? NuevaSuscripcion { get; set; }
}

/// <summary>
/// Resumen de cambio de plan para mostrar al usuario
/// </summary>
public class ResumenCambioDto
{
    public string PlanActual { get; set; } = string.Empty;
    public string NuevoPlan { get; set; } = string.Empty;
    public string TipoOperacion { get; set; } = string.Empty;
    public decimal PrecioActual { get; set; }
    public decimal PrecioNuevo { get; set; }
    public decimal? Diferencia { get; set; }
    public string PeriodoFacturacion { get; set; } = string.Empty;
    public DateTime FechaEfectiva { get; set; }
    public List<string> BeneficiosNuevos { get; set; } = new();
    public List<string> BeneficiosPerdidos { get; set; } = new();
    public List<string> Advertencias { get; set; } = new();
}
