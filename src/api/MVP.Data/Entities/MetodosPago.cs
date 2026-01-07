using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class MetodosPago
{
    public int Id { get; set; }

    public int TenantId { get; set; }

    public string? Tipo { get; set; }

    public string? Alias { get; set; }

    public string? Ultimos4 { get; set; }

    public string? Marca { get; set; }

    public string? FechaExpiracion { get; set; }

    public string? WompiSourceId { get; set; }

    public bool? Predeterminado { get; set; }

    public string? Estado { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual Tenant Tenant { get; set; } = null!;
}
