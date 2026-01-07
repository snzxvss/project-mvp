using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class TenantConfiguracion
{
    public int Id { get; set; }

    public int TenantId { get; set; }

    public string Clave { get; set; } = null!;

    public string? Valor { get; set; }

    public string? Tipo { get; set; }

    public string? Descripcion { get; set; }

    public virtual Tenant Tenant { get; set; } = null!;
}
