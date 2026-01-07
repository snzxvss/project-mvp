using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Notificacione
{
    public long Id { get; set; }

    public int TenantId { get; set; }

    public int? UsuarioId { get; set; }

    public string Tipo { get; set; } = null!;

    public string Titulo { get; set; } = null!;

    public string? Mensaje { get; set; }

    public string? Icono { get; set; }

    public string? Url { get; set; }

    public bool? Leida { get; set; }

    public DateTime? LeidaEn { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual Tenant Tenant { get; set; } = null!;

    public virtual Usuario? Usuario { get; set; }
}
