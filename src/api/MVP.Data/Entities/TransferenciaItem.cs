using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class TransferenciaItem
{
    public long Id { get; set; }

    public long TransferenciaId { get; set; }

    public int ProductoId { get; set; }

    public decimal CantidadSolicitada { get; set; }

    public decimal? CantidadRecibida { get; set; }

    public string? Notas { get; set; }

    public virtual Producto Producto { get; set; } = null!;

    public virtual Transferencia Transferencia { get; set; } = null!;
}
