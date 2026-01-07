namespace MVP.Core.DTOs.Usuarios;

/// <summary>
/// DTO para mostrar un usuario
/// </summary>
public class UsuarioDto
{
    public int Id { get; set; }
    public string Email { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string Rol { get; set; } = null!;
    public string? Telefono { get; set; }
    public string? AvatarUrl { get; set; }
    public string Estado { get; set; } = null!;
    public bool Activo { get; set; }
    public DateTime FechaCreacion { get; set; }
    public DateTime? UltimoAcceso { get; set; }
}

/// <summary>
/// DTO para crear un usuario
/// </summary>
public class UsuarioCrearDto
{
    public string Email { get; set; } = null!;
    public string Password { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string Rol { get; set; } = "vendedor";
    public string? Telefono { get; set; }
}

/// <summary>
/// DTO para activar cuenta y establecer password
/// </summary>
public class ActivarCuentaDto
{
    public string Token { get; set; } = null!;
    public string Password { get; set; } = null!;
}

/// <summary>
/// DTO para solicitar recuperacion de password
/// </summary>
public class SolicitarRecuperacionDto
{
    public string Email { get; set; } = null!;
}

/// <summary>
/// DTO para recuperar password con token
/// </summary>
public class RecuperarPasswordDto
{
    public string Token { get; set; } = null!;
    public string PasswordNuevo { get; set; } = null!;
}

/// <summary>
/// DTO para actualizar un usuario
/// </summary>
public class UsuarioActualizarDto
{
    public string Email { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string Rol { get; set; } = null!;
    public string? Telefono { get; set; }
    public string? AvatarUrl { get; set; }
    public bool Activo { get; set; } = true;
}

/// <summary>
/// DTO para cambiar password
/// </summary>
public class CambiarPasswordDto
{
    public string PasswordActual { get; set; } = null!;
    public string PasswordNuevo { get; set; } = null!;
}

/// <summary>
/// DTO para perfil del usuario actual
/// </summary>
public class PerfilUsuarioDto
{
    public int Id { get; set; }
    public string Email { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string Rol { get; set; } = null!;
    public string? Telefono { get; set; }
    public string? AvatarUrl { get; set; }
    public int TenantId { get; set; }
    public string TenantNombre { get; set; } = null!;
}
