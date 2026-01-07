using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class RefreshToken
{
    public int Id { get; set; }

    public int UsuarioId { get; set; }

    public string Token { get; set; } = null!;

    public DateTime Expira { get; set; }

    public bool? Revocado { get; set; }

    public DateTime? CreadoEn { get; set; }

    public string? CreadoDesdeIp { get; set; }

    public string? ReemplazadoPor { get; set; }

    public virtual Usuario Usuario { get; set; } = null!;
}
