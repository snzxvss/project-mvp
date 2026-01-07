using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Clientes;
using MVP.Core.DTOs.Common;
using MVP.Core.Services.Interfaces;
using MVP.Data;
using MVP.Data.Entities;

namespace MVP.Core.Services;

public class ClienteService : IClienteService
{
    private readonly MVPContext _context;

    public ClienteService(MVPContext context)
    {
        _context = context;
    }

    public async Task<PaginacionResultado<ClienteDto>> ObtenerTodosAsync(ClienteBusquedaDto filtros, PaginacionParametros paginacion)
    {
        var query = _context.Clientes.AsQueryable();

        if (!string.IsNullOrEmpty(filtros.Busqueda))
        {
            var busqueda = filtros.Busqueda.ToLower();
            query = query.Where(c =>
                c.Nombre.ToLower().Contains(busqueda) ||
                (c.Documento != null && c.Documento.Contains(busqueda)) ||
                (c.Telefono != null && c.Telefono.Contains(busqueda)));
        }

        if (!string.IsNullOrEmpty(filtros.TipoCliente))
        {
            query = query.Where(c => c.TipoCliente == filtros.TipoCliente);
        }

        if (filtros.SoloActivos == true)
        {
            query = query.Where(c => c.Estado == "activo");
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderBy(c => c.Nombre)
            .Skip((paginacion.PageNumber - 1) * paginacion.PageSize)
            .Take(paginacion.PageSize)
            .Select(c => MapToDto(c))
            .ToListAsync();

        return new PaginacionResultado<ClienteDto>
        {
            Items = items,
            TotalCount = totalCount,
            PageNumber = paginacion.PageNumber,
            PageSize = paginacion.PageSize
        };
    }

    public async Task<ClienteDto?> ObtenerPorIdAsync(int id)
    {
        var cliente = await _context.Clientes.FindAsync(id);
        return cliente == null ? null : MapToDto(cliente);
    }

    public async Task<ClienteDto?> ObtenerPorDocumentoAsync(string documento)
    {
        var cliente = await _context.Clientes
            .FirstOrDefaultAsync(c => c.Documento == documento);
        return cliente == null ? null : MapToDto(cliente);
    }

    public async Task<ClienteDto> CrearAsync(ClienteCrearDto dto)
    {
        if (_context.CurrentTenantId == null)
            throw new InvalidOperationException("Tenant no configurado");

        // Verificar documento unico si tiene
        if (!string.IsNullOrEmpty(dto.Documento))
        {
            var existeDoc = await _context.Clientes
                .AnyAsync(c => c.Documento == dto.Documento);
            if (existeDoc)
                throw new InvalidOperationException($"Ya existe un cliente con el documento {dto.Documento}");
        }

        var cliente = new Cliente
        {
            TenantId = _context.CurrentTenantId.Value,
            TipoDocumento = dto.TipoDocumento,
            Documento = dto.Documento,
            Nombre = dto.Nombre,
            Telefono = dto.Telefono,
            Whatsapp = dto.Whatsapp,
            Email = dto.Email,
            Direccion = dto.Direccion,
            TipoCliente = dto.TipoCliente,
            LimiteCredito = dto.LimiteCredito,
            SaldoPendiente = 0,
            Estado = "activo",
            CreadoEn = DateTime.UtcNow
        };

        _context.Clientes.Add(cliente);
        await _context.SaveChangesAsync();

        return MapToDto(cliente);
    }

    public async Task<ClienteDto> ActualizarAsync(int id, ClienteActualizarDto dto)
    {
        var cliente = await _context.Clientes.FindAsync(id);
        if (cliente == null)
            throw new KeyNotFoundException($"Cliente con ID {id} no encontrado");

        // Verificar documento unico si cambio
        if (cliente.Documento != dto.Documento && !string.IsNullOrEmpty(dto.Documento))
        {
            var existeDoc = await _context.Clientes
                .AnyAsync(c => c.Documento == dto.Documento && c.Id != id);
            if (existeDoc)
                throw new InvalidOperationException($"Ya existe un cliente con el documento {dto.Documento}");
        }

        cliente.TipoDocumento = dto.TipoDocumento;
        cliente.Documento = dto.Documento;
        cliente.Nombre = dto.Nombre;
        cliente.Telefono = dto.Telefono;
        cliente.Whatsapp = dto.Whatsapp;
        cliente.Email = dto.Email;
        cliente.Direccion = dto.Direccion;
        cliente.TipoCliente = dto.TipoCliente;
        cliente.LimiteCredito = dto.LimiteCredito;
        cliente.Estado = dto.Activo ? "activo" : "inactivo";
        cliente.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return MapToDto(cliente);
    }

    public async Task<bool> EliminarAsync(int id)
    {
        var cliente = await _context.Clientes.FindAsync(id);
        if (cliente == null)
            return false;

        // Verificar si tiene pedidos
        var tienePedidos = await _context.Pedidos.AnyAsync(p => p.ClienteId == id);

        if (tienePedidos)
        {
            // Soft delete
            cliente.Estado = "inactivo";
        }
        else
        {
            // Hard delete
            _context.Clientes.Remove(cliente);
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<List<ClienteSelectDto>> BuscarAsync(string termino, int limite = 10)
    {
        var busqueda = termino.ToLower();
        return await _context.Clientes
            .Where(c => c.Estado == "activo" &&
                (c.Nombre.ToLower().Contains(busqueda) ||
                 (c.Documento != null && c.Documento.Contains(busqueda)) ||
                 (c.Telefono != null && c.Telefono.Contains(busqueda))))
            .OrderBy(c => c.Nombre)
            .Take(limite)
            .Select(c => new ClienteSelectDto
            {
                Id = c.Id,
                Nombre = c.Nombre,
                Documento = c.Documento,
                Telefono = c.Telefono
            })
            .ToListAsync();
    }

    private static ClienteDto MapToDto(Cliente c)
    {
        return new ClienteDto
        {
            Id = c.Id,
            TipoDocumento = c.TipoDocumento,
            Documento = c.Documento,
            Nombre = c.Nombre,
            Telefono = c.Telefono,
            Whatsapp = c.Whatsapp,
            Email = c.Email,
            Direccion = c.Direccion,
            TipoCliente = c.TipoCliente ?? "regular",
            LimiteCredito = c.LimiteCredito ?? 0,
            SaldoPendiente = c.SaldoPendiente ?? 0,
            Activo = c.Estado == "activo",
            FechaCreacion = c.CreadoEn ?? DateTime.MinValue,
            UltimaCompra = null // La entidad no tiene este campo
        };
    }
}
