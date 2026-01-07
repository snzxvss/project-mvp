using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Suscripcione
{
    public int Id { get; set; }

    public int TenantId { get; set; }

    public int PlanId { get; set; }

    public string? Estado { get; set; }

    public string? PeriodoFacturacion { get; set; }

    public DateOnly FechaInicio { get; set; }

    public DateOnly? FechaFin { get; set; }

    public DateOnly? FechaProximoCobro { get; set; }

    public decimal? DescuentoPorcentaje { get; set; }

    public string? WompiSubscriptionId { get; set; }

    public DateTime? CanceladoEn { get; set; }

    public string? MotivoCancelacion { get; set; }

    public DateTime? CreadoEn { get; set; }

    public DateTime? ActualizadoEn { get; set; }

    public virtual ICollection<Pago> Pagos { get; set; } = new List<Pago>();

    public virtual Plane Plan { get; set; } = null!;

    public virtual Tenant Tenant { get; set; } = null!;
}
