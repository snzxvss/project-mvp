namespace MVP.Core.DTOs.Inventario;

/// <summary>
/// DTO para mostrar un producto con informacion de stock
/// </summary>
public class StockProductoDto
{
    public int Id { get; set; }
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Descripcion { get; set; }
    public string? Marca { get; set; }
    public string UnidadMedida { get; set; } = null!;
    public decimal PrecioCosto { get; set; }
    public decimal PrecioVenta { get; set; }
    public string? ImagenUrl { get; set; }

    // Datos de categoria
    public int? CategoriaId { get; set; }
    public string? CategoriaNombre { get; set; }

    // Stock
    public decimal StockActual { get; set; }
    public decimal StockMinimo { get; set; }

    // Estado calculado: "ok", "bajo", "agotado"
    public string EstadoStock { get; set; } = null!;
}

/// <summary>
/// Contadores agregados de stock
/// </summary>
public class StockContadoresDto
{
    public int TotalProductos { get; set; }
    public int ProductosOk { get; set; }
    public int ProductosBajo { get; set; }
    public int ProductosAgotados { get; set; }
}

/// <summary>
/// Resultado paginado de stock con contadores incluidos
/// </summary>
public class StockResultadoDto
{
    public List<StockProductoDto> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int PageNumber { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => (int)Math.Ceiling(TotalCount / (double)PageSize);
    public bool HasPreviousPage => PageNumber > 1;
    public bool HasNextPage => PageNumber < TotalPages;

    // Contadores globales (calculados sobre TODOS los productos, no solo la pagina)
    public StockContadoresDto Contadores { get; set; } = new();
}

/// <summary>
/// Parametros de busqueda para stock
/// </summary>
public class StockBusquedaDto
{
    public string? Busqueda { get; set; }
    public int? CategoriaId { get; set; }
    public string? EstadoStock { get; set; }  // "ok", "bajo", "agotado"
}
