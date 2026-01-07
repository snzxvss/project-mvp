using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class ProductoBodega
{
    public int Id { get; set; }

    public int ProductoId { get; set; }

    public int BodegaId { get; set; }

    public decimal? Stock { get; set; }

    public decimal? StockMinimo { get; set; }

    public string? Ubicacion { get; set; }

    public virtual Bodega Bodega { get; set; } = null!;

    public virtual Producto Producto { get; set; } = null!;
}
