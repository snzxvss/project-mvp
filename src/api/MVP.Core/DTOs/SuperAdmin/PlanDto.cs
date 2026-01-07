using System.ComponentModel.DataAnnotations;

namespace MVP.Core.DTOs.SuperAdmin;

public class PlanListDto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string? Descripcion { get; set; }
    public decimal PrecioMensual { get; set; }
    public decimal? PrecioAnual { get; set; }
    public int? LimiteUsuarios { get; set; }
    public int? LimiteProductos { get; set; }
    public int? LimiteBodegas { get; set; }
    public bool Activo { get; set; }
    public int TotalSuscriptores { get; set; }
    public List<string> Modulos { get; set; } = new();
}

public class PlanCrearDto
{
    [Required(ErrorMessage = "El nombre es requerido")]
    [StringLength(50)]
    public string Nombre { get; set; } = string.Empty;

    public string? Descripcion { get; set; }

    [Required]
    [Range(0, double.MaxValue)]
    public decimal PrecioMensual { get; set; }

    public decimal? PrecioAnual { get; set; }

    public int? LimiteUsuarios { get; set; }
    public int? LimiteProductos { get; set; }
    public int? LimiteBodegas { get; set; }

    public bool Activo { get; set; } = true;
}

public class PlanActualizarDto
{
    [Required(ErrorMessage = "El nombre es requerido")]
    [StringLength(50)]
    public string Nombre { get; set; } = string.Empty;

    public string? Descripcion { get; set; }

    [Required]
    [Range(0, double.MaxValue)]
    public decimal PrecioMensual { get; set; }

    public decimal? PrecioAnual { get; set; }

    public int? LimiteUsuarios { get; set; }
    public int? LimiteProductos { get; set; }
    public int? LimiteBodegas { get; set; }

    public bool Activo { get; set; }
}

public class PlanModulosDto
{
    public List<int> ModuloIds { get; set; } = new();
}
