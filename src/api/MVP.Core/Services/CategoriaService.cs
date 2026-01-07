using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Categorias;
using MVP.Core.Services.Interfaces;
using MVP.Data;
using MVP.Data.Entities;
using MVP.Data.Services;

namespace MVP.Core.Services;

public class CategoriaService : ICategoriaService
{
    private readonly MVPContext _context;
    private readonly ITenantService _tenantService;

    public CategoriaService(MVPContext context, ITenantService tenantService)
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

    public async Task<List<CategoriaDto>> ObtenerTodasAsync()
    {
        return await _context.Categorias
            .OrderBy(c => c.Orden)
            .ThenBy(c => c.Nombre)
            .Select(c => new CategoriaDto
            {
                Id = c.Id,
                Codigo = c.Codigo ?? "",
                Nombre = c.Nombre,
                Descripcion = c.Descripcion,
                Orden = c.Orden ?? 0,
                Activa = c.Estado == "activo",
                CantidadProductos = c.Productos.Count(p => p.Estado == "activo")
            })
            .ToListAsync();
    }

    public async Task<CategoriaDto?> ObtenerPorIdAsync(int id)
    {
        return await _context.Categorias
            .Where(c => c.Id == id)
            .Select(c => new CategoriaDto
            {
                Id = c.Id,
                Codigo = c.Codigo ?? "",
                Nombre = c.Nombre,
                Descripcion = c.Descripcion,
                Orden = c.Orden ?? 0,
                Activa = c.Estado == "activo",
                CantidadProductos = c.Productos.Count(p => p.Estado == "activo")
            })
            .FirstOrDefaultAsync();
    }

    public async Task<CategoriaDto> CrearAsync(CategoriaCrearDto dto)
    {
        var tenantId = GetTenantId();

        // Verificar codigo unico
        var existeCodigo = await _context.Categorias
            .AnyAsync(c => c.Codigo == dto.Codigo);
        if (existeCodigo)
            throw new InvalidOperationException($"Ya existe una categoria con el codigo {dto.Codigo}");

        var categoria = new Categoria
        {
            TenantId = tenantId,
            Codigo = dto.Codigo,
            Nombre = dto.Nombre,
            Descripcion = dto.Descripcion,
            Orden = dto.Orden,
            Estado = "activo",
            CreadoEn = DateTime.UtcNow
        };

        _context.Categorias.Add(categoria);
        await _context.SaveChangesAsync();

        return new CategoriaDto
        {
            Id = categoria.Id,
            Codigo = categoria.Codigo ?? "",
            Nombre = categoria.Nombre,
            Descripcion = categoria.Descripcion,
            Orden = categoria.Orden ?? 0,
            Activa = categoria.Estado == "activo",
            CantidadProductos = 0
        };
    }

    public async Task<CategoriaDto> ActualizarAsync(int id, CategoriaActualizarDto dto)
    {
        var categoria = await _context.Categorias.FindAsync(id);
        if (categoria == null)
            throw new KeyNotFoundException($"Categoria con ID {id} no encontrada");

        // Verificar codigo unico si cambio
        if (categoria.Codigo != dto.Codigo)
        {
            var existeCodigo = await _context.Categorias
                .AnyAsync(c => c.Codigo == dto.Codigo && c.Id != id);
            if (existeCodigo)
                throw new InvalidOperationException($"Ya existe una categoria con el codigo {dto.Codigo}");
        }

        categoria.Codigo = dto.Codigo;
        categoria.Nombre = dto.Nombre;
        categoria.Descripcion = dto.Descripcion;
        categoria.Orden = dto.Orden;
        categoria.Estado = dto.Activa ? "activo" : "inactivo";

        await _context.SaveChangesAsync();

        var cantidadProductos = await _context.Productos
            .CountAsync(p => p.CategoriaId == id && p.Estado == "activo");

        return new CategoriaDto
        {
            Id = categoria.Id,
            Codigo = categoria.Codigo ?? "",
            Nombre = categoria.Nombre,
            Descripcion = categoria.Descripcion,
            Orden = categoria.Orden ?? 0,
            Activa = categoria.Estado == "activo",
            CantidadProductos = cantidadProductos
        };
    }

    public async Task<bool> EliminarAsync(int id)
    {
        var categoria = await _context.Categorias.FindAsync(id);
        if (categoria == null)
            return false;

        // Verificar si tiene productos
        var tieneProductos = await _context.Productos.AnyAsync(p => p.CategoriaId == id);
        if (tieneProductos)
        {
            // Soft delete
            categoria.Estado = "inactivo";
        }
        else
        {
            // Hard delete
            _context.Categorias.Remove(categoria);
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<List<CategoriaSelectDto>> ObtenerParaSelectAsync()
    {
        return await _context.Categorias
            .Where(c => c.Estado == "activo")
            .OrderBy(c => c.Orden)
            .ThenBy(c => c.Nombre)
            .Select(c => new CategoriaSelectDto
            {
                Id = c.Id,
                Nombre = c.Nombre
            })
            .ToListAsync();
    }
}
