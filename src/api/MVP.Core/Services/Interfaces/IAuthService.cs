using MVP.Core.DTOs.Auth;

namespace MVP.Core.Services.Interfaces;

public interface IAuthService
{
    Task<AuthRespuestaDto?> LoginAsync(LoginDto dto);
    Task<RegistroRespuestaDto> RegistrarAsync(RegistroDto dto);
    Task<AuthRespuestaDto?> RefreshTokenAsync(RefreshTokenDto dto);
    Task<AuthRespuestaDto?> LoginGoogleAsync(GoogleLoginDto dto);
    Task<bool> ValidarTokenAsync(string token);
    Task RevocarTokenAsync(string refreshToken);

    // Verificacion de email
    Task<bool> VerificarEmailAsync(string token);
    Task<bool> ReenviarVerificacionAsync(string email);
}
