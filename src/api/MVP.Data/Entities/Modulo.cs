using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Modulo
{
    public int Id { get; set; }

    public string Codigo { get; set; } = null!;

    public string Nombre { get; set; } = null!;

    public string? Descripcion { get; set; }

    public string? Icono { get; set; }

    public bool? RequiereConfiguracion { get; set; }

    public int? Orden { get; set; }

    public bool? Activo { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual ICollection<PlanModulo> PlanModulos { get; set; } = new List<PlanModulo>();

    public virtual ICollection<TenantModulo> TenantModulos { get; set; } = new List<TenantModulo>();
}
