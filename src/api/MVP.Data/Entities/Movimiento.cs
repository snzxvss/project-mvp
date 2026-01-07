using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Movimiento
{
    public long Id { get; set; }

    public int TenantId { get; set; }

    public int ProductoId { get; set; }

    public int? BodegaId { get; set; }

    public string Tipo { get; set; } = null!;

    public string Subtipo { get; set; } = null!;

    public decimal Cantidad { get; set; }

    public decimal StockAnterior { get; set; }

    public decimal StockNuevo { get; set; }

    public decimal? CostoUnitario { get; set; }

    public long? PedidoId { get; set; }

    public string? NumeroDocumento { get; set; }

    public string? Lote { get; set; }

    public string? Notas { get; set; }

    public int? CreadoPor { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual Bodega? Bodega { get; set; }

    public virtual Usuario? CreadoPorNavigation { get; set; }

    public virtual Pedido? Pedido { get; set; }

    public virtual Producto Producto { get; set; } = null!;

    public virtual Tenant Tenant { get; set; } = null!;
}
