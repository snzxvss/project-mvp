namespace MVP.Core.DTOs.Productos;

/// <summary>
/// DTO para mostrar un producto
/// </summary>
public class ProductoDto
{
    public int Id { get; set; }
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Descripcion { get; set; }
    public string? Marca { get; set; }
    public string UnidadMedida { get; set; } = null!;
    public decimal PrecioCosto { get; set; }
    public decimal PrecioVenta { get; set; }
    public decimal PorcentajeIVA { get; set; }
    public decimal StockActual { get; set; }
    public decimal StockMinimo { get; set; }
    public string Estado { get; set; } = null!;
    public string? ImagenUrl { get; set; }

    // Datos de categoria
    public int? CategoriaId { get; set; }
    public string? CategoriaNombre { get; set; }

    public DateTime FechaCreacion { get; set; }
}

/// <summary>
/// DTO para crear un producto
/// </summary>
public class ProductoCrearDto
{
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Descripcion { get; set; }
    public string? Marca { get; set; }
    public string UnidadMedida { get; set; } = "unidad";
    public decimal PrecioCosto { get; set; }
    public decimal PrecioVenta { get; set; }
    public decimal PorcentajeIVA { get; set; } = 19;
    public decimal StockActual { get; set; } = 0;
    public decimal StockMinimo { get; set; } = 0;
    public int? CategoriaId { get; set; }
    public string? ImagenUrl { get; set; }
}

/// <summary>
/// DTO para actualizar un producto
/// </summary>
public class ProductoActualizarDto
{
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Descripcion { get; set; }
    public string? Marca { get; set; }
    public string UnidadMedida { get; set; } = null!;
    public decimal PrecioCosto { get; set; }
    public decimal PrecioVenta { get; set; }
    public decimal PorcentajeIVA { get; set; }
    public decimal StockMinimo { get; set; }
    public int? CategoriaId { get; set; }
    public string? ImagenUrl { get; set; }
    public string Estado { get; set; } = "activo";
}

/// <summary>
/// DTO para busqueda de productos
/// </summary>
public class ProductoBusquedaDto
{
    public string? Busqueda { get; set; }
    public int? CategoriaId { get; set; }
    public string? Estado { get; set; }
    public bool? SoloBajoStock { get; set; }
}
