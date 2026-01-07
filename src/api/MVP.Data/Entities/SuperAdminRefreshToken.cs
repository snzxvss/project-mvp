using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class SuperAdminRefreshToken
{
    public int Id { get; set; }

    public int SuperAdminId { get; set; }

    public string Token { get; set; } = null!;

    public DateTime Expira { get; set; }

    public bool? Revocado { get; set; }

    public DateTime? CreadoEn { get; set; }

    public string? CreadoDesdeIp { get; set; }

    public virtual SuperAdmin SuperAdmin { get; set; } = null!;
}
