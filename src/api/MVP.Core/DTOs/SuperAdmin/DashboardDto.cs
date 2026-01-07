namespace MVP.Core.DTOs.SuperAdmin;

public class DashboardDto
{
    // Metricas principales
    public decimal MRR { get; set; }
    public decimal ARR { get; set; }
    public int TenantsActivos { get; set; }
    public int TenantsTotales { get; set; }
    public int UsuariosTotales { get; set; }
    public int PagosPendientes { get; set; }
    public decimal MontoPendiente { get; set; }

    // WhatsApp
    public int SesionesWAActivas { get; set; }
    public int SesionesWATotales { get; set; }
    public int ProxiesDisponibles { get; set; }
    public int ProxiesTotales { get; set; }

    // Tendencias (ultimos 30 dias)
    public int NuevosTenantsMes { get; set; }
    public int TenantsCanceladosMes { get; set; }
    public decimal CrecimientoMRR { get; set; } // Porcentaje

    // Actividad reciente
    public List<ActividadRecienteDto> ActividadReciente { get; set; } = new();
}

public class ActividadRecienteDto
{
    public string Tipo { get; set; } = string.Empty; // nuevo_tenant, pago, cancelacion, etc.
    public string Descripcion { get; set; } = string.Empty;
    public int? TenantId { get; set; }
    public string? TenantNombre { get; set; }
    public decimal? Monto { get; set; }
    public DateTime Fecha { get; set; }
}

public class TendenciasDto
{
    public List<MetricaDiariaDto> TenantsNuevosPorDia { get; set; } = new();
    public List<MetricaDiariaDto> IngresosPorDia { get; set; } = new();
    public List<MetricaDiariaDto> MensajesWAPorDia { get; set; } = new();
}

public class MetricaDiariaDto
{
    public DateOnly Fecha { get; set; }
    public decimal Valor { get; set; }
}
