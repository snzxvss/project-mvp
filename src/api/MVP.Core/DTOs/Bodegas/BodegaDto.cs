namespace MVP.Core.DTOs.Bodegas;

/// <summary>
/// DTO para mostrar una bodega
/// </summary>
public class BodegaDto
{
    public int Id { get; set; }
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Direccion { get; set; }
    public string? Responsable { get; set; }
    public string? Telefono { get; set; }
    public bool EsPrincipal { get; set; }
    public bool Activa { get; set; }
    public int CantidadProductos { get; set; }
}

/// <summary>
/// DTO para crear una bodega
/// </summary>
public class BodegaCrearDto
{
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Direccion { get; set; }
    public string? Responsable { get; set; }
    public string? Telefono { get; set; }
    public bool EsPrincipal { get; set; } = false;
}

/// <summary>
/// DTO para actualizar una bodega
/// </summary>
public class BodegaActualizarDto
{
    public string Codigo { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Direccion { get; set; }
    public string? Responsable { get; set; }
    public string? Telefono { get; set; }
    public bool EsPrincipal { get; set; }
    public bool Activa { get; set; } = true;
}

/// <summary>
/// DTO simplificado para seleccion
/// </summary>
public class BodegaSelectDto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = null!;
    public bool EsPrincipal { get; set; }
}
