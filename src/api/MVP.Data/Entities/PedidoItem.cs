using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class PedidoItem
{
    public long Id { get; set; }

    public long PedidoId { get; set; }

    public int ProductoId { get; set; }

    public decimal Cantidad { get; set; }

    public decimal PrecioUnitario { get; set; }

    public decimal? PorcentajeIva { get; set; }

    public decimal? DescuentoPorcentaje { get; set; }

    public decimal Subtotal { get; set; }

    public decimal? Iva { get; set; }

    public decimal Total { get; set; }

    public string? Notas { get; set; }

    public bool? Despachado { get; set; }

    public int? BodegaId { get; set; }

    public int? DespachadorPor { get; set; }

    public DateTime? DespachadoEn { get; set; }

    public virtual Bodega? Bodega { get; set; }

    public virtual Usuario? DespachadorPorNavigation { get; set; }

    public virtual Pedido Pedido { get; set; } = null!;

    public virtual Producto Producto { get; set; } = null!;
}
