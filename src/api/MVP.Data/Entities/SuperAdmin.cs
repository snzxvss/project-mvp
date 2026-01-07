using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class SuperAdmin
{
    public int Id { get; set; }

    public string Email { get; set; } = null!;

    public string PasswordHash { get; set; } = null!;

    public string Nombre { get; set; } = null!;

    public string? Rol { get; set; }

    public string? Estado { get; set; }

    public int? IntentosFallidos { get; set; }

    public DateTime? BloqueadoHasta { get; set; }

    public DateTime? UltimoAcceso { get; set; }

    public DateTime? CreadoEn { get; set; }

    public virtual ICollection<SuperAdminRefreshToken> SuperAdminRefreshTokens { get; set; } = new List<SuperAdminRefreshToken>();
}
