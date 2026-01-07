using System;
using System.Collections.Generic;
using MVP.Data.Entities;
using MVP.Data.Services;
using Microsoft.EntityFrameworkCore;

namespace MVP.Data;

public partial class MVPContext : DbContext
{
    private readonly ITenantService? _tenantService;

    public MVPContext(DbContextOptions<MVPContext> options, ITenantService? tenantService = null)
        : base(options)
    {
        _tenantService = tenantService;
    }

    public virtual DbSet<AuditLog> AuditLogs { get; set; }

    public virtual DbSet<Bodega> Bodegas { get; set; }

    public virtual DbSet<Categoria> Categorias { get; set; }

    public virtual DbSet<Cliente> Clientes { get; set; }

    public virtual DbSet<ConversacionesIum> ConversacionesIa { get; set; }

    public virtual DbSet<MensajesIum> MensajesIa { get; set; }

    public virtual DbSet<MetodosPago> MetodosPagos { get; set; }

    public virtual DbSet<Modulo> Modulos { get; set; }

    public virtual DbSet<Movimiento> Movimientos { get; set; }

    public virtual DbSet<Notificacione> Notificaciones { get; set; }

    public virtual DbSet<Pago> Pagos { get; set; }

    public virtual DbSet<Pedido> Pedidos { get; set; }

    public virtual DbSet<PedidoItem> PedidoItems { get; set; }

    public virtual DbSet<PlanModulo> PlanModulos { get; set; }

    public virtual DbSet<Plane> Planes { get; set; }

    public virtual DbSet<Producto> Productos { get; set; }

    public virtual DbSet<ProductoBodega> ProductoBodegas { get; set; }

    public virtual DbSet<ProxyPool> ProxyPools { get; set; }

    public virtual DbSet<RefreshToken> RefreshTokens { get; set; }

    public virtual DbSet<ReporteEnvio> ReporteEnvios { get; set; }

    public virtual DbSet<ReportesProgramado> ReportesProgramados { get; set; }

    public virtual DbSet<SuperAdmin> SuperAdmins { get; set; }

    public virtual DbSet<SuperAdminRefreshToken> SuperAdminRefreshTokens { get; set; }

    public virtual DbSet<Suscripcione> Suscripciones { get; set; }

    public virtual DbSet<Tenant> Tenants { get; set; }

    public virtual DbSet<TenantConfiguracion> TenantConfiguracions { get; set; }

    public virtual DbSet<TenantModulo> TenantModulos { get; set; }

    public virtual DbSet<Transferencia> Transferencias { get; set; }

    public virtual DbSet<TransferenciaItem> TransferenciaItems { get; set; }

    public virtual DbSet<Usuario> Usuarios { get; set; }

    public virtual DbSet<WhatsAppConversacione> WhatsAppConversaciones { get; set; }

    public virtual DbSet<WhatsAppMensaje> WhatsAppMensajes { get; set; }

    public virtual DbSet<WhatsAppSesione> WhatsAppSesiones { get; set; }

