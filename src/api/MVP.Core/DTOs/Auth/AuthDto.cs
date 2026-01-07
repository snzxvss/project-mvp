namespace MVP.Core.DTOs.Auth;

/// <summary>
/// DTO para solicitud de login
/// </summary>
public class LoginDto
{
    public string Email { get; set; } = null!;
    public string Password { get; set; } = null!;
}

/// <summary>
/// DTO para respuesta de autenticacion
/// </summary>
public class AuthRespuestaDto
{
    public string Token { get; set; } = null!;
    public string RefreshToken { get; set; } = null!;
    public DateTime Expiracion { get; set; }
    public UsuarioAutenticadoDto Usuario { get; set; } = null!;
}

/// <summary>
/// DTO para usuario autenticado
/// </summary>
public class UsuarioAutenticadoDto
{
    public int Id { get; set; }
    public string Email { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string Rol { get; set; } = null!;
    public string? AvatarUrl { get; set; }
    public int TenantId { get; set; }
    public string TenantNombre { get; set; } = null!;
    public string? TenantPlan { get; set; }
    public List<string> Permisos { get; set; } = new();
}

/// <summary>
/// DTO para registro de nuevo usuario/tenant
/// </summary>
public class RegistroDto
{
    // Datos del usuario
    public string Email { get; set; } = null!;
    public string Password { get; set; } = null!;
    public string Nombre { get; set; } = null!;
    public string? Telefono { get; set; }

    // Datos de la empresa (nuevo tenant)
    public string NombreEmpresa { get; set; } = null!;
    public string? NIT { get; set; }
}

/// <summary>
/// DTO para refresh token
/// </summary>
public class RefreshTokenDto
{
    public string RefreshToken { get; set; } = null!;
}

/// <summary>
/// DTO para login con Google
/// </summary>
public class GoogleLoginDto
{
    public string IdToken { get; set; } = null!;
}

/// <summary>
/// DTO para respuesta de registro (sin login automatico)
/// </summary>
public class RegistroRespuestaDto
{
    public bool Exitoso { get; set; }
    public string Mensaje { get; set; } = null!;
    public string Email { get; set; } = null!;
}

/// <summary>
/// DTO para verificar email
/// </summary>
public class VerificarEmailDto
{
    public string Token { get; set; } = null!;
}

/// <summary>
/// DTO para reenviar verificacion
/// </summary>
public class ReenviarVerificacionDto
{
    public string Email { get; set; } = null!;
}
