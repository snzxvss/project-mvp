using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using MVP.Core.DTOs.Auth;
using MVP.Core.Services.Interfaces;
using MVP.Data;
using MVP.Data.Entities;
using BCrypt.Net;

namespace MVP.Core.Services;

public class AuthService : IAuthService
{
    private readonly MVPContext _context;
    private readonly IConfiguration _configuration;
    private readonly IEmailService _emailService;

    public AuthService(MVPContext context, IConfiguration configuration, IEmailService emailService)
    {
        _context = context;
        _configuration = configuration;
        _emailService = emailService;
    }

    public async Task<AuthRespuestaDto?> LoginAsync(LoginDto dto)
    {
        // IgnoreQueryFilters para buscar usuario sin filtro de tenant (aun no autenticado)
        var usuario = await _context.Usuarios
            .IgnoreQueryFilters()
            .Include(u => u.Tenant)
            .FirstOrDefaultAsync(u => u.Email == dto.Email);

        if (usuario == null)
            return null;

        // Verificar si esta bloqueado
        if (usuario.BloqueadoHasta.HasValue && usuario.BloqueadoHasta > DateTime.UtcNow)
            throw new InvalidOperationException("Usuario bloqueado temporalmente. Intente mas tarde.");

        // Verificar password
        if (string.IsNullOrEmpty(usuario.PasswordHash) ||
            !BCrypt.Net.BCrypt.Verify(dto.Password, usuario.PasswordHash))
        {
            // Incrementar intentos fallidos
            usuario.IntentosFallidos = (usuario.IntentosFallidos ?? 0) + 1;
            if (usuario.IntentosFallidos >= 5)
            {
                usuario.BloqueadoHasta = DateTime.UtcNow.AddMinutes(15);
            }
            await _context.SaveChangesAsync();
            return null;
        }

        // Verificar estado
        if (usuario.Estado != "activo")
            throw new InvalidOperationException("Usuario inactivo");

        // Verificar que el email este verificado
        if (usuario.EmailVerificado != true)
            throw new InvalidOperationException("EMAIL_NO_VERIFICADO");

        // Login exitoso
        usuario.UltimoAcceso = DateTime.UtcNow;
        usuario.IntentosFallidos = 0;
        usuario.BloqueadoHasta = null;

        // Generar tokens
        var token = GenerarJwtToken(usuario);
        var refreshToken = await GenerarRefreshTokenAsync(usuario.Id);

        await _context.SaveChangesAsync();

        return new AuthRespuestaDto
        {
            Token = token,
            RefreshToken = refreshToken,
            Expiracion = DateTime.UtcNow.AddMinutes(GetExpiryMinutes()),
            Usuario = await MapToUsuarioAutenticadoAsync(usuario)
        };
    }

    public async Task<RegistroRespuestaDto> RegistrarAsync(RegistroDto dto)
    {
        // Verificar email unico globalmente
        var existeEmail = await _context.Usuarios
            .IgnoreQueryFilters()
            .AnyAsync(u => u.Email == dto.Email);

        if (existeEmail)
            throw new InvalidOperationException($"Ya existe un usuario con el email {dto.Email}");

        // Generar token de verificacion
        var tokenVerificacion = GenerarTokenVerificacion();

        // Crear nuevo tenant
        var tenant = new Tenant
        {
            Codigo = GenerarCodigoTenant(dto.NombreEmpresa),
            Nombre = dto.NombreEmpresa,
            Nit = dto.NIT,
            Estado = "activo",
            CreadoEn = DateTime.UtcNow
        };

        _context.Tenants.Add(tenant);
        await _context.SaveChangesAsync();

        // Crear usuario admin (NO verificado)
        var usuario = new Usuario
        {
            TenantId = tenant.Id,
            Email = dto.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Nombre = dto.Nombre,
            Telefono = dto.Telefono,
            Rol = "admin",
            Estado = "activo",
            EmailVerificado = false,
            ResetPasswordToken = tokenVerificacion, // Reutilizamos este campo para el token de verificacion
            ResetPasswordExpira = DateTime.UtcNow.AddHours(24), // Token valido por 24 horas
            CreadoEn = DateTime.UtcNow
        };

        _context.Usuarios.Add(usuario);
        await _context.SaveChangesAsync();

        // Obtener plan gratuito por codigo (no hardcodear ID)
        var planGratuito = await _context.Planes
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(p => p.Codigo == "gratuito");

        if (planGratuito == null)
            throw new InvalidOperationException("No se encontro el plan gratuito en la base de datos");

        // Crear suscripcion con plan gratuito
        var suscripcion = new Suscripcione
        {
            TenantId = tenant.Id,
            PlanId = planGratuito.Id,
            FechaInicio = DateOnly.FromDateTime(DateTime.UtcNow),
            FechaFin = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(30)), // Trial de 30 dias
            Estado = "activa",
            CreadoEn = DateTime.UtcNow
        };

