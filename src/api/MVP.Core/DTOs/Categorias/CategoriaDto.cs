namespace MVP.Core.DTOs.Categorias;

/// <summary>
/// DTO para mostrar una categoria
/// </summary>
public class CategoriaDto
{
    public int Id { get; set; }
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Descripcion { get; set; }
    public int Orden { get; set; }
    public bool Activa { get; set; }
    public int CantidadProductos { get; set; }
}

/// <summary>
/// DTO para crear una categoria
/// </summary>
public class CategoriaCrearDto
{
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Descripcion { get; set; }
    public int Orden { get; set; } = 0;
}

/// <summary>
/// DTO para actualizar una categoria
/// </summary>
public class CategoriaActualizarDto
{
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Descripcion { get; set; }
    public int Orden { get; set; }
    public bool Activa { get; set; } = true;
}

/// <summary>
/// DTO simplificado para dropdowns
/// </summary>
public class CategoriaSelectDto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = null!;
}
