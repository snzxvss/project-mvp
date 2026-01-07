using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Bodega
{
    public int Id { get; set; }

    public int TenantId { get; set; }

    public string Codigo { get; set; } = null!;

    public string Nombre { get; set; } = null!;

    public string? Direccion { get; set; }

    public string? Telefono { get; set; }

    public string? Responsable { get; set; }

    public bool? EsPrincipal { get; set; }

    public string? Estado { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual ICollection<Movimiento> Movimientos { get; set; } = new List<Movimiento>();

    public virtual ICollection<PedidoItem> PedidoItems { get; set; } = new List<PedidoItem>();

    public virtual ICollection<ProductoBodega> ProductoBodegas { get; set; } = new List<ProductoBodega>();

    public virtual Tenant Tenant { get; set; } = null!;

    public virtual ICollection<Transferencia> TransferenciaBodegaDestinos { get; set; } = new List<Transferencia>();

    public virtual ICollection<Transferencia> TransferenciaBodegaOrigens { get; set; } = new List<Transferencia>();
}
