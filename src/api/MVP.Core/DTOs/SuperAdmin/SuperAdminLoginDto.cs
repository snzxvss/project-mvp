using System.ComponentModel.DataAnnotations;

namespace MVP.Core.DTOs.SuperAdmin;

public class SuperAdminLoginDto
{
    [Required(ErrorMessage = "El email es requerido")]
    [EmailAddress(ErrorMessage = "El email no es valido")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "La contraseña es requerida")]
    public string Password { get; set; } = string.Empty;

    [Required(ErrorMessage = "La licencia es requerida")]
    [StringLength(32, MinimumLength = 32, ErrorMessage = "La licencia debe tener exactamente 32 caracteres")]
    public string Licencia { get; set; } = string.Empty;
}
