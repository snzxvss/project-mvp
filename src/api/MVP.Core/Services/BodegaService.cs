using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Bodegas;
using MVP.Core.Services.Interfaces;
using MVP.Data;
using MVP.Data.Entities;
using MVP.Data.Services;

namespace MVP.Core.Services;

public class BodegaService : IBodegaService
{
    private readonly MVPContext _context;
    private readonly ITenantService _tenantService;

    public BodegaService(MVPContext context, ITenantService tenantService)
    {
        _context = context;
        _tenantService = tenantService;
    }

    private int GetTenantId()
    {
        var tenantId = _tenantService.TenantId;
        if (tenantId == null)
            throw new InvalidOperationException("Tenant no configurado");
        return tenantId.Value;
    }

    private async Task<string> ObtenerCodigoPlanAsync(int tenantId)
    {
        var suscripcion = await _context.Suscripciones
            .Include(s => s.Plan)
            .Where(s => s.TenantId == tenantId && s.Estado == "activa")
            .OrderByDescending(s => s.FechaInicio)
            .FirstOrDefaultAsync();

        return suscripcion?.Plan?.Codigo?.ToLower() ?? "basico";
    }

    private int ObtenerLimiteBodegas(string codigoPlan)
    {
        return codigoPlan switch
        {
            "basico" => 1,
            "pro" => 3,
            "enterprise" => int.MaxValue,
            _ => 1
        };
    }

    public async Task<List<BodegaDto>> ObtenerTodasAsync()
    {
        return await _context.Bodegas
            .OrderByDescending(b => b.EsPrincipal)
            .ThenBy(b => b.Nombre)
            .Select(b => new BodegaDto
            {
                Id = b.Id,
                Codigo = b.Codigo,
                Nombre = b.Nombre,
                Direccion = b.Direccion,
                Telefono = b.Telefono,
                Responsable = b.Responsable,
                EsPrincipal = b.EsPrincipal ?? false,
                Activa = b.Estado == "activo",
                CantidadProductos = b.ProductoBodegas.Count
            })
            .ToListAsync();
    }

    public async Task<BodegaDto?> ObtenerPorIdAsync(int id)
    {
        return await _context.Bodegas
            .Where(b => b.Id == id)
            .Select(b => new BodegaDto
            {
                Id = b.Id,
                Codigo = b.Codigo,
                Nombre = b.Nombre,
                Direccion = b.Direccion,
                Telefono = b.Telefono,
                Responsable = b.Responsable,
                EsPrincipal = b.EsPrincipal ?? false,
                Activa = b.Estado == "activo",
                CantidadProductos = b.ProductoBodegas.Count
            })
            .FirstOrDefaultAsync();
    }

    public async Task<BodegaDto> CrearAsync(BodegaCrearDto dto)
    {
        var tenantId = GetTenantId();

        // Validar limite de bodegas segun plan
        var codigoPlan = await ObtenerCodigoPlanAsync(tenantId);
        var limiteBodegas = ObtenerLimiteBodegas(codigoPlan);
        var bodegasActuales = await _context.Bodegas.CountAsync(b => b.TenantId == tenantId);

        if (bodegasActuales >= limiteBodegas)
        {
            var planNombre = codigoPlan == "basico" ? "Basico" : codigoPlan == "pro" ? "Pro" : "Enterprise";
            throw new InvalidOperationException($"El plan {planNombre} permite maximo {limiteBodegas} bodega(s). Actualiza tu plan para agregar mas bodegas.");
        }

        // Verificar codigo unico
        var existeCodigo = await _context.Bodegas
            .AnyAsync(b => b.Codigo == dto.Codigo && b.TenantId == tenantId);
        if (existeCodigo)
            throw new InvalidOperationException($"Ya existe una bodega con el codigo {dto.Codigo}");

        // Si es la primera bodega o se marca como principal, desmarcar las demas
        if (dto.EsPrincipal || bodegasActuales == 0)
        {
            await _context.Bodegas
                .Where(b => b.TenantId == tenantId && b.EsPrincipal == true)
                .ExecuteUpdateAsync(s => s.SetProperty(b => b.EsPrincipal, false));
        }

        var bodega = new Bodega
        {
            TenantId = tenantId,
            Codigo = dto.Codigo,
            Nombre = dto.Nombre,
            Direccion = dto.Direccion,
            Telefono = dto.Telefono,
            Responsable = dto.Responsable,
            EsPrincipal = dto.EsPrincipal || bodegasActuales == 0,
            Estado = "activo",
            CreadoEn = DateTime.UtcNow
        };

        _context.Bodegas.Add(bodega);
        await _context.SaveChangesAsync();

        return new BodegaDto
        {
            Id = bodega.Id,
            Codigo = bodega.Codigo,
            Nombre = bodega.Nombre,
            Direccion = bodega.Direccion,
            Telefono = bodega.Telefono,
            Responsable = bodega.Responsable,
            EsPrincipal = bodega.EsPrincipal ?? false,
            Activa = bodega.Estado == "activo",
            CantidadProductos = 0
        };
    }

