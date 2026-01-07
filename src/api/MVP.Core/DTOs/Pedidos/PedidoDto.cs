namespace MVP.Core.DTOs.Pedidos;

/// <summary>
/// DTO para mostrar un pedido
/// </summary>
public class PedidoDto
{
    public int Id { get; set; }
    public string NumeroPedido { get; set; } = null!;
    public string Estado { get; set; } = null!;
    public decimal Subtotal { get; set; }
    public decimal IVA { get; set; }
    public decimal Descuento { get; set; }
    public decimal Total { get; set; }
    public string? Notas { get; set; }
    public string? DireccionEntrega { get; set; }
    public DateTime FechaPedido { get; set; }
    public DateTime? FechaEntrega { get; set; }

    // Datos del cliente
    public int? ClienteId { get; set; }
    public string? ClienteNombre { get; set; }
    public string? ClienteTelefono { get; set; }

    // Datos del vendedor
    public int? VendedorId { get; set; }
    public string? VendedorNombre { get; set; }

    // Detalles
    public List<PedidoDetalleDto> Detalles { get; set; } = new();
}

/// <summary>
/// DTO para detalle de pedido
/// </summary>
public class PedidoDetalleDto
{
    public int Id { get; set; }
    public int ProductoId { get; set; }
    public string ProductoCodigo { get; set; } = null!;
    public string ProductoNombre { get; set; } = null!;
    public decimal Cantidad { get; set; }
    public decimal PrecioUnitario { get; set; }
    public decimal Descuento { get; set; }
    public decimal Subtotal { get; set; }
}

/// <summary>
/// DTO para crear un pedido
/// </summary>
public class PedidoCrearDto
{
    // Cliente existente (opcional)
    public int? ClienteId { get; set; }

    // Datos del cliente inline (si no existe, se busca o crea)
    public string? TipoCliente { get; set; } // "persona" o "empresa"
    public string? TipoDocumento { get; set; } // "CC", "NIT", "CE", etc.
    public string? Documento { get; set; } // Numero de documento
    public string? ClienteNombre { get; set; }
    public string? ClienteTelefono { get; set; }
    public string? ClienteDireccion { get; set; }

    // Datos del pedido
    public string? DireccionEntrega { get; set; }
    public string? Notas { get; set; }
    public List<PedidoDetalleCrearDto> Detalles { get; set; } = new();
}

/// <summary>
/// DTO para crear detalle de pedido
/// </summary>
public class PedidoDetalleCrearDto
{
    public int ProductoId { get; set; }
    public decimal Cantidad { get; set; }
    public decimal? PrecioUnitario { get; set; }
    public decimal Descuento { get; set; } = 0;
}

/// <summary>
/// DTO para actualizar estado de pedido
/// </summary>
public class PedidoCambiarEstadoDto
{
    public string Estado { get; set; } = null!;
    public string? Notas { get; set; }
}

/// <summary>
/// DTO para listado de pedidos
/// </summary>
public class PedidoListadoDto
{
    public int Id { get; set; }
    public string NumeroPedido { get; set; } = null!;
    public string Estado { get; set; } = null!;
    public decimal Total { get; set; }
    public string? ClienteNombre { get; set; }
    public DateTime FechaPedido { get; set; }
    public int CantidadItems { get; set; }
}

/// <summary>
/// DTO para busqueda de pedidos
/// </summary>
public class PedidoBusquedaDto
{
    public string? NumeroPedido { get; set; }
    public int? ClienteId { get; set; }
    public string? Estado { get; set; }
    public DateTime? FechaDesde { get; set; }
    public DateTime? FechaHasta { get; set; }
}
