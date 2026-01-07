using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class MensajesIum
{
    public long Id { get; set; }

    public long ConversacionId { get; set; }

    public string Rol { get; set; } = null!;

    public string Contenido { get; set; } = null!;

    public string? ToolCalls { get; set; }

    public int? TokensUsados { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual ConversacionesIum Conversacion { get; set; } = null!;
}
