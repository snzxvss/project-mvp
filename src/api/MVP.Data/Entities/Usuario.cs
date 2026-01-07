using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Usuario
{
    public int Id { get; set; }

    public int TenantId { get; set; }

    public string Email { get; set; } = null!;

    public string? PasswordHash { get; set; }

    public string Nombre { get; set; } = null!;

    public string? Telefono { get; set; }

    public string? Avatar { get; set; }

    public string Rol { get; set; } = null!;

    public string? Estado { get; set; }

    public bool? EmailVerificado { get; set; }

    public string? ResetPasswordToken { get; set; }

    public DateTime? ResetPasswordExpira { get; set; }

    public int? IntentosFallidos { get; set; }

    public DateTime? BloqueadoHasta { get; set; }

    public string? ProviderAuth { get; set; }

    public string? ProviderUserId { get; set; }

    public DateTime? UltimoAcceso { get; set; }

    public DateTime? CreadoEn { get; set; }

    public DateTime? ActualizadoEn { get; set; }

    public virtual ICollection<AuditLog> AuditLogs { get; set; } = new List<AuditLog>();

    public virtual ICollection<ConversacionesIum> ConversacionesIa { get; set; } = new List<ConversacionesIum>();

    public virtual ICollection<Movimiento> Movimientos { get; set; } = new List<Movimiento>();

    public virtual ICollection<Notificacione> Notificaciones { get; set; } = new List<Notificacione>();

    public virtual ICollection<Pedido> PedidoActualizadoPorNavigations { get; set; } = new List<Pedido>();

    public virtual ICollection<Pedido> PedidoCreadoPorNavigations { get; set; } = new List<Pedido>();

    public virtual ICollection<PedidoItem> PedidoItems { get; set; } = new List<PedidoItem>();

    public virtual ICollection<Producto> Productos { get; set; } = new List<Producto>();

    public virtual ICollection<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();

    public virtual ICollection<ReportesProgramado> ReportesProgramados { get; set; } = new List<ReportesProgramado>();

    public virtual Tenant Tenant { get; set; } = null!;

    public virtual ICollection<Transferencia> Transferencia { get; set; } = new List<Transferencia>();
}
