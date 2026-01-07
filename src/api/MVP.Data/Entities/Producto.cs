using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Producto
{
    public int Id { get; set; }

    public int TenantId { get; set; }

    public int? CategoriaId { get; set; }

    public string Codigo { get; set; } = null!;

    public string? CodigoBarras { get; set; }

    public string? CodigoQr { get; set; }

    public string Nombre { get; set; } = null!;

    public string? Descripcion { get; set; }

    public string? Marca { get; set; }

    public string? Imagen { get; set; }

    public string? UnidadMedida { get; set; }

    public decimal? PrecioCosto { get; set; }

    public decimal? PrecioVenta { get; set; }

    public decimal? PorcentajeIva { get; set; }

    public decimal? StockActual { get; set; }

    public decimal? StockMinimo { get; set; }

    public string? Estado { get; set; }

    public int? CreadoPor { get; set; }

    public DateTime? CreadoEn { get; set; }

    public DateTime? ActualizadoEn { get; set; }

    public virtual Categoria? Categoria { get; set; }

    public virtual Usuario? CreadoPorNavigation { get; set; }

    public virtual ICollection<Movimiento> Movimientos { get; set; } = new List<Movimiento>();

    public virtual ICollection<PedidoItem> PedidoItems { get; set; } = new List<PedidoItem>();

    public virtual ICollection<ProductoBodega> ProductoBodegas { get; set; } = new List<ProductoBodega>();

    public virtual Tenant Tenant { get; set; } = null!;

    public virtual ICollection<TransferenciaItem> TransferenciaItems { get; set; } = new List<TransferenciaItem>();
}
