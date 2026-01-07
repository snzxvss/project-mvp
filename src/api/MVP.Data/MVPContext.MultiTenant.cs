using Microsoft.EntityFrameworkCore;
using MVP.Data.Entities;

namespace MVP.Data;

/// <summary>
/// Extension parcial de MVPContext para soporte multi-tenant
/// </summary>
public partial class MVPContext
{
    private int? _manualTenantId;

    /// <summary>
    /// Obtiene el TenantId efectivo: primero del servicio (JWT), luego manual
    /// </summary>
    public int? CurrentTenantId => _tenantService?.TenantId ?? _manualTenantId;

    /// <summary>
    /// Establece el tenant manualmente (para jobs en background, seeds, etc.)
    /// </summary>
    public void SetTenant(int tenantId)
    {
        _manualTenantId = tenantId;
    }

    /// <summary>
    /// Configura los filtros globales para multi-tenant.
    /// IMPORTANTE: Si no hay tenant configurado, las queries NO retornan datos.
    /// Esto es por seguridad para evitar fugas de datos entre tenants.
    /// </summary>
    partial void OnModelCreatingPartial(ModelBuilder modelBuilder)
    {
        // NOTA: Los filtros ahora NO permiten null.
        // Si CurrentTenantId es null, el filtro sera e.TenantId == null
        // y como TenantId es NOT NULL en BD, no retornara nada.
        // Esto es INTENCIONAL para seguridad.

        modelBuilder.Entity<Categoria>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<Producto>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<Cliente>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<Pedido>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<Movimiento>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<Bodega>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<Usuario>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<Notificacione>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<Suscripcione>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<Pago>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<MetodosPago>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<TenantModulo>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<TenantConfiguracion>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<Transferencia>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<AuditLog>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<ReportesProgramado>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<ConversacionesIum>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<WhatsAppSesione>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);

        modelBuilder.Entity<WhatsAppConversacione>()
            .HasQueryFilter(e => e.TenantId == CurrentTenantId);
    }
}

/// <summary>
/// Interface para entidades que pertenecen a un tenant
/// </summary>
public interface ITenantEntity
{
    int TenantId { get; set; }
}
