using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Pedido
{
    public long Id { get; set; }

    public int TenantId { get; set; }

    public int ClienteId { get; set; }

    public string Numero { get; set; } = null!;

    public string? Estado { get; set; }

    public string? Canal { get; set; }

    public decimal? Subtotal { get; set; }

    public decimal? DescuentoPorcentaje { get; set; }

    public decimal? DescuentoMonto { get; set; }

    public decimal? Iva { get; set; }

    public decimal? Total { get; set; }

    public string? MetodoPago { get; set; }

    public string? EstadoPago { get; set; }

    public decimal? MontoPagado { get; set; }

    public string? DireccionEntrega { get; set; }

    public DateOnly? FechaEntregaEstimada { get; set; }

    public DateTime? FechaEntregaReal { get; set; }

    public string? Notas { get; set; }

    public string? MotivoCancelacion { get; set; }

    public int? CreadoPor { get; set; }

    public DateTime? CreadoEn { get; set; }

    public int? ActualizadoPor { get; set; }

    public DateTime? ActualizadoEn { get; set; }

    public virtual Usuario? ActualizadoPorNavigation { get; set; }

    public virtual Cliente Cliente { get; set; } = null!;

    public virtual Usuario? CreadoPorNavigation { get; set; }

    public virtual ICollection<Movimiento> Movimientos { get; set; } = new List<Movimiento>();

    public virtual ICollection<PedidoItem> PedidoItems { get; set; } = new List<PedidoItem>();

    public virtual Tenant Tenant { get; set; } = null!;
}
