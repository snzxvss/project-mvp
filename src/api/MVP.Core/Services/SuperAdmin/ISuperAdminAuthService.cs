using MVP.Core.DTOs.SuperAdmin;

namespace MVP.Core.Services.SuperAdmin;

public interface ISuperAdminAuthService
{
    Task<SuperAdminAuthRespuestaDto> LoginAsync(SuperAdminLoginDto dto);
    Task<SuperAdminAuthRespuestaDto?> RefreshTokenAsync(string refreshToken);
    Task RevocarTokenAsync(string refreshToken);
    Task<SuperAdminDto?> ObtenerPorIdAsync(int id);
    bool ValidarLicencia(string licencia);
}
