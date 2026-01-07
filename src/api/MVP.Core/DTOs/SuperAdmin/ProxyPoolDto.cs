using System.ComponentModel.DataAnnotations;

namespace MVP.Core.DTOs.SuperAdmin;

public class ProxyPoolDto
{
    public int Id { get; set; }
    public string Url { get; set; } = string.Empty;
    public string? Proveedor { get; set; }
    public string? Region { get; set; }
    public string Estado { get; set; } = string.Empty;
    public int? TenantAsignadoId { get; set; }
    public string? TenantAsignadoNombre { get; set; }
    public int? Latencia { get; set; }
    public int? Errores { get; set; }
    public DateTime? UltimaValidacion { get; set; }
    public DateTime FechaCreacion { get; set; }
}

public class ProxyPoolCrearDto
{
    [Required(ErrorMessage = "La URL es requerida")]
    public string Url { get; set; } = string.Empty;

    [StringLength(50)]
    public string? Proveedor { get; set; }

    [StringLength(50)]
    public string? Region { get; set; }
}

public class ProxyPoolActualizarDto
{
    [Required(ErrorMessage = "La URL es requerida")]
    public string Url { get; set; } = string.Empty;

    [StringLength(50)]
    public string? Proveedor { get; set; }

    [StringLength(50)]
    public string? Region { get; set; }

    public string Estado { get; set; } = "disponible";
}

public class ProxyImportDto
{
    public List<ProxyPoolCrearDto> Proxies { get; set; } = new();
}

public class ProxyImportResultDto
{
    public int Importados { get; set; }
    public int Duplicados { get; set; }
    public int Errores { get; set; }
    public List<string> Mensajes { get; set; } = new();
}

public class ProxyValidacionResultDto
{
    public bool Exitoso { get; set; }
    public int? Latencia { get; set; }
    public string? Error { get; set; }
}
