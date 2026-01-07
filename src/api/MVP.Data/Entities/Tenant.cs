using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class Tenant
{
    public int Id { get; set; }

    public string Codigo { get; set; } = null!;

    public string Nombre { get; set; } = null!;

    public string? Nit { get; set; }

    public string? Telefono { get; set; }

    public string? Email { get; set; }

    public string? Direccion { get; set; }

    public string? Logo { get; set; }

    public string? Estado { get; set; }

    public DateTime? CreadoEn { get; set; }

    public DateTime? ActualizadoEn { get; set; }

    public virtual ICollection<AuditLog> AuditLogs { get; set; } = new List<AuditLog>();

    public virtual ICollection<Bodega> Bodegas { get; set; } = new List<Bodega>();

    public virtual ICollection<Categoria> Categoria { get; set; } = new List<Categoria>();

    public virtual ICollection<Cliente> Clientes { get; set; } = new List<Cliente>();

    public virtual ICollection<ConversacionesIum> ConversacionesIa { get; set; } = new List<ConversacionesIum>();

    public virtual ICollection<MetodosPago> MetodosPagos { get; set; } = new List<MetodosPago>();

    public virtual ICollection<Movimiento> Movimientos { get; set; } = new List<Movimiento>();

    public virtual ICollection<Notificacione> Notificaciones { get; set; } = new List<Notificacione>();

    public virtual ICollection<Pago> Pagos { get; set; } = new List<Pago>();

    public virtual ICollection<Pedido> Pedidos { get; set; } = new List<Pedido>();

    public virtual ICollection<Producto> Productos { get; set; } = new List<Producto>();

    public virtual ICollection<ProxyPool> ProxyPools { get; set; } = new List<ProxyPool>();

    public virtual ICollection<ReportesProgramado> ReportesProgramados { get; set; } = new List<ReportesProgramado>();

    public virtual ICollection<Suscripcione> Suscripciones { get; set; } = new List<Suscripcione>();

    public virtual ICollection<TenantConfiguracion> TenantConfiguracions { get; set; } = new List<TenantConfiguracion>();

    public virtual ICollection<TenantModulo> TenantModulos { get; set; } = new List<TenantModulo>();

    public virtual ICollection<Transferencia> Transferencia { get; set; } = new List<Transferencia>();

    public virtual ICollection<Usuario> Usuarios { get; set; } = new List<Usuario>();

    public virtual ICollection<WhatsAppConversacione> WhatsAppConversaciones { get; set; } = new List<WhatsAppConversacione>();

    public virtual WhatsAppSesione? WhatsAppSesione { get; set; }
}
