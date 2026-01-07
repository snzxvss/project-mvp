using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Plane
{
    public int Id { get; set; }

    public string Codigo { get; set; } = null!;

    public string Nombre { get; set; } = null!;

    public string? Descripcion { get; set; }

    public decimal Precio { get; set; }

    public decimal? PrecioAnual { get; set; }

    public int? MaxUsuarios { get; set; }

    public int? MaxProductos { get; set; }

    public int? Orden { get; set; }

    public bool? Activo { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual ICollection<PlanModulo> PlanModulos { get; set; } = new List<PlanModulo>();

    public virtual ICollection<Suscripcione> Suscripciones { get; set; } = new List<Suscripcione>();
}
