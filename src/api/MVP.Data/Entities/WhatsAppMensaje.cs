using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class WhatsAppMensaje
{
    public long Id { get; set; }

    public long ConversacionId { get; set; }

    public string Direccion { get; set; } = null!;

    public string? Tipo { get; set; }

    public string? Contenido { get; set; }

    public string? MediaUrl { get; set; }

    public string? MimeType { get; set; }

    public string? NombreArchivo { get; set; }

    public string? Estado { get; set; }

    public string? WaMessageId { get; set; }

    public string? ErrorMensaje { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual WhatsAppConversacione Conversacion { get; set; } = null!;
}
