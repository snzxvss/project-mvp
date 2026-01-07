using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Data;
using MVP.Data.Entities;

namespace MVP.Core.Services.SuperAdmin;

public class SuperAdminProxyService : ISuperAdminProxyService
{
    private readonly MVPContext _context;

    public SuperAdminProxyService(MVPContext context)
    {
        _context = context;
    }

    public async Task<PaginacionResultado<ProxyPoolDto>> ObtenerTodosAsync(
        int pageNumber = 1, int pageSize = 20, string? estado = null)
    {
        var query = _context.ProxyPools
            .AsNoTracking()
            .Include(p => p.TenantAsignadoNavigation)
            .AsQueryable();

        if (!string.IsNullOrEmpty(estado))
            query = query.Where(p => p.Estado == estado);

        var totalItems = await query.CountAsync();
        var totalPages = (int)Math.Ceiling(totalItems / (double)pageSize);

        var proxies = await query
            .OrderByDescending(p => p.CreadoEn)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new ProxyPoolDto
            {
                Id = p.Id,
                Url = p.Url,
                Proveedor = p.Proveedor,
                Region = p.Region,
                Estado = p.Estado ?? "disponible",
                TenantAsignadoId = p.TenantAsignado,
                TenantAsignadoNombre = p.TenantAsignadoNavigation != null ? p.TenantAsignadoNavigation.Nombre : null,
                Latencia = p.Latencia,
                Errores = p.Errores,
                UltimaValidacion = p.UltimaValidacion,
                FechaCreacion = p.CreadoEn ?? DateTime.MinValue
            })
            .ToListAsync();

        return new PaginacionResultado<ProxyPoolDto>
        {
            Items = proxies,
            PageNumber = pageNumber,
            PageSize = pageSize,
            TotalCount = totalItems
        };
    }

    public async Task<ProxyPoolDto?> ObtenerPorIdAsync(int id)
    {
        return await _context.ProxyPools
            .AsNoTracking()
            .Include(p => p.TenantAsignadoNavigation)
            .Where(p => p.Id == id)
            .Select(p => new ProxyPoolDto
            {
                Id = p.Id,
                Url = p.Url,
                Proveedor = p.Proveedor,
                Region = p.Region,
                Estado = p.Estado ?? "disponible",
                TenantAsignadoId = p.TenantAsignado,
                TenantAsignadoNombre = p.TenantAsignadoNavigation != null ? p.TenantAsignadoNavigation.Nombre : null,
                Latencia = p.Latencia,
                Errores = p.Errores,
                UltimaValidacion = p.UltimaValidacion,
                FechaCreacion = p.CreadoEn ?? DateTime.MinValue
            })
            .FirstOrDefaultAsync();
    }

    public async Task<ProxyPoolDto> CrearAsync(ProxyPoolCrearDto dto)
    {
        // Verificar si ya existe
        var existe = await _context.ProxyPools.AnyAsync(p => p.Url == dto.Url);
        if (existe)
            throw new InvalidOperationException("Ya existe un proxy con esta URL");

        var proxy = new ProxyPool
        {
            Url = dto.Url,
            Proveedor = dto.Proveedor,
            Region = dto.Region,
            Estado = "disponible",
            Activo = true,
            Errores = 0,
            CreadoEn = DateTime.UtcNow
        };

        _context.ProxyPools.Add(proxy);
        await _context.SaveChangesAsync();

        return (await ObtenerPorIdAsync(proxy.Id))!;
    }

    public async Task<ProxyPoolDto> ActualizarAsync(int id, ProxyPoolActualizarDto dto)
    {
        var proxy = await _context.ProxyPools.FindAsync(id);
        if (proxy == null)
            throw new InvalidOperationException("Proxy no encontrado");

        proxy.Url = dto.Url;
        proxy.Proveedor = dto.Proveedor;
        proxy.Region = dto.Region;
        proxy.Estado = dto.Estado;

        await _context.SaveChangesAsync();

        return (await ObtenerPorIdAsync(id))!;
    }

    public async Task EliminarAsync(int id)
    {
        var proxy = await _context.ProxyPools.FindAsync(id);
        if (proxy == null)
            throw new InvalidOperationException("Proxy no encontrado");

        // Verificar si esta en uso
        var enUso = await _context.WhatsAppSesiones.AnyAsync(s => s.ProxyId == id);
        if (enUso)
            throw new InvalidOperationException("El proxy esta en uso por una sesion de WhatsApp");

        _context.ProxyPools.Remove(proxy);
        await _context.SaveChangesAsync();
    }

    public async Task<ProxyImportResultDto> ImportarAsync(ProxyImportDto dto)
    {
        var resultado = new ProxyImportResultDto();
        var urlsExistentes = await _context.ProxyPools.Select(p => p.Url).ToListAsync();

        foreach (var proxyDto in dto.Proxies)
        {
            if (urlsExistentes.Contains(proxyDto.Url))
            {
                resultado.Duplicados++;
                resultado.Mensajes.Add($"Duplicado: {proxyDto.Url}");
                continue;
            }

            try
            {
                var proxy = new ProxyPool
                {
                    Url = proxyDto.Url,
                    Proveedor = proxyDto.Proveedor,
                    Region = proxyDto.Region,
                    Estado = "disponible",
                    Activo = true,
                    Errores = 0,
                    CreadoEn = DateTime.UtcNow
                };

                _context.ProxyPools.Add(proxy);
                urlsExistentes.Add(proxyDto.Url);
                resultado.Importados++;
            }
            catch (Exception ex)
            {
                resultado.Errores++;
                resultado.Mensajes.Add($"Error en {proxyDto.Url}: {ex.Message}");
            }
        }

        await _context.SaveChangesAsync();
        return resultado;
    }

    public async Task<ProxyValidacionResultDto> ValidarAsync(int id)
    {
        var proxy = await _context.ProxyPools.FindAsync(id);
        if (proxy == null)
            throw new InvalidOperationException("Proxy no encontrado");

        // Por ahora, simulamos la validacion
        // En produccion, esto deberia hacer una conexion real al proxy
        var random = new Random();
        var exitoso = random.Next(100) > 10; // 90% exito
        var latencia = exitoso ? random.Next(50, 500) : (int?)null;

        proxy.UltimaValidacion = DateTime.UtcNow;
        if (exitoso)
        {
            proxy.Latencia = latencia;
            proxy.Estado = "disponible";
        }
        else
        {
            proxy.Errores = (proxy.Errores ?? 0) + 1;
            if (proxy.Errores >= 3)
                proxy.Estado = "error";
        }

        await _context.SaveChangesAsync();

        return new ProxyValidacionResultDto
        {
            Exitoso = exitoso,
            Latencia = latencia,
            Error = exitoso ? null : "No se pudo conectar al proxy"
        };
    }

    public async Task LiberarAsync(int id)
    {
        var proxy = await _context.ProxyPools.FindAsync(id);
        if (proxy == null)
            throw new InvalidOperationException("Proxy no encontrado");

        proxy.TenantAsignado = null;
        proxy.Estado = "disponible";

        // Desasociar de sesiones WhatsApp
        var sesiones = await _context.WhatsAppSesiones
            .Where(s => s.ProxyId == id)
            .ToListAsync();

        foreach (var sesion in sesiones)
        {
            sesion.ProxyId = null;
        }

        await _context.SaveChangesAsync();
    }
}
