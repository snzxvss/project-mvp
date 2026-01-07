namespace MVP.Core.DTOs.Suscripcion;

/// <summary>
/// DTO de la suscripcion actual del tenant
/// </summary>
public class SuscripcionActualDto
{
    public int Id { get; set; }
    public int PlanId { get; set; }
    public string PlanNombre { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty;
    public string PeriodoFacturacion { get; set; } = string.Empty;
    public DateTime FechaInicio { get; set; }
    public DateTime? FechaFin { get; set; }
    public DateTime? FechaProximoCobro { get; set; }
    public decimal PrecioActual { get; set; }
    public decimal? DescuentoPorcentaje { get; set; }

    /// <summary>
    /// Si hay un cambio de plan pendiente para el proximo ciclo
    /// </summary>
    public int? PlanPendienteId { get; set; }
    public string? PlanPendienteNombre { get; set; }

    /// <summary>
    /// Caracteristicas del plan actual
    /// </summary>
    public List<string> Caracteristicas { get; set; } = new();

    /// <summary>
    /// Limites del plan
    /// </summary>
    public int? MaxUsuarios { get; set; }
    public int? MaxProductos { get; set; }

    /// <summary>
    /// Uso actual
    /// </summary>
    public int UsuariosActuales { get; set; }
    public int ProductosActuales { get; set; }
}

/// <summary>
/// DTO de plan disponible para cambio
/// </summary>
public class PlanDisponibleDto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public decimal PrecioMensual { get; set; }
    public decimal PrecioAnual { get; set; }
    public int? MaxUsuarios { get; set; }
    public int? MaxProductos { get; set; }

    /// <summary>
    /// Modulos incluidos en el plan
    /// </summary>
    public List<string> Modulos { get; set; } = new();

    /// <summary>
    /// Caracteristicas destacadas del plan
    /// </summary>
    public List<string> Caracteristicas { get; set; } = new();

    /// <summary>
    /// Si es el plan actual del tenant
    /// </summary>
    public bool EsPlanActual { get; set; }

    /// <summary>
    /// Si es upgrade respecto al plan actual
    /// </summary>
    public bool EsUpgrade { get; set; }

    /// <summary>
    /// Si es downgrade respecto al plan actual
    /// </summary>
    public bool EsDowngrade { get; set; }

    /// <summary>
    /// Ahorro anual vs mensual
    /// </summary>
    public decimal AhorroAnual => (PrecioMensual * 12) - PrecioAnual;
    public decimal PorcentajeAhorroAnual => PrecioMensual > 0
        ? Math.Round((AhorroAnual / (PrecioMensual * 12)) * 100, 0)
        : 0;
}

/// <summary>
/// Respuesta con todos los planes disponibles
/// </summary>
public class PlanesDisponiblesDto
{
    public SuscripcionActualDto SuscripcionActual { get; set; } = new();
    public List<PlanDisponibleDto> Planes { get; set; } = new();
}
