using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class WhatsAppConversacione
{
    public long Id { get; set; }

    public int TenantId { get; set; }

    public int? ClienteId { get; set; }

    public string NumeroWhatsapp { get; set; } = null!;

    public string? NombreContacto { get; set; }

    public string? Estado { get; set; }

    public DateTime? UltimoMensajeEn { get; set; }

    public int? MensajesNoLeidos { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual Cliente? Cliente { get; set; }

    public virtual Tenant Tenant { get; set; } = null!;

    public virtual ICollection<WhatsAppMensaje> WhatsAppMensajes { get; set; } = new List<WhatsAppMensaje>();
}
