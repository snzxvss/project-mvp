using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Cliente
{
    public int Id { get; set; }

    public int TenantId { get; set; }

    public string? TipoDocumento { get; set; }

    public string? Documento { get; set; }

    public string Nombre { get; set; } = null!;

    public string? Telefono { get; set; }

    public string? Whatsapp { get; set; }

    public string? Email { get; set; }

    public string? Direccion { get; set; }

    public string? TipoCliente { get; set; }

    public decimal? LimiteCredito { get; set; }

    public decimal? SaldoPendiente { get; set; }

    public string? Notas { get; set; }

    public string? Estado { get; set; }

    public DateTime? CreadoEn { get; set; }

    public DateTime? ActualizadoEn { get; set; }

    public virtual ICollection<Pedido> Pedidos { get; set; } = new List<Pedido>();

    public virtual Tenant Tenant { get; set; } = null!;

    public virtual ICollection<WhatsAppConversacione> WhatsAppConversaciones { get; set; } = new List<WhatsAppConversacione>();
}
