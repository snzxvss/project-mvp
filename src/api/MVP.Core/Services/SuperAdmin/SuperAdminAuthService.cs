using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Data;
using MVP.Data.Entities;

namespace MVP.Core.Services.SuperAdmin;

public class SuperAdminAuthService : ISuperAdminAuthService
{
    private readonly MVPContext _context;
    private readonly IConfiguration _configuration;

    public SuperAdminAuthService(MVPContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    public bool ValidarLicencia(string licencia)
    {
        var licenciaConfig = _configuration["SuperAdmin:Licencia"];
        return !string.IsNullOrEmpty(licenciaConfig) && licencia == licenciaConfig;
    }

    public async Task<SuperAdminAuthRespuestaDto> LoginAsync(SuperAdminLoginDto dto)
    {
        // Validar licencia primero
        if (!ValidarLicencia(dto.Licencia))
            throw new UnauthorizedAccessException("Licencia invalida");

        var superAdmin = await _context.SuperAdmins
            .FirstOrDefaultAsync(sa => sa.Email == dto.Email);

        if (superAdmin == null)
            throw new UnauthorizedAccessException("Credenciales invalidas");

        // Verificar si esta bloqueado
        if (superAdmin.BloqueadoHasta.HasValue && superAdmin.BloqueadoHasta > DateTime.UtcNow)
            throw new InvalidOperationException("Cuenta bloqueada temporalmente. Intente mas tarde.");

        // Verificar password
        if (string.IsNullOrEmpty(superAdmin.PasswordHash) ||
            !BCrypt.Net.BCrypt.Verify(dto.Password, superAdmin.PasswordHash))
        {
            // Incrementar intentos fallidos
            superAdmin.IntentosFallidos = (superAdmin.IntentosFallidos ?? 0) + 1;
            if (superAdmin.IntentosFallidos >= 5)
            {
                superAdmin.BloqueadoHasta = DateTime.UtcNow.AddMinutes(30);
            }
            await _context.SaveChangesAsync();
            throw new UnauthorizedAccessException("Credenciales invalidas");
        }

        // Verificar estado
        if (superAdmin.Estado != "activo")
            throw new InvalidOperationException("Cuenta inactiva");

        // Login exitoso
        superAdmin.UltimoAcceso = DateTime.UtcNow;
        superAdmin.IntentosFallidos = 0;
        superAdmin.BloqueadoHasta = null;

        // Generar tokens
        var token = GenerarJwtToken(superAdmin);
        var refreshToken = await GenerarRefreshTokenAsync(superAdmin.Id);

        await _context.SaveChangesAsync();

        return new SuperAdminAuthRespuestaDto
        {
            Token = token,
            RefreshToken = refreshToken,
            Expiracion = DateTime.UtcNow.AddMinutes(GetExpiryMinutes()),
            Usuario = MapToDto(superAdmin)
        };
    }

    public async Task<SuperAdminAuthRespuestaDto?> RefreshTokenAsync(string refreshToken)
    {
        var token = await _context.SuperAdminRefreshTokens
            .Include(rt => rt.SuperAdmin)
            .FirstOrDefaultAsync(rt => rt.Token == refreshToken && rt.Revocado != true);

        if (token == null || token.Expira < DateTime.UtcNow)
            return null;

        var superAdmin = token.SuperAdmin;
        if (superAdmin.Estado != "activo")
            return null;

        // Revocar token actual
        token.Revocado = true;

        // Generar nuevos tokens
        var newJwtToken = GenerarJwtToken(superAdmin);
        var newRefreshToken = await GenerarRefreshTokenAsync(superAdmin.Id);

        await _context.SaveChangesAsync();

        return new SuperAdminAuthRespuestaDto
        {
            Token = newJwtToken,
            RefreshToken = newRefreshToken,
            Expiracion = DateTime.UtcNow.AddMinutes(GetExpiryMinutes()),
            Usuario = MapToDto(superAdmin)
        };
    }

    public async Task RevocarTokenAsync(string refreshToken)
    {
        var token = await _context.SuperAdminRefreshTokens
            .FirstOrDefaultAsync(rt => rt.Token == refreshToken);

        if (token != null)
        {
            token.Revocado = true;
            await _context.SaveChangesAsync();
        }
    }

    public async Task<SuperAdminDto?> ObtenerPorIdAsync(int id)
    {
        var superAdmin = await _context.SuperAdmins.FindAsync(id);
        return superAdmin == null ? null : MapToDto(superAdmin);
    }

    private string GenerarJwtToken(MVP.Data.Entities.SuperAdmin superAdmin)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(GetJwtKey()));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, superAdmin.Id.ToString()),
            new(ClaimTypes.Email, superAdmin.Email),
            new(ClaimTypes.Name, superAdmin.Nombre),
            new(ClaimTypes.Role, superAdmin.Rol ?? "superadmin"),
            new("tipo", "superadmin")
        };

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(GetExpiryMinutes()),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private async Task<string> GenerarRefreshTokenAsync(int superAdminId)
    {
        var randomBytes = new byte[64];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomBytes);

        var tokenString = Convert.ToBase64String(randomBytes);

        var refreshToken = new SuperAdminRefreshToken
        {
            SuperAdminId = superAdminId,
            Token = tokenString,
            Expira = DateTime.UtcNow.AddDays(7),
            CreadoEn = DateTime.UtcNow
        };

        _context.SuperAdminRefreshTokens.Add(refreshToken);
        await _context.SaveChangesAsync();

        return tokenString;
    }

    private string GetJwtKey()
    {
        return _configuration["Jwt:Key"] ?? "MvpSecretKey2024!@#$%^&*()_+SuperSecure123456789";
    }

    private int GetExpiryMinutes()
    {
        return int.TryParse(_configuration["Jwt:ExpiryMinutes"], out int minutes) ? minutes : 60;
    }

    private static SuperAdminDto MapToDto(MVP.Data.Entities.SuperAdmin sa)
    {
        return new SuperAdminDto
        {
            Id = sa.Id,
            Email = sa.Email,
            Nombre = sa.Nombre,
            Rol = sa.Rol ?? "superadmin",
            Estado = sa.Estado ?? "activo",
            UltimoAcceso = sa.UltimoAcceso,
            FechaCreacion = sa.CreadoEn ?? DateTime.UtcNow
        };
    }
}
