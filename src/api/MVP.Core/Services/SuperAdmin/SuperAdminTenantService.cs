using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Data;
using MVP.Data.Entities;

namespace MVP.Core.Services.SuperAdmin;

public class SuperAdminTenantService : ISuperAdminTenantService
{
    private readonly MVPContext _context;
    private readonly IConfiguration _configuration;

    public SuperAdminTenantService(MVPContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    public async Task<PaginacionResultado<TenantListDto>> ObtenerTodosAsync(
        int pageNumber = 1, int pageSize = 20, string? busqueda = null, string? estado = null)
    {
        var query = _context.Tenants.AsNoTracking();

        if (!string.IsNullOrEmpty(busqueda))
        {
            query = query.Where(t => t.Nombre.Contains(busqueda) ||
                                     t.Codigo.Contains(busqueda) ||
                                     (t.Nit != null && t.Nit.Contains(busqueda)));
        }

        if (!string.IsNullOrEmpty(estado))
        {
            query = query.Where(t => t.Estado == estado);
        }

        var totalItems = await query.CountAsync();
        var totalPages = (int)Math.Ceiling(totalItems / (double)pageSize);

        var tenants = await query
            .OrderByDescending(t => t.CreadoEn)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new TenantListDto
            {
                Id = t.Id,
                Codigo = t.Codigo,
                Nombre = t.Nombre,
                Nit = t.Nit,
                Estado = t.Estado ?? "activo",
                PlanActual = t.Suscripciones
                    .Where(s => s.Estado == "activa")
                    .OrderByDescending(s => s.FechaInicio)
                    .Select(s => s.Plan.Nombre)
                    .FirstOrDefault(),
                TotalUsuarios = t.Usuarios.Count,
                UltimoAcceso = t.Usuarios.Max(u => u.UltimoAcceso),
                FechaCreacion = t.CreadoEn ?? DateTime.MinValue
            })
            .ToListAsync();

        return new PaginacionResultado<TenantListDto>
        {
            Items = tenants,
            PageNumber = pageNumber,
            PageSize = pageSize,
            TotalCount = totalItems
        };
    }

    public async Task<TenantDetalleDto?> ObtenerPorIdAsync(int id)
    {
        var tenant = await _context.Tenants
            .AsNoTracking()
            .Include(t => t.Usuarios)
            .Include(t => t.Productos)
            .Include(t => t.Pedidos)
            .Include(t => t.Clientes)
            .Include(t => t.Suscripciones)
                .ThenInclude(s => s.Plan)
            .Include(t => t.WhatsAppSesione)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (tenant == null) return null;

        var suscripcionActiva = tenant.Suscripciones
            .Where(s => s.Estado == "activa")
            .OrderByDescending(s => s.FechaInicio)
            .FirstOrDefault();

        return new TenantDetalleDto
        {
            Id = tenant.Id,
            Codigo = tenant.Codigo,
            Nombre = tenant.Nombre,
            Nit = tenant.Nit,
            Telefono = tenant.Telefono,
            Email = tenant.Email,
            Direccion = tenant.Direccion,
            Logo = tenant.Logo,
            Estado = tenant.Estado ?? "activo",
            UltimoAcceso = tenant.Usuarios.Max(u => u.UltimoAcceso),
            FechaCreacion = tenant.CreadoEn ?? DateTime.MinValue,
            TotalUsuarios = tenant.Usuarios.Count,
            TotalProductos = tenant.Productos.Count,
            TotalPedidos = tenant.Pedidos.Count,
            TotalClientes = tenant.Clientes.Count,
            SuscripcionActual = suscripcionActiva == null ? null : new SuscripcionDetalleDto
            {
                Id = suscripcionActiva.Id,
                PlanId = suscripcionActiva.PlanId,
                PlanNombre = suscripcionActiva.Plan.Nombre,
                PrecioMensual = suscripcionActiva.Plan.Precio,
                FechaInicio = suscripcionActiva.FechaInicio,
                FechaFin = suscripcionActiva.FechaFin,
                Estado = suscripcionActiva.Estado ?? "activa",
                LimiteUsuarios = suscripcionActiva.Plan.MaxUsuarios,
                LimiteProductos = suscripcionActiva.Plan.MaxProductos
            },
            WhatsAppSesion = tenant.WhatsAppSesione == null ? null : new WhatsAppSesionResumenDto
            {
                Id = tenant.WhatsAppSesione.Id,
                Numero = tenant.WhatsAppSesione.Numero,
                Estado = tenant.WhatsAppSesione.Estado ?? "desconectado",
                UltimaConexion = tenant.WhatsAppSesione.UltimaConexion
            }
        };
    }

