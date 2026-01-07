using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Transferencia
{
    public long Id { get; set; }

    public int TenantId { get; set; }

    public int BodegaOrigenId { get; set; }

    public int BodegaDestinoId { get; set; }

    public string? Estado { get; set; }

    public string? Notas { get; set; }

    public int? CreadoPor { get; set; }

    public DateTime? CreadoEn { get; set; }

    public DateTime? CompletadoEn { get; set; }

    public virtual Bodega BodegaDestino { get; set; } = null!;

    public virtual Bodega BodegaOrigen { get; set; } = null!;

    public virtual Usuario? CreadoPorNavigation { get; set; }

    public virtual Tenant Tenant { get; set; } = null!;

    public virtual ICollection<TransferenciaItem> TransferenciaItems { get; set; } = new List<TransferenciaItem>();
}
