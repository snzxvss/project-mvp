using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class ProxyPool
{
    public int Id { get; set; }

    public string Url { get; set; } = null!;

    public string? Proveedor { get; set; }

    public string? Region { get; set; }

    public string? Estado { get; set; }

    public int? TenantAsignado { get; set; }

    public int? Latencia { get; set; }

    public DateTime? UltimoUso { get; set; }

    public DateTime? UltimaValidacion { get; set; }

    public int? Errores { get; set; }

    public bool? Activo { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual Tenant? TenantAsignadoNavigation { get; set; }

    public virtual ICollection<WhatsAppSesione> WhatsAppSesiones { get; set; } = new List<WhatsAppSesione>();
}