        _context.Suscripciones.Add(suscripcion);
        await _context.SaveChangesAsync();

        // Enviar email de verificacion
        try
        {
            await _emailService.EnviarVerificacionEmailAsync(dto.Email, dto.Nombre, tokenVerificacion);
        }
        catch
        {
            // Log el error pero no fallar el registro
            // El usuario puede solicitar reenvio
        }

        // NO retornamos tokens - el usuario debe verificar su email primero
        return new RegistroRespuestaDto
        {
            Exitoso = true,
            Mensaje = "Registro exitoso. Revisa tu correo electronico para verificar tu cuenta.",
            Email = dto.Email
        };
    }

    public async Task<AuthRespuestaDto?> RefreshTokenAsync(RefreshTokenDto dto)
    {
        // IgnoreQueryFilters para refresh token (usuario puede no tener tenant en contexto)
        var refreshToken = await _context.RefreshTokens
            .IgnoreQueryFilters()
            .Include(rt => rt.Usuario)
                .ThenInclude(u => u.Tenant)
            .FirstOrDefaultAsync(rt => rt.Token == dto.RefreshToken && rt.Revocado != true);

        if (refreshToken == null || refreshToken.Expira < DateTime.UtcNow)
            return null;

        var usuario = refreshToken.Usuario;
        if (usuario.Estado != "activo")
            return null;

        // Revocar token actual
        refreshToken.Revocado = true;

        // Generar nuevos tokens
        var token = GenerarJwtToken(usuario);
        var newRefreshToken = await GenerarRefreshTokenAsync(usuario.Id);

        await _context.SaveChangesAsync();

        return new AuthRespuestaDto
        {
            Token = token,
            RefreshToken = newRefreshToken,
            Expiracion = DateTime.UtcNow.AddMinutes(GetExpiryMinutes()),
            Usuario = await MapToUsuarioAutenticadoAsync(usuario)
        };
    }

    public async Task<AuthRespuestaDto?> LoginGoogleAsync(GoogleLoginDto dto)
    {
        // TODO: Implementar validacion de token de Google
        // Por ahora retorna null
        await Task.CompletedTask;
        return null;
    }

    public async Task<bool> ValidarTokenAsync(string token)
    {
        try
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            var key = Encoding.UTF8.GetBytes(GetJwtKey());

            tokenHandler.ValidateToken(token, new TokenValidationParameters
            {
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(key),
                ValidateIssuer = true,
                ValidIssuer = _configuration["Jwt:Issuer"],
                ValidateAudience = true,
                ValidAudience = _configuration["Jwt:Audience"],
                ValidateLifetime = true,
                ClockSkew = TimeSpan.Zero
            }, out _);

            return true;
        }
        catch
        {
            return false;
        }
    }

    public async Task RevocarTokenAsync(string refreshToken)
    {
        var token = await _context.RefreshTokens
            .FirstOrDefaultAsync(rt => rt.Token == refreshToken);

        if (token != null)
        {
            token.Revocado = true;
            await _context.SaveChangesAsync();
        }
    }

    private string GenerarJwtToken(Usuario usuario)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(GetJwtKey()));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, usuario.Id.ToString()),
            new(ClaimTypes.Email, usuario.Email),
            new(ClaimTypes.Name, usuario.Nombre),
            new(ClaimTypes.Role, usuario.Rol),
            new("tenant_id", usuario.TenantId.ToString())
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

    private async Task<string> GenerarRefreshTokenAsync(int usuarioId)
    {
        var randomBytes = new byte[64];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomBytes);

        var token = Convert.ToBase64String(randomBytes);

        var refreshToken = new RefreshToken
        {
            UsuarioId = usuarioId,
            Token = token,
            Expira = DateTime.UtcNow.AddDays(7),
            CreadoEn = DateTime.UtcNow
        };

        _context.RefreshTokens.Add(refreshToken);
        await _context.SaveChangesAsync();

        return token;
    }

    private string GetJwtKey()
    {
        return _configuration["Jwt:Key"] ?? "MvpSecretKey2024!@#$%^&*()_+SuperSecure123456789";
    }

    private int GetExpiryMinutes()
    {
        return int.TryParse(_configuration["Jwt:ExpiryMinutes"], out int minutes) ? minutes : 60;
    }

    private static string GenerarCodigoTenant(string nombre)
    {
        var codigo = new string(nombre
            .ToUpper()
            .Where(char.IsLetterOrDigit)
            .Take(6)
            .ToArray());

        return $"{codigo}{DateTime.UtcNow:mmss}";
    }

    private async Task<UsuarioAutenticadoDto> MapToUsuarioAutenticadoAsync(Usuario u)
    {
        // Obtener suscripcion activa del tenant
        var suscripcion = await _context.Suscripciones
            .Include(s => s.Plan)
            .Where(s => s.TenantId == u.TenantId && s.Estado == "activa")
            .OrderByDescending(s => s.CreadoEn)
            .FirstOrDefaultAsync();

        return new UsuarioAutenticadoDto
        {
            Id = u.Id,
            Email = u.Email,
            Nombre = u.Nombre,
            Rol = u.Rol,
            AvatarUrl = u.Avatar,
            TenantId = u.TenantId,
            TenantNombre = u.Tenant?.Nombre ?? "",
            TenantPlan = suscripcion?.Plan?.Nombre ?? "Sin plan",
            Permisos = new List<string>() // TODO: Cargar permisos segun rol
        };
    }

    public async Task<bool> VerificarEmailAsync(string token)
    {
        var usuario = await _context.Usuarios
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(u => u.ResetPasswordToken == token);

        if (usuario == null)
            return false;

        // Verificar que el token no haya expirado
        if (usuario.ResetPasswordExpira.HasValue && usuario.ResetPasswordExpira < DateTime.UtcNow)
            return false;

        // Marcar como verificado y limpiar token
        usuario.EmailVerificado = true;
        usuario.ResetPasswordToken = null;
        usuario.ResetPasswordExpira = null;
        usuario.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> ReenviarVerificacionAsync(string email)
    {
        var usuario = await _context.Usuarios
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(u => u.Email == email);

        if (usuario == null)
            return false;

        // Si ya esta verificado, no hacer nada
        if (usuario.EmailVerificado == true)
            return false;

        // Generar nuevo token
        var tokenVerificacion = GenerarTokenVerificacion();
        usuario.ResetPasswordToken = tokenVerificacion;
        usuario.ResetPasswordExpira = DateTime.UtcNow.AddHours(24);
        usuario.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        // Enviar email
        await _emailService.EnviarVerificacionEmailAsync(email, usuario.Nombre, tokenVerificacion);

        return true;
    }

    private static string GenerarTokenVerificacion()
    {
        return Guid.NewGuid().ToString("N"); // Token sin guiones
    }
}
