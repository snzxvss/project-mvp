namespace MVP.Core.DTOs.SuperAdmin;

public class PagoListDto
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    public string TenantNombre { get; set; } = string.Empty;
    public int SuscripcionId { get; set; }
    public string PlanNombre { get; set; } = string.Empty;
    public decimal Monto { get; set; }
    public string? Moneda { get; set; }
    public string? MetodoPago { get; set; }
    public string? ReferenciaExterna { get; set; }
    public string Estado { get; set; } = string.Empty;
    public DateTime? FechaPago { get; set; }
    public DateTime FechaCreacion { get; set; }
}

public class PagoResumenDto
{
    public decimal TotalRecaudado { get; set; }
    public decimal TotalPendiente { get; set; }
    public int CantidadPagosExitosos { get; set; }
    public int CantidadPagosPendientes { get; set; }
    public int CantidadPagosFallidos { get; set; }
    public decimal MRR { get; set; } // Monthly Recurring Revenue
    public decimal ARR { get; set; } // Annual Recurring Revenue

    // Desglose por plan
    public List<PagosPorPlanDto> PorPlan { get; set; } = new();

    // Tendencia mensual
    public List<PagoMensualDto> TendenciaMensual { get; set; } = new();
}

public class PagosPorPlanDto
{
    public string PlanNombre { get; set; } = string.Empty;
    public int CantidadSuscriptores { get; set; }
    public decimal IngresoMensual { get; set; }
}

public class PagoMensualDto
{
    public int Anio { get; set; }
    public int Mes { get; set; }
    public decimal Total { get; set; }
    public int CantidadPagos { get; set; }
}

public class PagoBusquedaDto
{
    public int? TenantId { get; set; }
    public string? Estado { get; set; }
    public DateTime? FechaDesde { get; set; }
    public DateTime? FechaHasta { get; set; }
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