    public async Task<TenantDetalleDto> CrearAsync(TenantCrearDto dto)
    {
        // Verificar email unico
        var existeEmail = await _context.Usuarios
            .IgnoreQueryFilters()
            .AnyAsync(u => u.Email == dto.AdminEmail);

        if (existeEmail)
            throw new InvalidOperationException($"Ya existe un usuario con el email {dto.AdminEmail}");

        // Crear tenant
        var tenant = new Tenant
        {
            Codigo = GenerarCodigoTenant(dto.Nombre),
            Nombre = dto.Nombre,
            Nit = dto.Nit,
            Email = dto.Email,
            Telefono = dto.Telefono,
            Direccion = dto.Direccion,
            Estado = "activo",
            CreadoEn = DateTime.UtcNow
        };

        _context.Tenants.Add(tenant);
        await _context.SaveChangesAsync();

        // Crear usuario admin
        var usuario = new Usuario
        {
            TenantId = tenant.Id,
            Email = dto.AdminEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.AdminPassword),
            Nombre = dto.AdminNombre,
            Rol = "admin",
            Estado = "activo",
            EmailVerificado = true,
            CreadoEn = DateTime.UtcNow
        };

        _context.Usuarios.Add(usuario);

        // Crear suscripcion
        var suscripcion = new Suscripcione
        {
            TenantId = tenant.Id,
            PlanId = dto.PlanId,
            FechaInicio = DateOnly.FromDateTime(DateTime.UtcNow),
            FechaFin = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(30)),
            Estado = "activa",
            CreadoEn = DateTime.UtcNow
        };

        _context.Suscripciones.Add(suscripcion);
        await _context.SaveChangesAsync();

        return (await ObtenerPorIdAsync(tenant.Id))!;
    }

    public async Task<TenantDetalleDto> ActualizarAsync(int id, TenantActualizarDto dto)
    {
        var tenant = await _context.Tenants.FindAsync(id);
        if (tenant == null)
            throw new InvalidOperationException("Tenant no encontrado");

        tenant.Nombre = dto.Nombre;
        tenant.Nit = dto.Nit;
        tenant.Email = dto.Email;
        tenant.Telefono = dto.Telefono;
        tenant.Direccion = dto.Direccion;
        tenant.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return (await ObtenerPorIdAsync(id))!;
    }

    public async Task<TenantDetalleDto> CambiarEstadoAsync(int id, TenantCambiarEstadoDto dto)
    {
        var tenant = await _context.Tenants.FindAsync(id);
        if (tenant == null)
            throw new InvalidOperationException("Tenant no encontrado");

        tenant.Estado = dto.Estado;
        tenant.ActualizadoEn = DateTime.UtcNow;

        // Si se suspende o cancela, actualizar suscripcion
        if (dto.Estado == "suspendido" || dto.Estado == "cancelado")
        {
            var suscripcion = await _context.Suscripciones
                .Where(s => s.TenantId == id && s.Estado == "activa")
                .FirstOrDefaultAsync();

            if (suscripcion != null)
            {
                suscripcion.Estado = dto.Estado == "cancelado" ? "cancelada" : "suspendida";
                suscripcion.CanceladoEn = DateTime.UtcNow;
                suscripcion.MotivoCancelacion = dto.Motivo;
            }
        }

        await _context.SaveChangesAsync();

        return (await ObtenerPorIdAsync(id))!;
    }

    public async Task<string> ImpersonarAsync(int tenantId)
    {
        var tenant = await _context.Tenants
            .Include(t => t.Usuarios)
            .FirstOrDefaultAsync(t => t.Id == tenantId);

        if (tenant == null)
            throw new InvalidOperationException("Tenant no encontrado");

        var admin = tenant.Usuarios.FirstOrDefault(u => u.Rol == "admin");
        if (admin == null)
            throw new InvalidOperationException("No hay usuario admin en este tenant");

        // Generar token temporal para el admin del tenant
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(GetJwtKey()));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, admin.Id.ToString()),
            new(ClaimTypes.Email, admin.Email),
            new(ClaimTypes.Name, admin.Nombre),
            new(ClaimTypes.Role, admin.Rol),
            new("tenant_id", admin.TenantId.ToString()),
            new("impersonado", "true")
        };

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddHours(1),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private string GetJwtKey()
    {
        return _configuration["Jwt:Key"] ?? "MvpSecretKey2024!@#$%^&*()_+SuperSecure123456789";
    }

    private static string GenerarCodigoTenant(string nombre)
    {
        var codigo = new string(nombre
            .ToUpper()
            .Where(char.IsLetterOrDigit)
            .Take(6)
            .ToArray());

        return $"{codigo}{DateTime.UtcNow:mmss}";
    }
}
