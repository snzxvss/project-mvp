using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class WhatsAppSesione
{
    public int Id { get; set; }

    public int TenantId { get; set; }

    public string Numero { get; set; } = null!;

    public string? NombrePerfil { get; set; }

    public string? Estado { get; set; }

    public int? ProxyId { get; set; }

    public string? SessionData { get; set; }

    public string? Qrcode { get; set; }

    public DateTime? Qrexpira { get; set; }

    public DateTime? UltimaConexion { get; set; }

    public int? MensajesHoy { get; set; }

    public int? RateLimitPorHora { get; set; }

    public string? ErrorMensaje { get; set; }

    public DateTime? CreadoEn { get; set; }

    public DateTime? ActualizadoEn { get; set; }

    public virtual ProxyPool? Proxy { get; set; }

    public virtual Tenant Tenant { get; set; } = null!;
}
