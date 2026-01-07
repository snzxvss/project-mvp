using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class TenantModulo
{
    public int Id { get; set; }

    public int TenantId { get; set; }

    public int ModuloId { get; set; }

    public bool? Habilitado { get; set; }

    public string? Configuracion { get; set; }

    public DateTime? FechaActivacion { get; set; }

    public virtual Modulo Modulo { get; set; } = null!;

    public virtual Tenant Tenant { get; set; } = null!;
}
