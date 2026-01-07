using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class PlanModulo
{
    public int Id { get; set; }

    public int PlanId { get; set; }

    public int ModuloId { get; set; }

    public virtual Modulo Modulo { get; set; } = null!;

    public virtual Plane Plan { get; set; } = null!;
}
