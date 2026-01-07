using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Categoria
{
    public int Id { get; set; }

    public int TenantId { get; set; }

    public string? Codigo { get; set; }

    public string Nombre { get; set; } = null!;

    public string? Descripcion { get; set; }

    public int? Orden { get; set; }

    public string? Estado { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual ICollection<Producto> Productos { get; set; } = new List<Producto>();

    public virtual Tenant Tenant { get; set; } = null!;
}
