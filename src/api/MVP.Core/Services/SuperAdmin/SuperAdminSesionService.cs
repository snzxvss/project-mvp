using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Data;

namespace MVP.Core.Services.SuperAdmin;

public class SuperAdminSesionService : ISuperAdminSesionService
{
    private readonly MVPContext _context;

    public SuperAdminSesionService(MVPContext context)
    {
        _context = context;
    }

    public async Task<PaginacionResultado<WhatsAppSesionDto>> ObtenerTodosAsync(
        int pageNumber = 1, int pageSize = 20, string? estado = null)
    {
        var query = _context.WhatsAppSesiones
            .AsNoTracking()
            .Include(s => s.Tenant)
            .Include(s => s.Proxy)
            .AsQueryable();

        if (!string.IsNullOrEmpty(estado))
            query = query.Where(s => s.Estado == estado);

        var totalItems = await query.CountAsync();
        var totalPages = (int)Math.Ceiling(totalItems / (double)pageSize);

        var sesiones = await query
            .OrderByDescending(s => s.UltimaConexion)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(s => new WhatsAppSesionDto
            {
                Id = s.Id,
                TenantId = s.TenantId,
                TenantNombre = s.Tenant.Nombre,
                Numero = s.Numero,
                Estado = s.Estado ?? "desconectado",
                ProxyId = s.ProxyId,
                ProxyUrl = s.Proxy != null ? s.Proxy.Url : null,
                Qrcode = s.Qrcode,
                UltimaConexion = s.UltimaConexion,
                UltimoMensaje = null,
                MensajesEnviados = s.MensajesHoy ?? 0,
                MensajesRecibidos = 0,
                FechaCreacion = s.CreadoEn ?? DateTime.MinValue
            })
            .ToListAsync();

        return new PaginacionResultado<WhatsAppSesionDto>
        {
            Items = sesiones,
            PageNumber = pageNumber,
            PageSize = pageSize,
            TotalCount = totalItems
        };
    }

    public async Task<WhatsAppSesionDto?> ObtenerPorIdAsync(int id)
    {
        return await _context.WhatsAppSesiones
            .AsNoTracking()
            .Include(s => s.Tenant)
            .Include(s => s.Proxy)
            .Where(s => s.Id == id)
            .Select(s => new WhatsAppSesionDto
            {
                Id = s.Id,
                TenantId = s.TenantId,
                TenantNombre = s.Tenant.Nombre,
                Numero = s.Numero,
                Estado = s.Estado ?? "desconectado",
                ProxyId = s.ProxyId,
                ProxyUrl = s.Proxy != null ? s.Proxy.Url : null,
                Qrcode = s.Qrcode,
                UltimaConexion = s.UltimaConexion,
                UltimoMensaje = null,
                MensajesEnviados = s.MensajesHoy ?? 0,
                MensajesRecibidos = 0,
                FechaCreacion = s.CreadoEn ?? DateTime.MinValue
            })
            .FirstOrDefaultAsync();
    }

    public async Task<WhatsAppEstadisticasDto> ObtenerEstadisticasAsync()
    {
        var sesiones = await _context.WhatsAppSesiones
            .AsNoTracking()
            .ToListAsync();

        var proxies = await _context.ProxyPools
            .AsNoTracking()
            .ToListAsync();

        return new WhatsAppEstadisticasDto
        {
            TotalSesiones = sesiones.Count,
            SesionesConectadas = sesiones.Count(s => s.Estado == "conectado"),
            SesionesDesconectadas = sesiones.Count(s => s.Estado == "desconectado"),
            SesionesConError = sesiones.Count(s => s.Estado == "error"),
            ProxiesDisponibles = proxies.Count(p => p.Estado == "disponible"),
            ProxiesEnUso = proxies.Count(p => p.TenantAsignado != null),
            MensajesTotalesHoy = sesiones.Sum(s => s.MensajesHoy ?? 0),
            MensajesTotalesMes = 0 // TODO: Calcular desde tabla de mensajes
        };
    }

    public async Task DesconectarAsync(int id)
    {
        var sesion = await _context.WhatsAppSesiones.FindAsync(id);
        if (sesion == null)
            throw new InvalidOperationException("Sesion no encontrada");

        sesion.Estado = "desconectado";
        sesion.SessionData = null;
        sesion.Qrcode = null;
        sesion.ActualizadoEn = DateTime.UtcNow;

        // Liberar proxy si tiene uno asignado
        if (sesion.ProxyId.HasValue)
        {
            var proxy = await _context.ProxyPools.FindAsync(sesion.ProxyId.Value);
            if (proxy != null)
            {
                proxy.TenantAsignado = null;
                proxy.Estado = "disponible";
            }
            sesion.ProxyId = null;
        }

        await _context.SaveChangesAsync();

        // TODO: Llamar al servicio Node.js para cerrar la conexion real
    }

    public async Task<WhatsAppSesionDto> RotarProxyAsync(int id, WhatsAppRotarProxyDto dto)
    {
        var sesion = await _context.WhatsAppSesiones.FindAsync(id);
        if (sesion == null)
            throw new InvalidOperationException("Sesion no encontrada");

        // Liberar proxy actual
        if (sesion.ProxyId.HasValue)
        {
            var proxyActual = await _context.ProxyPools.FindAsync(sesion.ProxyId.Value);
            if (proxyActual != null)
            {
                proxyActual.TenantAsignado = null;
                proxyActual.Estado = "disponible";
            }
        }

        // Asignar nuevo proxy
        int? nuevoProxyId = dto.NuevoProxyId;
        if (!nuevoProxyId.HasValue)
        {
            // Buscar uno disponible automaticamente
            var proxyDisponible = await _context.ProxyPools
                .Where(p => p.Estado == "disponible" && p.TenantAsignado == null)
                .OrderBy(p => p.Latencia)
                .FirstOrDefaultAsync();

            nuevoProxyId = proxyDisponible?.Id;
        }

        if (nuevoProxyId.HasValue)
        {
            var nuevoProxy = await _context.ProxyPools.FindAsync(nuevoProxyId.Value);
            if (nuevoProxy != null)
            {
                nuevoProxy.TenantAsignado = sesion.TenantId;
                nuevoProxy.Estado = "en_uso";
                nuevoProxy.UltimoUso = DateTime.UtcNow;
                sesion.ProxyId = nuevoProxy.Id;
            }
        }

        sesion.ActualizadoEn = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        // TODO: Llamar al servicio Node.js para reconectar con nuevo proxy

        return (await ObtenerPorIdAsync(id))!;
    }
}
