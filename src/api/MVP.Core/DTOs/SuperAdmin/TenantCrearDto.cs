using System.ComponentModel.DataAnnotations;

namespace MVP.Core.DTOs.SuperAdmin;

public class TenantCrearDto
{
    [Required(ErrorMessage = "El nombre es requerido")]
    [StringLength(200)]
    public string Nombre { get; set; } = string.Empty;

    [StringLength(20)]
    public string? Nit { get; set; }

    [EmailAddress]
    public string? Email { get; set; }

    [StringLength(20)]
    public string? Telefono { get; set; }

    public string? Direccion { get; set; }

    // Usuario admin inicial
    [Required(ErrorMessage = "El email del admin es requerido")]
    [EmailAddress]
    public string AdminEmail { get; set; } = string.Empty;

    [Required(ErrorMessage = "La contraseña del admin es requerida")]
    [MinLength(6)]
    public string AdminPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "El nombre del admin es requerido")]
    public string AdminNombre { get; set; } = string.Empty;

    // Plan inicial
    public int PlanId { get; set; } = 1;
}

public class TenantActualizarDto
{
    [Required(ErrorMessage = "El nombre es requerido")]
    [StringLength(200)]
    public string Nombre { get; set; } = string.Empty;

    [StringLength(20)]
    public string? Nit { get; set; }

    [EmailAddress]
    public string? Email { get; set; }

    [StringLength(20)]
    public string? Telefono { get; set; }

    public string? Direccion { get; set; }
}

public class TenantCambiarEstadoDto
{
    [Required]
    public string Estado { get; set; } = string.Empty; // activo, suspendido, cancelado

    public string? Motivo { get; set; }
}
