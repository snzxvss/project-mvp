using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Data;
using MVP.Data.Entities;

namespace MVP.Core.Services.SuperAdmin;

public class SuperAdminPlanService : ISuperAdminPlanService
{
    private readonly MVPContext _context;

    public SuperAdminPlanService(MVPContext context)
    {
        _context = context;
    }

    public async Task<List<PlanListDto>> ObtenerTodosAsync()
    {
        return await _context.Planes
            .AsNoTracking()
            .OrderBy(p => p.Orden)
            .Select(p => new PlanListDto
            {
                Id = p.Id,
                Nombre = p.Nombre,
                Descripcion = p.Descripcion,
                PrecioMensual = p.Precio,
                PrecioAnual = p.PrecioAnual,
                LimiteUsuarios = p.MaxUsuarios,
                LimiteProductos = p.MaxProductos,
                LimiteBodegas = null,
                Activo = p.Activo ?? true,
                TotalSuscriptores = p.Suscripciones.Count(s => s.Estado == "activa"),
                Modulos = p.PlanModulos.Select(pm => pm.Modulo.Nombre).ToList()
            })
            .ToListAsync();
    }

    public async Task<PlanListDto?> ObtenerPorIdAsync(int id)
    {
        return await _context.Planes
            .AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new PlanListDto
            {
                Id = p.Id,
                Nombre = p.Nombre,
                Descripcion = p.Descripcion,
                PrecioMensual = p.Precio,
                PrecioAnual = p.PrecioAnual,
                LimiteUsuarios = p.MaxUsuarios,
                LimiteProductos = p.MaxProductos,
                LimiteBodegas = null,
                Activo = p.Activo ?? true,
                TotalSuscriptores = p.Suscripciones.Count(s => s.Estado == "activa"),
                Modulos = p.PlanModulos.Select(pm => pm.Modulo.Nombre).ToList()
            })
            .FirstOrDefaultAsync();
    }

    public async Task<PlanListDto> CrearAsync(PlanCrearDto dto)
    {
        var maxOrden = await _context.Planes.MaxAsync(p => (int?)p.Orden) ?? 0;

        var plan = new Plane
        {
            Codigo = GenerarCodigo(dto.Nombre),
            Nombre = dto.Nombre,
            Descripcion = dto.Descripcion,
            Precio = dto.PrecioMensual,
            PrecioAnual = dto.PrecioAnual,
            MaxUsuarios = dto.LimiteUsuarios,
            MaxProductos = dto.LimiteProductos,
            Orden = maxOrden + 1,
            Activo = dto.Activo,
            CreadoEn = DateTime.UtcNow
        };

        _context.Planes.Add(plan);
        await _context.SaveChangesAsync();

        return (await ObtenerPorIdAsync(plan.Id))!;
    }

    public async Task<PlanListDto> ActualizarAsync(int id, PlanActualizarDto dto)
    {
        var plan = await _context.Planes.FindAsync(id);
        if (plan == null)
            throw new InvalidOperationException("Plan no encontrado");

        plan.Nombre = dto.Nombre;
        plan.Descripcion = dto.Descripcion;
        plan.Precio = dto.PrecioMensual;
        plan.PrecioAnual = dto.PrecioAnual;
        plan.MaxUsuarios = dto.LimiteUsuarios;
        plan.MaxProductos = dto.LimiteProductos;
        plan.Activo = dto.Activo;

        await _context.SaveChangesAsync();

        return (await ObtenerPorIdAsync(id))!;
    }

    public async Task<PlanListDto> ActualizarModulosAsync(int id, PlanModulosDto dto)
    {
        var plan = await _context.Planes
            .Include(p => p.PlanModulos)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (plan == null)
            throw new InvalidOperationException("Plan no encontrado");

        // Eliminar modulos actuales
        _context.PlanModulos.RemoveRange(plan.PlanModulos);

        // Agregar nuevos modulos
        foreach (var moduloId in dto.ModuloIds)
        {
            _context.PlanModulos.Add(new PlanModulo
            {
                PlanId = id,
                ModuloId = moduloId
            });
        }

        await _context.SaveChangesAsync();

        return (await ObtenerPorIdAsync(id))!;
    }

    private static string GenerarCodigo(string nombre)
    {
        return new string(nombre
            .ToUpper()
            .Where(char.IsLetterOrDigit)
            .Take(10)
            .ToArray());
    }
}