    public async Task<BodegaDto> ActualizarAsync(int id, BodegaActualizarDto dto)
    {
        var tenantId = GetTenantId();
        var bodega = await _context.Bodegas.FindAsync(id);

        if (bodega == null)
            throw new KeyNotFoundException($"Bodega con ID {id} no encontrada");

        // Verificar codigo unico si cambio
        if (bodega.Codigo != dto.Codigo)
        {
            var existeCodigo = await _context.Bodegas
                .AnyAsync(b => b.Codigo == dto.Codigo && b.TenantId == tenantId && b.Id != id);
            if (existeCodigo)
                throw new InvalidOperationException($"Ya existe una bodega con el codigo {dto.Codigo}");
        }

        // Si se marca como principal, desmarcar las demas
        if (dto.EsPrincipal && bodega.EsPrincipal != true)
        {
            await _context.Bodegas
                .Where(b => b.TenantId == tenantId && b.EsPrincipal == true && b.Id != id)
                .ExecuteUpdateAsync(s => s.SetProperty(b => b.EsPrincipal, false));
        }

        // No permitir desmarcar la unica bodega principal
        if (!dto.EsPrincipal && bodega.EsPrincipal == true)
        {
            var otrasPrincipales = await _context.Bodegas
                .AnyAsync(b => b.TenantId == tenantId && b.EsPrincipal == true && b.Id != id);
            if (!otrasPrincipales)
                throw new InvalidOperationException("Debe existir al menos una bodega principal");
        }

        bodega.Codigo = dto.Codigo;
        bodega.Nombre = dto.Nombre;
        bodega.Direccion = dto.Direccion;
        bodega.Telefono = dto.Telefono;
        bodega.Responsable = dto.Responsable;
        bodega.EsPrincipal = dto.EsPrincipal;
        bodega.Estado = dto.Activa ? "activo" : "inactivo";

        await _context.SaveChangesAsync();

        var cantidadProductos = await _context.ProductoBodegas
            .CountAsync(pb => pb.BodegaId == id);

        return new BodegaDto
        {
            Id = bodega.Id,
            Codigo = bodega.Codigo,
            Nombre = bodega.Nombre,
            Direccion = bodega.Direccion,
            Telefono = bodega.Telefono,
            Responsable = bodega.Responsable,
            EsPrincipal = bodega.EsPrincipal ?? false,
            Activa = bodega.Estado == "activo",
            CantidadProductos = cantidadProductos
        };
    }

    public async Task<bool> EliminarAsync(int id)
    {
        var tenantId = GetTenantId();
        var bodega = await _context.Bodegas.FindAsync(id);

        if (bodega == null)
            return false;

        // No permitir eliminar bodega principal
        if (bodega.EsPrincipal == true)
            throw new InvalidOperationException("No se puede eliminar la bodega principal");

        // Verificar si tiene productos
        var tieneProductos = await _context.ProductoBodegas.AnyAsync(pb => pb.BodegaId == id);
        if (tieneProductos)
        {
            // Soft delete
            bodega.Estado = "inactivo";
        }
        else
        {
            // Hard delete
            _context.Bodegas.Remove(bodega);
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<List<BodegaSelectDto>> ObtenerActivasAsync()
    {
        return await _context.Bodegas
            .Where(b => b.Estado == "activo")
            .OrderByDescending(b => b.EsPrincipal)
            .ThenBy(b => b.Nombre)
            .Select(b => new BodegaSelectDto
            {
                Id = b.Id,
                Nombre = b.Nombre,
                EsPrincipal = b.EsPrincipal ?? false
            })
            .ToListAsync();
    }
}
