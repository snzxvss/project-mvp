namespace MVP.Core.DTOs.Movimientos;

/// <summary>
/// DTO para mostrar un movimiento de inventario
/// </summary>
public class MovimientoDto
{
    public int Id { get; set; }
    public string TipoMovimiento { get; set; } = null!;
    public decimal Cantidad { get; set; }
    public decimal StockAnterior { get; set; }
    public decimal StockNuevo { get; set; }
    public decimal? CostoUnitario { get; set; }
    public string? Referencia { get; set; }
    public string? Notas { get; set; }
    public DateTime FechaMovimiento { get; set; }

    // Datos del producto
    public int ProductoId { get; set; }
    public string ProductoCodigo { get; set; } = null!;
    public string ProductoNombre { get; set; } = null!;

    // Datos del usuario
    public int? UsuarioId { get; set; }
    public string? UsuarioNombre { get; set; }

    // Datos de bodega
    public int? BodegaId { get; set; }
    public string? BodegaNombre { get; set; }
}

/// <summary>
/// DTO para registrar entrada de inventario
/// </summary>
public class MovimientoEntradaDto
{
    public int ProductoId { get; set; }
    public decimal Cantidad { get; set; }
    public decimal? CostoUnitario { get; set; }
    public string? Referencia { get; set; }
    public string? Notas { get; set; }
    public int? BodegaId { get; set; }
}

/// <summary>
/// DTO para registrar salida de inventario
/// </summary>
public class MovimientoSalidaDto
{
    public int ProductoId { get; set; }
    public decimal Cantidad { get; set; }
    public string? Referencia { get; set; }
    public string? Notas { get; set; }
    public int? BodegaId { get; set; }
}

/// <summary>
/// DTO para ajuste de inventario
/// </summary>
public class MovimientoAjusteDto
{
    public int ProductoId { get; set; }
    public decimal NuevoStock { get; set; }
    public string Motivo { get; set; } = null!;
    public string? Notas { get; set; }
    public int? BodegaId { get; set; }
}

/// <summary>
/// DTO para busqueda de movimientos
/// </summary>
public class MovimientoBusquedaDto
{
    public int? ProductoId { get; set; }
    public string? TipoMovimiento { get; set; }
    public DateTime? FechaDesde { get; set; }
    public DateTime? FechaHasta { get; set; }
    public int? BodegaId { get; set; }
}
