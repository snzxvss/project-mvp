using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class ConversacionesIum
{
    public long Id { get; set; }

    public int TenantId { get; set; }

    public int UsuarioId { get; set; }

    public string SessionId { get; set; } = null!;

    public string? Estado { get; set; }

    public string? Contexto { get; set; }

    public DateTime? UltimoMensajeEn { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual ICollection<MensajesIum> MensajesIa { get; set; } = new List<MensajesIum>();

    public virtual Tenant Tenant { get; set; } = null!;

    public virtual Usuario Usuario { get; set; } = null!;
}
