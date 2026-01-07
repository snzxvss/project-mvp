using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Pago
{
    public long Id { get; set; }

    public int TenantId { get; set; }

    public int? SuscripcionId { get; set; }

    public decimal Monto { get; set; }

    public string? Moneda { get; set; }

    public string? Concepto { get; set; }

    public string? Estado { get; set; }

    public string? MetodoPago { get; set; }

    public string? WompiTransactionId { get; set; }

    public string? WompiReference { get; set; }

    public decimal? ComisionPasarela { get; set; }

    public string? ErrorMensaje { get; set; }

    public DateTime? FechaPago { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual Suscripcione? Suscripcion { get; set; }

    public virtual Tenant Tenant { get; set; } = null!;
}
