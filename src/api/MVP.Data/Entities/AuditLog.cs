using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class AuditLog
{
    public long Id { get; set; }

    public int? TenantId { get; set; }

    public int? UsuarioId { get; set; }

    public string Tabla { get; set; } = null!;

    public string RegistroId { get; set; } = null!;

    public string Accion { get; set; } = null!;

    public string? ValoresAnteriores { get; set; }

    public string? ValoresNuevos { get; set; }

    public string? CamposModificados { get; set; }

    public string? Ip { get; set; }

    public string? UserAgent { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual Tenant? Tenant { get; set; }

    public virtual Usuario? Usuario { get; set; }
}