    public virtual DbSet<ConfiguracionGlobal> ConfiguracionesGlobales { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AuditLog>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__AuditLog__3214EC0781010ED2");

            entity.ToTable("AuditLog");

            entity.HasIndex(e => e.CreadoEn, "IX_AuditLog_Fecha");

            entity.HasIndex(e => new { e.Tabla, e.RegistroId }, "IX_AuditLog_Tabla");

            entity.HasIndex(e => new { e.TenantId, e.CreadoEn }, "IX_AuditLog_Tenant");

            entity.HasIndex(e => e.UsuarioId, "IX_AuditLog_Usuario");

            entity.Property(e => e.Accion)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.CamposModificados)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Ip)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("IP");
            entity.Property(e => e.RegistroId)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Tabla)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.UserAgent)
                .HasMaxLength(500)
                .IsUnicode(false);

            entity.HasOne(d => d.Tenant).WithMany(p => p.AuditLogs)
                .HasForeignKey(d => d.TenantId)
                .HasConstraintName("FK__AuditLog__Tenant__69FBBC1F");

            entity.HasOne(d => d.Usuario).WithMany(p => p.AuditLogs)
                .HasForeignKey(d => d.UsuarioId)
                .HasConstraintName("FK__AuditLog__Usuari__6AEFE058");
        });

        modelBuilder.Entity<Bodega>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Bodegas__3214EC0725B54821");

            entity.HasIndex(e => e.TenantId, "IX_Bodegas_Tenant");

            entity.HasIndex(e => new { e.TenantId, e.Codigo }, "UQ__Bodegas__EEF8373A4467C2F8").IsUnique();

            entity.Property(e => e.Codigo)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Direccion)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.EsPrincipal).HasDefaultValue(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("activo");
            entity.Property(e => e.Nombre)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.Responsable)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.Telefono)
                .HasMaxLength(50)
                .IsUnicode(false);

            entity.HasOne(d => d.Tenant).WithMany(p => p.Bodegas)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Bodegas__TenantI__503BEA1C");
        });

        modelBuilder.Entity<Categoria>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Categori__3214EC078864F7CA");

            entity.HasIndex(e => e.TenantId, "IX_Categorias_Tenant");

            entity.HasIndex(e => new { e.TenantId, e.Nombre }, "UQ__Categori__D9C5791C610647F4").IsUnique();

            entity.Property(e => e.Codigo)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Descripcion)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("activo");
            entity.Property(e => e.Nombre)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.Orden).HasDefaultValue(0);

            entity.HasOne(d => d.Tenant).WithMany(p => p.Categoria)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Categoria__Tenan__151B244E");
        });

        modelBuilder.Entity<Cliente>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Clientes__3214EC07CC69602A");

            entity.HasIndex(e => new { e.TenantId, e.Estado, e.Nombre }, "IX_Clientes_BusquedaNombre");

            entity.HasIndex(e => new { e.TenantId, e.Documento }, "IX_Clientes_Documento")
                .IsUnique()
                .HasFilter("([Documento] IS NOT NULL)");

            entity.HasIndex(e => new { e.TenantId, e.Nombre }, "IX_Clientes_Nombre");

            entity.HasIndex(e => e.TenantId, "IX_Clientes_Tenant");

            entity.HasIndex(e => new { e.TenantId, e.Whatsapp }, "IX_Clientes_Whatsapp");

            entity.Property(e => e.ActualizadoEn).HasColumnType("datetime");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Direccion)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Documento)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Email)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("activo");
            entity.Property(e => e.LimiteCredito)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Nombre)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.Notas)
                .HasMaxLength(1000)
                .IsUnicode(false);
            entity.Property(e => e.SaldoPendiente)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Telefono)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.TipoCliente)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasDefaultValue("regular");
            entity.Property(e => e.TipoDocumento)
                .HasMaxLength(10)
                .IsUnicode(false);
            entity.Property(e => e.Whatsapp)
                .HasMaxLength(50)
                .IsUnicode(false);

            entity.HasOne(d => d.Tenant).WithMany(p => p.Clientes)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Clientes__Tenant__282DF8C2");
        });

        modelBuilder.Entity<ConversacionesIum>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Conversa__3214EC074C186540");

            entity.ToTable("ConversacionesIA");

            entity.HasIndex(e => e.SessionId, "IX_ConversacionesIA_Session");

            entity.HasIndex(e => e.TenantId, "IX_ConversacionesIA_Tenant");

            entity.HasIndex(e => e.UsuarioId, "IX_ConversacionesIA_Usuario");

            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("activa");
            entity.Property(e => e.SessionId)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.UltimoMensajeEn).HasColumnType("datetime");

            entity.HasOne(d => d.Tenant).WithMany(p => p.ConversacionesIa)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Conversac__Tenan__1F63A897");

            entity.HasOne(d => d.Usuario).WithMany(p => p.ConversacionesIa)
                .HasForeignKey(d => d.UsuarioId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Conversac__Usuar__2057CCD0");
        });

        modelBuilder.Entity<MensajesIum>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Mensajes__3214EC07B291EA24");

            entity.ToTable("MensajesIA");

            entity.HasIndex(e => e.ConversacionId, "IX_MensajesIA_Conversacion");

            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Rol)
                .HasMaxLength(20)
                .IsUnicode(false);

            entity.HasOne(d => d.Conversacion).WithMany(p => p.MensajesIa)
                .HasForeignKey(d => d.ConversacionId)
                .HasConstraintName("FK__MensajesI__Conve__251C81ED");
        });

        modelBuilder.Entity<MetodosPago>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__MetodosP__3214EC070C9DE095");

            entity.ToTable("MetodosPago");

            entity.HasIndex(e => e.TenantId, "IX_MetodosPago_Tenant");

            entity.Property(e => e.Alias)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("activo");
            entity.Property(e => e.FechaExpiracion)
                .HasMaxLength(7)
                .IsUnicode(false);
            entity.Property(e => e.Marca)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.Predeterminado).HasDefaultValue(false);
            entity.Property(e => e.Tipo)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.Ultimos4)
                .HasMaxLength(4)
                .IsUnicode(false);
            entity.Property(e => e.WompiSourceId)
                .HasMaxLength(100)
                .IsUnicode(false);

            entity.HasOne(d => d.Tenant).WithMany(p => p.MetodosPagos)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__MetodosPa__Tenan__6E01572D");
        });

        modelBuilder.Entity<Modulo>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Modulos__3214EC074C1954E1");

            entity.HasIndex(e => e.Codigo, "UQ__Modulos__06370DAC3397B8CA").IsUnique();

            entity.Property(e => e.Activo).HasDefaultValue(true);
            entity.Property(e => e.Codigo)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Descripcion)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Icono)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Nombre)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.Orden).HasDefaultValue(0);
            entity.Property(e => e.RequiereConfiguracion).HasDefaultValue(false);
        });

        modelBuilder.Entity<Movimiento>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Movimien__3214EC07FE3E1BEA");

            entity.HasIndex(e => e.BodegaId, "IX_Movimientos_Bodega");

            entity.HasIndex(e => new { e.TenantId, e.CreadoEn }, "IX_Movimientos_Fecha");

            entity.HasIndex(e => e.PedidoId, "IX_Movimientos_Pedido");

            entity.HasIndex(e => new { e.ProductoId, e.CreadoEn }, "IX_Movimientos_Producto");

            entity.HasIndex(e => new { e.TenantId, e.CreadoEn }, "IX_Movimientos_Reporte");

            entity.HasIndex(e => e.TenantId, "IX_Movimientos_Tenant");

            entity.Property(e => e.Cantidad).HasColumnType("decimal(18, 3)");
            entity.Property(e => e.CostoUnitario).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Lote)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Notas)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.NumeroDocumento)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.StockAnterior).HasColumnType("decimal(18, 3)");
            entity.Property(e => e.StockNuevo).HasColumnType("decimal(18, 3)");
            entity.Property(e => e.Subtipo)
                .HasMaxLength(30)
                .IsUnicode(false);
            entity.Property(e => e.Tipo)
                .HasMaxLength(20)
                .IsUnicode(false);

            entity.HasOne(d => d.Bodega).WithMany(p => p.Movimientos)
                .HasForeignKey(d => d.BodegaId)
                .HasConstraintName("FK_Movimientos_Bodega");

            entity.HasOne(d => d.CreadoPorNavigation).WithMany(p => p.Movimientos)
                .HasForeignKey(d => d.CreadoPor)
                .HasConstraintName("FK__Movimient__Cread__4B7734FF");

            entity.HasOne(d => d.Pedido).WithMany(p => p.Movimientos)
                .HasForeignKey(d => d.PedidoId)
                .HasConstraintName("FK__Movimient__Pedid__4A8310C6");

            entity.HasOne(d => d.Producto).WithMany(p => p.Movimientos)
                .HasForeignKey(d => d.ProductoId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Movimient__Produ__498EEC8D");

            entity.HasOne(d => d.Tenant).WithMany(p => p.Movimientos)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Movimient__Tenan__489AC854");
        });

        modelBuilder.Entity<Notificacione>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Notifica__3214EC07EF885154");

            entity.HasIndex(e => e.CreadoEn, "IX_Notificaciones_Fecha");

            entity.HasIndex(e => new { e.UsuarioId, e.CreadoEn }, "IX_Notificaciones_NoLeidas")
                .IsDescending(false, true)
                .HasFilter("([Leida]=(0))");

            entity.HasIndex(e => e.TenantId, "IX_Notificaciones_Tenant");

            entity.HasIndex(e => new { e.UsuarioId, e.Leida }, "IX_Notificaciones_Usuario");

            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Icono)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Leida).HasDefaultValue(false);
            entity.Property(e => e.LeidaEn).HasColumnType("datetime");
            entity.Property(e => e.Mensaje)
                .HasMaxLength(1000)
                .IsUnicode(false);
            entity.Property(e => e.Tipo)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Titulo)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.Url)
                .HasMaxLength(500)
                .IsUnicode(false);

            entity.HasOne(d => d.Tenant).WithMany(p => p.Notificaciones)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Notificac__Tenan__6EC0713C");

            entity.HasOne(d => d.Usuario).WithMany(p => p.Notificaciones)
                .HasForeignKey(d => d.UsuarioId)
                .HasConstraintName("FK__Notificac__Usuar__6FB49575");
        });

        modelBuilder.Entity<Pago>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Pagos__3214EC070ECD4B88");

            entity.HasIndex(e => new { e.TenantId, e.CreadoEn }, "IX_Pagos_Tenant");

            entity.HasIndex(e => e.WompiTransactionId, "IX_Pagos_Wompi");

            entity.Property(e => e.ComisionPasarela).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Concepto)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.ErrorMensaje)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.FechaPago).HasColumnType("datetime");
            entity.Property(e => e.MetodoPago)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Moneda)
                .HasMaxLength(3)
                .IsUnicode(false)
                .HasDefaultValue("COP");
            entity.Property(e => e.Monto).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.WompiReference)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.WompiTransactionId)
                .HasMaxLength(100)
                .IsUnicode(false);

            entity.HasOne(d => d.Suscripcion).WithMany(p => p.Pagos)
                .HasForeignKey(d => d.SuscripcionId)
                .HasConstraintName("FK__Pagos__Suscripci__693CA210");

            entity.HasOne(d => d.Tenant).WithMany(p => p.Pagos)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Pagos__TenantId__68487DD7");
        });

        modelBuilder.Entity<Pedido>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Pedidos__3214EC070E341797");

            entity.HasIndex(e => e.ClienteId, "IX_Pedidos_Cliente");

            entity.HasIndex(e => new { e.ClienteId, e.CreadoEn }, "IX_Pedidos_ClienteHistorial").IsDescending(false, true);

            entity.HasIndex(e => new { e.TenantId, e.Estado, e.CreadoEn }, "IX_Pedidos_Dashboard").IsDescending(false, false, true);

            entity.HasIndex(e => new { e.TenantId, e.Estado }, "IX_Pedidos_Estado");

            entity.HasIndex(e => new { e.TenantId, e.CreadoEn }, "IX_Pedidos_Fecha");

            entity.HasIndex(e => new { e.TenantId, e.CreadoEn, e.Estado }, "IX_Pedidos_ReporteVentas");

            entity.HasIndex(e => e.TenantId, "IX_Pedidos_Tenant");

            entity.HasIndex(e => new { e.TenantId, e.Numero }, "UQ__Pedidos__497E755C93A60AA6").IsUnique();

            entity.Property(e => e.ActualizadoEn).HasColumnType("datetime");
            entity.Property(e => e.Canal)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("web");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.DescuentoMonto)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)");
            entity.Property(e => e.DescuentoPorcentaje)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(5, 2)");
            entity.Property(e => e.DireccionEntrega)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasDefaultValue("pendiente");
            entity.Property(e => e.EstadoPago)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("pendiente");
            entity.Property(e => e.FechaEntregaReal).HasColumnType("datetime");
            entity.Property(e => e.Iva)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("IVA");
            entity.Property(e => e.MetodoPago)
                .HasMaxLength(30)
                .IsUnicode(false);
            entity.Property(e => e.MontoPagado)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)");
            entity.Property(e => e.MotivoCancelacion)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Notas)
                .HasMaxLength(1000)
                .IsUnicode(false);
            entity.Property(e => e.Numero)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.Subtotal)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Total)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.ActualizadoPorNavigation).WithMany(p => p.PedidoActualizadoPorNavigations)
                .HasForeignKey(d => d.ActualizadoPor)
                .HasConstraintName("FK__Pedidos__Actuali__3D2915A8");

            entity.HasOne(d => d.Cliente).WithMany(p => p.Pedidos)
                .HasForeignKey(d => d.ClienteId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Pedidos__Cliente__31B762FC");

            entity.HasOne(d => d.CreadoPorNavigation).WithMany(p => p.PedidoCreadoPorNavigations)
                .HasForeignKey(d => d.CreadoPor)
                .HasConstraintName("FK__Pedidos__CreadoP__3B40CD36");

            entity.HasOne(d => d.Tenant).WithMany(p => p.Pedidos)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Pedidos__TenantI__30C33EC3");
        });

        modelBuilder.Entity<PedidoItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__PedidoIt__3214EC070DCE3C4F");

            entity.HasIndex(e => e.PedidoId, "IX_PedidoItems_Pedido");

            entity.HasIndex(e => e.ProductoId, "IX_PedidoItems_Producto");

            entity.HasIndex(e => e.ProductoId, "IX_PedidoItems_ProductoVendido");

            entity.Property(e => e.Cantidad).HasColumnType("decimal(18, 3)");
            entity.Property(e => e.DescuentoPorcentaje)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(5, 2)");
            entity.Property(e => e.Despachado).HasDefaultValue(false);
            entity.Property(e => e.DespachadoEn).HasColumnType("datetime");
            entity.Property(e => e.Iva)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("IVA");
            entity.Property(e => e.Notas)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.PorcentajeIva)
                .HasDefaultValue(1900m)
                .HasColumnType("decimal(5, 2)")
                .HasColumnName("PorcentajeIVA");
            entity.Property(e => e.PrecioUnitario).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Subtotal).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Total).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Bodega).WithMany(p => p.PedidoItems)
                .HasForeignKey(d => d.BodegaId)
                .HasConstraintName("FK_PedidoItems_Bodega");

            entity.HasOne(d => d.DespachadorPorNavigation).WithMany(p => p.PedidoItems)
                .HasForeignKey(d => d.DespachadorPor)
                .HasConstraintName("FK__PedidoIte__Despa__45BE5BA9");

            entity.HasOne(d => d.Pedido).WithMany(p => p.PedidoItems)
                .HasForeignKey(d => d.PedidoId)
                .HasConstraintName("FK__PedidoIte__Pedid__40058253");

            entity.HasOne(d => d.Producto).WithMany(p => p.PedidoItems)
                .HasForeignKey(d => d.ProductoId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__PedidoIte__Produ__40F9A68C");
        });

        modelBuilder.Entity<PlanModulo>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__PlanModu__3214EC078A246517");

            entity.HasIndex(e => new { e.PlanId, e.ModuloId }, "UQ__PlanModu__9730C93852864F1E").IsUnique();

            entity.HasOne(d => d.Modulo).WithMany(p => p.PlanModulos)
                .HasForeignKey(d => d.ModuloId)
                .HasConstraintName("FK__PlanModul__Modul__59063A47");

            entity.HasOne(d => d.Plan).WithMany(p => p.PlanModulos)
                .HasForeignKey(d => d.PlanId)
                .HasConstraintName("FK__PlanModul__PlanI__5812160E");
        });

        modelBuilder.Entity<Plane>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Planes__3214EC079FABCCD4");

            entity.HasIndex(e => e.Codigo, "UQ__Planes__06370DACD904A089").IsUnique();

            entity.Property(e => e.Activo).HasDefaultValue(true);
            entity.Property(e => e.Codigo)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Descripcion)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Nombre)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.Orden).HasDefaultValue(0);
            entity.Property(e => e.Precio).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.PrecioAnual).HasColumnType("decimal(18, 2)");
        });

        modelBuilder.Entity<Producto>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Producto__3214EC078F93C295");

            entity.HasIndex(e => new { e.TenantId, e.StockActual, e.StockMinimo }, "IX_Productos_AlertaStock").HasFilter("([Estado]='activo')");

            entity.HasIndex(e => new { e.TenantId, e.Estado, e.Nombre }, "IX_Productos_BusquedaNombre");

            entity.HasIndex(e => e.CategoriaId, "IX_Productos_Categoria");

            entity.HasIndex(e => new { e.TenantId, e.CategoriaId, e.Estado }, "IX_Productos_CategoriaEstado");

            entity.HasIndex(e => new { e.TenantId, e.CodigoBarras }, "IX_Productos_CodigoBarras");

            entity.HasIndex(e => e.CodigoQr, "IX_Productos_CodigoQR");

            entity.HasIndex(e => new { e.TenantId, e.Nombre }, "IX_Productos_Nombre");

            entity.HasIndex(e => new { e.TenantId, e.StockActual, e.StockMinimo }, "IX_Productos_StockBajo");

            entity.HasIndex(e => e.TenantId, "IX_Productos_Tenant");

            entity.HasIndex(e => new { e.TenantId, e.Codigo }, "UQ__Producto__EEF8373AA68EED47").IsUnique();

            entity.Property(e => e.ActualizadoEn).HasColumnType("datetime");
            entity.Property(e => e.Codigo)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.CodigoBarras)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.CodigoQr)
                .HasMaxLength(100)
                .IsUnicode(false)
                .HasColumnName("CodigoQR");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Descripcion)
                .HasMaxLength(1000)
                .IsUnicode(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("activo");
            entity.Property(e => e.Imagen)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Marca)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.Nombre)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.PorcentajeIva)
                .HasDefaultValue(1900m)
                .HasColumnType("decimal(5, 2)")
                .HasColumnName("PorcentajeIVA");
            entity.Property(e => e.PrecioCosto)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)");
            entity.Property(e => e.PrecioVenta)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)");
            entity.Property(e => e.StockActual)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 3)");
            entity.Property(e => e.StockMinimo)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 3)");
            entity.Property(e => e.UnidadMedida)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("unidad");

            entity.HasOne(d => d.Categoria).WithMany(p => p.Productos)
                .HasForeignKey(d => d.CategoriaId)
                .HasConstraintName("FK__Productos__Categ__1CBC4616");

            entity.HasOne(d => d.CreadoPorNavigation).WithMany(p => p.Productos)
                .HasForeignKey(d => d.CreadoPor)
                .HasConstraintName("FK__Productos__Cread__245D67DE");

            entity.HasOne(d => d.Tenant).WithMany(p => p.Productos)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Productos__Tenan__1BC821DD");
        });

        modelBuilder.Entity<ProductoBodega>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Producto__3214EC0744271CC8");

            entity.HasIndex(e => e.BodegaId, "IX_ProductoBodegas_Bodega");

            entity.HasIndex(e => e.ProductoId, "IX_ProductoBodegas_Producto");

            entity.HasIndex(e => new { e.ProductoId, e.BodegaId }, "UQ__Producto__E74A870BBC74E03E").IsUnique();

            entity.Property(e => e.Stock)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 3)");
            entity.Property(e => e.StockMinimo)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 3)");
            entity.Property(e => e.Ubicacion)
                .HasMaxLength(50)
                .IsUnicode(false);

            entity.HasOne(d => d.Bodega).WithMany(p => p.ProductoBodegas)
                .HasForeignKey(d => d.BodegaId)
                .HasConstraintName("FK__ProductoB__Bodeg__57DD0BE4");

            entity.HasOne(d => d.Producto).WithMany(p => p.ProductoBodegas)
                .HasForeignKey(d => d.ProductoId)
                .HasConstraintName("FK__ProductoB__Produ__56E8E7AB");
        });

        modelBuilder.Entity<ProxyPool>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__ProxyPoo__3214EC07883A5CBB");

            entity.ToTable("ProxyPool");

            entity.HasIndex(e => e.Estado, "IX_ProxyPool_Estado");

            entity.HasIndex(e => e.TenantAsignado, "IX_ProxyPool_Tenant");

            entity.Property(e => e.Activo).HasDefaultValue(true);
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Errores).HasDefaultValue(0);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("disponible");
            entity.Property(e => e.Proveedor)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Region)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.UltimaValidacion).HasColumnType("datetime");
            entity.Property(e => e.UltimoUso).HasColumnType("datetime");
            entity.Property(e => e.Url)
                .HasMaxLength(200)
                .IsUnicode(false);

            entity.HasOne(d => d.TenantAsignadoNavigation).WithMany(p => p.ProxyPools)
                .HasForeignKey(d => d.TenantAsignado)
                .HasConstraintName("FK__ProxyPool__Tenan__7A3223E8");
        });

        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__RefreshT__3214EC0746D6B98A");

            entity.HasIndex(e => e.Token, "IX_RefreshTokens_Token");

            entity.HasIndex(e => e.UsuarioId, "IX_RefreshTokens_Usuario");

            entity.HasIndex(e => new { e.Token, e.Revocado, e.Expira }, "IX_RefreshTokens_Validacion");

            entity.HasIndex(e => e.Token, "UQ__RefreshT__1EB4F817DC59BAA0").IsUnique();

            entity.Property(e => e.CreadoDesdeIp)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("CreadoDesdeIP");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Expira).HasColumnType("datetime");
            entity.Property(e => e.ReemplazadoPor)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Revocado).HasDefaultValue(false);
            entity.Property(e => e.Token)
                .HasMaxLength(500)
                .IsUnicode(false);

            entity.HasOne(d => d.Usuario).WithMany(p => p.RefreshTokens)
                .HasForeignKey(d => d.UsuarioId)
                .HasConstraintName("FK__RefreshTo__Usuar__02FC7413");
        });

        modelBuilder.Entity<ReporteEnvio>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__ReporteE__3214EC071D51C7E3");

            entity.HasIndex(e => e.ReporteProgramadoId, "IX_ReporteEnvios_Reporte");

            entity.Property(e => e.ArchivoUrl)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.EmailsEnviados)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.EnviadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.ErrorMensaje)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false);

            entity.HasOne(d => d.ReporteProgramado).WithMany(p => p.ReporteEnvios)
                .HasForeignKey(d => d.ReporteProgramadoId)
                .HasConstraintName("FK__ReporteEn__Repor__1B9317B3");
        });

        modelBuilder.Entity<ReportesProgramado>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Reportes__3214EC07C45CC5ED");

            entity.HasIndex(e => e.ProximaEjecucion, "IX_ReportesProgramados_Proxima").HasFilter("([Estado]='activo')");

            entity.HasIndex(e => e.TenantId, "IX_ReportesProgramados_Tenant");

            entity.Property(e => e.ActualizadoEn).HasColumnType("datetime");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Descripcion)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.EmailsDestino)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("activo");
            entity.Property(e => e.Formato)
                .HasMaxLength(10)
                .IsUnicode(false)
                .HasDefaultValue("pdf");
            entity.Property(e => e.Frecuencia)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.Hora).HasDefaultValue(new TimeOnly(8, 0, 0));
            entity.Property(e => e.Nombre)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.ProximaEjecucion).HasColumnType("datetime");
            entity.Property(e => e.TipoReporte)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.UltimaEjecucion).HasColumnType("datetime");
            entity.Property(e => e.UltimoError)
                .HasMaxLength(500)
                .IsUnicode(false);

            entity.HasOne(d => d.CreadoPorNavigation).WithMany(p => p.ReportesProgramados)
                .HasForeignKey(d => d.CreadoPor)
                .HasConstraintName("FK__ReportesP__Cread__17C286CF");

            entity.HasOne(d => d.Tenant).WithMany(p => p.ReportesProgramados)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__ReportesP__Tenan__13F1F5EB");
        });

        modelBuilder.Entity<SuperAdmin>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__SuperAdm__3214EC07420EC467");

            entity.HasIndex(e => e.Email, "IX_SuperAdmins_Email");

            entity.HasIndex(e => e.Email, "UQ__SuperAdm__A9D10534B06F8600").IsUnique();

            entity.Property(e => e.BloqueadoHasta).HasColumnType("datetime");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Email)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("activo");
            entity.Property(e => e.IntentosFallidos).HasDefaultValue(0);
            entity.Property(e => e.Nombre)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.PasswordHash)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Rol)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasDefaultValue("admin");
            entity.Property(e => e.UltimoAcceso).HasColumnType("datetime");
        });

        modelBuilder.Entity<SuperAdminRefreshToken>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__SuperAdm__3214EC073E3E976B");

            entity.HasIndex(e => e.Token, "IX_SuperAdminRefreshTokens_Token");

            entity.HasIndex(e => e.Token, "UQ__SuperAdm__1EB4F81746D01200").IsUnique();

            entity.Property(e => e.CreadoDesdeIp)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("CreadoDesdeIP");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Expira).HasColumnType("datetime");
            entity.Property(e => e.Revocado).HasDefaultValue(false);
            entity.Property(e => e.Token)
                .HasMaxLength(500)
                .IsUnicode(false);

            entity.HasOne(d => d.SuperAdmin).WithMany(p => p.SuperAdminRefreshTokens)
                .HasForeignKey(d => d.SuperAdminId)
                .HasConstraintName("FK__SuperAdmi__Super__0F624AF8");
        });

        modelBuilder.Entity<Suscripcione>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Suscripc__3214EC07D50AE7B5");

            entity.HasIndex(e => e.Estado, "IX_Suscripciones_Estado");

            entity.HasIndex(e => e.TenantId, "IX_Suscripciones_Tenant");

            entity.Property(e => e.ActualizadoEn).HasColumnType("datetime");
            entity.Property(e => e.CanceladoEn).HasColumnType("datetime");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.DescuentoPorcentaje)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(5, 2)");
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("activa");
            entity.Property(e => e.MotivoCancelacion)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.PeriodoFacturacion)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("mensual");
            entity.Property(e => e.WompiSubscriptionId)
                .HasMaxLength(100)
                .IsUnicode(false);

            entity.HasOne(d => d.Plan).WithMany(p => p.Suscripciones)
                .HasForeignKey(d => d.PlanId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Suscripci__PlanI__619B8048");

            entity.HasOne(d => d.Tenant).WithMany(p => p.Suscripciones)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Suscripci__Tenan__60A75C0F");
        });

        modelBuilder.Entity<Tenant>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Tenants__3214EC0730300187");

            entity.HasIndex(e => e.Codigo, "IX_Tenants_Codigo");

            entity.HasIndex(e => e.Estado, "IX_Tenants_Estado");

            entity.HasIndex(e => e.Codigo, "UQ__Tenants__06370DACEEF8BF33").IsUnique();

            entity.Property(e => e.ActualizadoEn).HasColumnType("datetime");
            entity.Property(e => e.Codigo)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Direccion)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Email)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("activo");
            entity.Property(e => e.Logo)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Nit)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasColumnName("NIT");
            entity.Property(e => e.Nombre)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.Telefono)
                .HasMaxLength(50)
                .IsUnicode(false);
        });

        modelBuilder.Entity<TenantConfiguracion>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__TenantCo__3214EC070B76936C");

            entity.ToTable("TenantConfiguracion");

            entity.HasIndex(e => e.TenantId, "IX_TenantConfig_Tenant");

            entity.HasIndex(e => new { e.TenantId, e.Clave }, "UQ__TenantCo__301AC601A708DA94").IsUnique();

            entity.Property(e => e.Clave)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.Descripcion)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Tipo)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("string");

            entity.HasOne(d => d.Tenant).WithMany(p => p.TenantConfiguracions)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__TenantCon__Tenan__756D6ECB");
        });

        modelBuilder.Entity<TenantModulo>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__TenantMo__3214EC07E8F66990");

            entity.HasIndex(e => e.TenantId, "IX_TenantModulos_Tenant");

            entity.HasIndex(e => new { e.TenantId, e.ModuloId }, "UQ__TenantMo__CCF7AC6E3E34E28E").IsUnique();

            entity.Property(e => e.FechaActivacion).HasColumnType("datetime");
            entity.Property(e => e.Habilitado).HasDefaultValue(true);

            entity.HasOne(d => d.Modulo).WithMany(p => p.TenantModulos)
                .HasForeignKey(d => d.ModuloId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__TenantMod__Modul__75A278F5");

            entity.HasOne(d => d.Tenant).WithMany(p => p.TenantModulos)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__TenantMod__Tenan__74AE54BC");
        });

        modelBuilder.Entity<Transferencia>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Transfer__3214EC07460C2905");

            entity.HasIndex(e => e.TenantId, "IX_Transferencias_Tenant");

            entity.Property(e => e.CompletadoEn).HasColumnType("datetime");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("pendiente");
            entity.Property(e => e.Notas)
                .HasMaxLength(500)
                .IsUnicode(false);

            entity.HasOne(d => d.BodegaDestino).WithMany(p => p.TransferenciaBodegaDestinos)
                .HasForeignKey(d => d.BodegaDestinoId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Transfere__Bodeg__5E8A0973");

            entity.HasOne(d => d.BodegaOrigen).WithMany(p => p.TransferenciaBodegaOrigens)
                .HasForeignKey(d => d.BodegaOrigenId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Transfere__Bodeg__5D95E53A");

            entity.HasOne(d => d.CreadoPorNavigation).WithMany(p => p.Transferencia)
                .HasForeignKey(d => d.CreadoPor)
                .HasConstraintName("FK__Transfere__Cread__607251E5");

            entity.HasOne(d => d.Tenant).WithMany(p => p.Transferencia)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Transfere__Tenan__5CA1C101");
        });

        modelBuilder.Entity<TransferenciaItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Transfer__3214EC07FF217CB7");

            entity.Property(e => e.CantidadRecibida).HasColumnType("decimal(18, 3)");
            entity.Property(e => e.CantidadSolicitada).HasColumnType("decimal(18, 3)");
            entity.Property(e => e.Notas)
                .HasMaxLength(200)
                .IsUnicode(false);

            entity.HasOne(d => d.Producto).WithMany(p => p.TransferenciaItems)
                .HasForeignKey(d => d.ProductoId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Transfere__Produ__65370702");

            entity.HasOne(d => d.Transferencia).WithMany(p => p.TransferenciaItems)
                .HasForeignKey(d => d.TransferenciaId)
                .HasConstraintName("FK__Transfere__Trans__6442E2C9");
        });

        modelBuilder.Entity<Usuario>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Usuarios__3214EC0736A1FFC3");

            entity.HasIndex(e => e.Email, "IX_Usuarios_Email");

            entity.HasIndex(e => new { e.Email, e.Estado }, "IX_Usuarios_Login");

            entity.HasIndex(e => new { e.ProviderAuth, e.ProviderUserId }, "IX_Usuarios_Provider");

            entity.HasIndex(e => e.TenantId, "IX_Usuarios_Tenant");

            entity.HasIndex(e => new { e.TenantId, e.Email }, "UQ__Usuarios__640657B3DC1C03BF").IsUnique();

            entity.Property(e => e.ActualizadoEn).HasColumnType("datetime");
            entity.Property(e => e.Avatar)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.BloqueadoHasta).HasColumnType("datetime");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Email)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.EmailVerificado).HasDefaultValue(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("activo");
            entity.Property(e => e.IntentosFallidos).HasDefaultValue(0);
            entity.Property(e => e.Nombre)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.PasswordHash)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.ProviderAuth)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.ProviderUserId)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.ResetPasswordExpira).HasColumnType("datetime");
            entity.Property(e => e.ResetPasswordToken)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.Rol)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasDefaultValue("vendedor");
            entity.Property(e => e.Telefono)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.UltimoAcceso).HasColumnType("datetime");

            entity.HasOne(d => d.Tenant).WithMany(p => p.Usuarios)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Usuarios__Tenant__7A672E12");
        });

        modelBuilder.Entity<WhatsAppConversacione>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__WhatsApp__3214EC07AED81786");

            entity.HasIndex(e => new { e.TenantId, e.Estado, e.UltimoMensajeEn }, "IX_WhatsAppConversaciones_Activas")
                .IsDescending(false, false, true)
                .HasFilter("([Estado]='abierta')");

            entity.HasIndex(e => e.ClienteId, "IX_WhatsAppConversaciones_Cliente");

            entity.HasIndex(e => new { e.TenantId, e.NumeroWhatsapp }, "IX_WhatsAppConversaciones_Numero");

            entity.HasIndex(e => e.TenantId, "IX_WhatsAppConversaciones_Tenant");

            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("abierta");
            entity.Property(e => e.MensajesNoLeidos).HasDefaultValue(0);
            entity.Property(e => e.NombreContacto)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.NumeroWhatsapp)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.UltimoMensajeEn).HasColumnType("datetime");

            entity.HasOne(d => d.Cliente).WithMany(p => p.WhatsAppConversaciones)
                .HasForeignKey(d => d.ClienteId)
                .HasConstraintName("FK__WhatsAppC__Clien__09746778");

            entity.HasOne(d => d.Tenant).WithMany(p => p.WhatsAppConversaciones)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__WhatsAppC__Tenan__0880433F");
        });

        modelBuilder.Entity<WhatsAppMensaje>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__WhatsApp__3214EC07E6C07410");

            entity.HasIndex(e => new { e.ConversacionId, e.CreadoEn }, "IX_WhatsAppMensajes_Conversacion");

            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.Direccion)
                .HasMaxLength(10)
                .IsUnicode(false);
            entity.Property(e => e.ErrorMensaje)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.MediaUrl)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.MimeType)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.NombreArchivo)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.Tipo)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("texto");
            entity.Property(e => e.WaMessageId)
                .HasMaxLength(100)
                .IsUnicode(false);

            entity.HasOne(d => d.Conversacion).WithMany(p => p.WhatsAppMensajes)
                .HasForeignKey(d => d.ConversacionId)
                .HasConstraintName("FK__WhatsAppM__Conve__0F2D40CE");
        });

        modelBuilder.Entity<WhatsAppSesione>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__WhatsApp__3214EC07B8D153FE");

            entity.HasIndex(e => e.TenantId, "IX_WhatsAppSesiones_Tenant");

            entity.HasIndex(e => e.TenantId, "UQ__WhatsApp__2E9B47E0C4313493").IsUnique();

            entity.Property(e => e.ActualizadoEn).HasColumnType("datetime");
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.ErrorMensaje)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("desconectado");
            entity.Property(e => e.MensajesHoy).HasDefaultValue(0);
            entity.Property(e => e.NombrePerfil)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.Numero)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.Qrcode).HasColumnName("QRCode");
            entity.Property(e => e.Qrexpira)
                .HasColumnType("datetime")
                .HasColumnName("QRExpira");
            entity.Property(e => e.RateLimitPorHora).HasDefaultValue(30);
            entity.Property(e => e.UltimaConexion).HasColumnType("datetime");

            entity.HasOne(d => d.Proxy).WithMany(p => p.WhatsAppSesiones)
                .HasForeignKey(d => d.ProxyId)
                .HasConstraintName("FK__WhatsAppS__Proxy__02C769E9");

            entity.HasOne(d => d.Tenant).WithOne(p => p.WhatsAppSesione)
                .HasForeignKey<WhatsAppSesione>(d => d.TenantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__WhatsAppS__Tenan__00DF2177");
        });

        modelBuilder.Entity<ConfiguracionGlobal>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__ConfiguracionesGlobales__3214EC07");

            entity.ToTable("ConfiguracionesGlobales");

            entity.HasIndex(e => e.Clave, "UQ__ConfiguracionesGlobales__Clave").IsUnique();

            entity.Property(e => e.Clave)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.Valor)
                .HasMaxLength(4000)
                .IsUnicode(false);
            entity.Property(e => e.Descripcion)
                .HasMaxLength(500)
                .IsUnicode(false);
            entity.Property(e => e.EsSecreto).HasDefaultValue(false);
            entity.Property(e => e.CreadoEn)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.ActualizadoEn)
                .HasColumnType("datetime");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
