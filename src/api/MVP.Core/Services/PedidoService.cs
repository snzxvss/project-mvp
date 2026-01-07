using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Pedidos;
using MVP.Core.Services.Interfaces;
using MVP.Data;
using MVP.Data.Entities;

namespace MVP.Core.Services;

public class PedidoService : IPedidoService
{
    private readonly MVPContext _context;

    public PedidoService(MVPContext context)
    {
        _context = context;
    }

    public async Task<PaginacionResultado<PedidoListadoDto>> ObtenerTodosAsync(PedidoBusquedaDto filtros, PaginacionParametros paginacion)
    {
        var query = _context.Pedidos
            .Include(p => p.Cliente)
            .Include(p => p.PedidoItems)
            .AsQueryable();

        if (!string.IsNullOrEmpty(filtros.NumeroPedido))
        {
            query = query.Where(p => p.Numero.Contains(filtros.NumeroPedido));
        }

        if (filtros.ClienteId.HasValue)
        {
            query = query.Where(p => p.ClienteId == filtros.ClienteId.Value);
        }

        if (!string.IsNullOrEmpty(filtros.Estado))
        {
            query = query.Where(p => p.Estado == filtros.Estado);
        }

        if (filtros.FechaDesde.HasValue)
        {
            query = query.Where(p => p.CreadoEn >= filtros.FechaDesde.Value);
        }

        if (filtros.FechaHasta.HasValue)
        {
            query = query.Where(p => p.CreadoEn <= filtros.FechaHasta.Value);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(p => p.CreadoEn)
            .Skip((paginacion.PageNumber - 1) * paginacion.PageSize)
            .Take(paginacion.PageSize)
            .Select(p => new PedidoListadoDto
            {
                Id = (int)p.Id,
                NumeroPedido = p.Numero,
                Estado = p.Estado ?? "pendiente",
                Total = p.Total ?? 0,
                ClienteNombre = p.Cliente.Nombre,
                FechaPedido = p.CreadoEn ?? DateTime.MinValue,
                CantidadItems = p.PedidoItems.Count
            })
            .ToListAsync();

        return new PaginacionResultado<PedidoListadoDto>
        {
            Items = items,
            TotalCount = totalCount,
            PageNumber = paginacion.PageNumber,
            PageSize = paginacion.PageSize
        };
    }

    public async Task<PedidoDto?> ObtenerPorIdAsync(int id)
    {
        var pedido = await _context.Pedidos
            .Include(p => p.Cliente)
            .Include(p => p.CreadoPorNavigation)
            .Include(p => p.PedidoItems)
                .ThenInclude(d => d.Producto)
            .FirstOrDefaultAsync(p => p.Id == id);

        return pedido == null ? null : MapToDto(pedido);
    }

    public async Task<PedidoDto?> ObtenerPorNumeroAsync(string numeroPedido)
    {
        var pedido = await _context.Pedidos
            .Include(p => p.Cliente)
            .Include(p => p.CreadoPorNavigation)
            .Include(p => p.PedidoItems)
                .ThenInclude(d => d.Producto)
            .FirstOrDefaultAsync(p => p.Numero == numeroPedido);

        return pedido == null ? null : MapToDto(pedido);
    }

    public async Task<PedidoDto> CrearAsync(PedidoCrearDto dto, int usuarioId)
    {
        if (_context.CurrentTenantId == null)
            throw new InvalidOperationException("Tenant no configurado");

        if (dto.Detalles == null || dto.Detalles.Count == 0)
            throw new InvalidOperationException("El pedido debe tener al menos un detalle");

        // Generar numero de pedido
        var numeroPedido = await GenerarNumeroPedidoAsync();

        // Obtener o crear cliente
        var clienteId = await ObtenerOCrearClienteAsync(dto);

        var pedido = new Pedido
        {
            TenantId = _context.CurrentTenantId.Value,
            Numero = numeroPedido,
            ClienteId = clienteId,
            CreadoPor = usuarioId,
            DireccionEntrega = dto.DireccionEntrega ?? dto.ClienteDireccion,
            Notas = dto.Notas,
            Estado = "pendiente",
            EstadoPago = "pendiente",
            Canal = "web",
            CreadoEn = DateTime.UtcNow
        };

        decimal subtotal = 0;
        decimal iva = 0;

        foreach (var detDto in dto.Detalles)
        {
            var producto = await _context.Productos.FindAsync(detDto.ProductoId);
            if (producto == null)
                throw new KeyNotFoundException($"Producto con ID {detDto.ProductoId} no encontrado");

            var stockActual = producto.StockActual ?? 0;
            if (stockActual < detDto.Cantidad)
                throw new InvalidOperationException($"Stock insuficiente para {producto.Nombre}. Disponible: {stockActual}");

            var precioUnitario = detDto.PrecioUnitario ?? producto.PrecioVenta ?? 0;
            var porcentajeIva = producto.PorcentajeIva ?? 0;
            var subtotalDetalle = detDto.Cantidad * precioUnitario;
            var descuentoPorcentaje = detDto.Descuento;
            var subtotalConDescuento = subtotalDetalle * (1 - (descuentoPorcentaje / 100));
            var ivaDetalle = subtotalConDescuento * (porcentajeIva / 100);

            var detalle = new PedidoItem
            {
                ProductoId = detDto.ProductoId,
                Cantidad = detDto.Cantidad,
                PrecioUnitario = precioUnitario,
                PorcentajeIva = porcentajeIva,
                DescuentoPorcentaje = descuentoPorcentaje,
                Subtotal = subtotalConDescuento,
                Iva = ivaDetalle,
                Total = subtotalConDescuento + ivaDetalle
            };

            pedido.PedidoItems.Add(detalle);

            subtotal += subtotalConDescuento;
            iva += ivaDetalle;
        }

        pedido.Subtotal = subtotal;
        pedido.Iva = iva;
        pedido.DescuentoMonto = 0;
        pedido.DescuentoPorcentaje = 0;
        pedido.Total = subtotal + iva;

        _context.Pedidos.Add(pedido);
        await _context.SaveChangesAsync();

        // Recargar con relaciones
        await _context.Entry(pedido).Reference(p => p.Cliente).LoadAsync();
        await _context.Entry(pedido).Reference(p => p.CreadoPorNavigation).LoadAsync();
        await _context.Entry(pedido).Collection(p => p.PedidoItems).LoadAsync();
        foreach (var det in pedido.PedidoItems)
        {
            await _context.Entry(det).Reference(d => d.Producto).LoadAsync();
        }

        return MapToDto(pedido);
    }

    public async Task<PedidoDto> CambiarEstadoAsync(int id, PedidoCambiarEstadoDto dto, int usuarioId)
    {
        var pedido = await _context.Pedidos
            .Include(p => p.PedidoItems)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (pedido == null)
            throw new KeyNotFoundException($"Pedido con ID {id} no encontrado");

        var estadoAnterior = pedido.Estado;
        pedido.Estado = dto.Estado;
        pedido.ActualizadoPor = usuarioId;
        pedido.ActualizadoEn = DateTime.UtcNow;

        if (!string.IsNullOrEmpty(dto.Notas))
        {
            pedido.Notas = string.IsNullOrEmpty(pedido.Notas)
                ? dto.Notas
                : $"{pedido.Notas}\n{dto.Notas}";
        }

        // Si se confirma, descontar stock
        if (dto.Estado == "confirmado" && estadoAnterior == "pendiente")
        {
            foreach (var detalle in pedido.PedidoItems)
            {
                var producto = await _context.Productos.FindAsync(detalle.ProductoId);
                if (producto != null)
                {
                    var stockActual = producto.StockActual ?? 0;
                    if (stockActual < detalle.Cantidad)
                        throw new InvalidOperationException($"Stock insuficiente para producto ID {detalle.ProductoId}");

                    producto.StockActual = stockActual - detalle.Cantidad;
                }
            }
        }

        // Si se entrega, actualizar fecha
        if (dto.Estado == "entregado")
        {
            pedido.FechaEntregaReal = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();

        await _context.Entry(pedido).Reference(p => p.Cliente).LoadAsync();
        await _context.Entry(pedido).Reference(p => p.CreadoPorNavigation).LoadAsync();
        foreach (var det in pedido.PedidoItems)
        {
            await _context.Entry(det).Reference(d => d.Producto).LoadAsync();
        }

        return MapToDto(pedido);
    }

    public async Task<bool> CancelarAsync(int id, string? motivo)
    {
        var pedido = await _context.Pedidos
            .Include(p => p.PedidoItems)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (pedido == null)
            return false;

        if (pedido.Estado == "entregado")
            throw new InvalidOperationException("No se puede cancelar un pedido entregado");

        // Si estaba confirmado, devolver stock
        if (pedido.Estado == "confirmado")
        {
            foreach (var detalle in pedido.PedidoItems)
            {
                var producto = await _context.Productos.FindAsync(detalle.ProductoId);
                if (producto != null)
                {
                    producto.StockActual = (producto.StockActual ?? 0) + detalle.Cantidad;
                }
            }
        }

        pedido.Estado = "cancelado";
        pedido.MotivoCancelacion = motivo;
        pedido.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<List<PedidoListadoDto>> ObtenerPendientesAsync()
    {
        return await _context.Pedidos
            .Include(p => p.Cliente)
            .Include(p => p.PedidoItems)
            .Where(p => p.Estado == "pendiente" || p.Estado == "confirmado")
            .OrderBy(p => p.CreadoEn)
            .Select(p => new PedidoListadoDto
            {
                Id = (int)p.Id,
                NumeroPedido = p.Numero,
                Estado = p.Estado ?? "pendiente",
                Total = p.Total ?? 0,
                ClienteNombre = p.Cliente.Nombre,
                FechaPedido = p.CreadoEn ?? DateTime.MinValue,
                CantidadItems = p.PedidoItems.Count
            })
            .ToListAsync();
    }

    public async Task<List<PedidoListadoDto>> ObtenerPorClienteAsync(int clienteId, int limite = 10)
    {
        return await _context.Pedidos
            .Include(p => p.PedidoItems)
            .Where(p => p.ClienteId == clienteId)
            .OrderByDescending(p => p.CreadoEn)
            .Take(limite)
            .Select(p => new PedidoListadoDto
            {
                Id = (int)p.Id,
                NumeroPedido = p.Numero,
                Estado = p.Estado ?? "pendiente",
                Total = p.Total ?? 0,
                ClienteNombre = null,
                FechaPedido = p.CreadoEn ?? DateTime.MinValue,
                CantidadItems = p.PedidoItems.Count
            })
            .ToListAsync();
    }

    private async Task<int> ObtenerOCrearClienteAsync(PedidoCrearDto dto)
    {
        // 1. Si viene ClienteId, usarlo directamente
        if (dto.ClienteId.HasValue)
        {
            var clienteExiste = await _context.Clientes.AnyAsync(c => c.Id == dto.ClienteId.Value);
            if (!clienteExiste)
                throw new KeyNotFoundException($"Cliente con ID {dto.ClienteId} no encontrado");
            return dto.ClienteId.Value;
        }

        // 2. Si viene documento, buscar cliente existente
        if (!string.IsNullOrWhiteSpace(dto.Documento))
        {
            var clienteExistente = await _context.Clientes
                .FirstOrDefaultAsync(c => c.Documento == dto.Documento);

            if (clienteExistente != null)
                return clienteExistente.Id;
        }

        // 3. Crear nuevo cliente con los datos proporcionados
        var nuevoCliente = new Cliente
        {
            TenantId = _context.CurrentTenantId!.Value,
            TipoCliente = dto.TipoCliente ?? "persona",
            TipoDocumento = dto.TipoDocumento ?? "CC",
            Documento = dto.Documento,
            Nombre = !string.IsNullOrWhiteSpace(dto.ClienteNombre)
                ? dto.ClienteNombre
                : "Cliente Ocasional",
            Telefono = dto.ClienteTelefono,
            Direccion = dto.ClienteDireccion,
            Estado = "activo",
            CreadoEn = DateTime.UtcNow
        };

        _context.Clientes.Add(nuevoCliente);
        await _context.SaveChangesAsync();

        return nuevoCliente.Id;
    }

    private async Task<string> GenerarNumeroPedidoAsync()
    {
        var hoy = DateTime.UtcNow.Date;
        var prefijo = hoy.ToString("yyyyMMdd");

        var ultimoNumero = await _context.Pedidos
            .Where(p => p.Numero.StartsWith(prefijo))
            .OrderByDescending(p => p.Numero)
            .Select(p => p.Numero)
            .FirstOrDefaultAsync();

        int secuencia = 1;
        if (!string.IsNullOrEmpty(ultimoNumero) && ultimoNumero.Length > 8)
        {
            if (int.TryParse(ultimoNumero.Substring(9), out int ultimo))
            {
                secuencia = ultimo + 1;
            }
        }

        return $"{prefijo}-{secuencia:D4}";
    }

    private static PedidoDto MapToDto(Pedido p)
    {
        return new PedidoDto
        {
            Id = (int)p.Id,
            NumeroPedido = p.Numero,
            Estado = p.Estado ?? "pendiente",
            Subtotal = p.Subtotal ?? 0,
            IVA = p.Iva ?? 0,
            Descuento = p.DescuentoMonto ?? 0,
            Total = p.Total ?? 0,
            Notas = p.Notas,
            DireccionEntrega = p.DireccionEntrega,
            FechaPedido = p.CreadoEn ?? DateTime.MinValue,
            FechaEntrega = p.FechaEntregaReal,
            ClienteId = p.ClienteId,
            ClienteNombre = p.Cliente?.Nombre,
            ClienteTelefono = p.Cliente?.Telefono,
            VendedorId = p.CreadoPor,
            VendedorNombre = p.CreadoPorNavigation?.Nombre,
            Detalles = p.PedidoItems.Select(d => new PedidoDetalleDto
            {
                Id = (int)d.Id,
                ProductoId = d.ProductoId,
                ProductoCodigo = d.Producto?.Codigo ?? "",
                ProductoNombre = d.Producto?.Nombre ?? "",
                Cantidad = d.Cantidad,
                PrecioUnitario = d.PrecioUnitario,
                Descuento = d.DescuentoPorcentaje ?? 0,
                Subtotal = d.Subtotal
            }).ToList()
        };
    }
}
