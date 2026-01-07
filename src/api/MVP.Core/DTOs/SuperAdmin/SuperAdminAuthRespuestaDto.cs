namespace MVP.Core.DTOs.SuperAdmin;

public class SuperAdminAuthRespuestaDto
{
    public string Token { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;
    public DateTime Expiracion { get; set; }
    public SuperAdminDto Usuario { get; set; } = null!;
}

public class SuperAdminRefreshTokenDto
{
    public string RefreshToken { get; set; } = string.Empty;
}
