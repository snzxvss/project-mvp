using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Usuarios;
using MVP.Core.Services.Interfaces;
using MVP.Data;
using MVP.Data.Entities;
using BCrypt.Net;

namespace MVP.Core.Services;

public class UsuarioService : IUsuarioService
{
    private readonly MVPContext _context;
    private readonly IEmailService _emailService;
    private readonly IConfiguration _configuration;
    private const int TokenExpiracionHoras = 48;
    private const int MaxIntentosRecuperacionPorHora = 3;

    public UsuarioService(MVPContext context, IEmailService emailService, IConfiguration configuration)
    {
        _context = context;
        _emailService = emailService;
        _configuration = configuration;
    }

    public async Task<PaginacionResultado<UsuarioDto>> ObtenerTodosAsync(PaginacionParametros paginacion)
    {
        var query = _context.Usuarios.AsQueryable();

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderBy(u => u.Nombre)
            .Skip((paginacion.PageNumber - 1) * paginacion.PageSize)
            .Take(paginacion.PageSize)
            .Select(u => MapToDto(u))
            .ToListAsync();

        return new PaginacionResultado<UsuarioDto>
        {
            Items = items,
            TotalCount = totalCount,
            PageNumber = paginacion.PageNumber,
            PageSize = paginacion.PageSize
        };
    }

    public async Task<UsuarioDto?> ObtenerPorIdAsync(int id)
    {
        var usuario = await _context.Usuarios.FindAsync(id);
        return usuario == null ? null : MapToDto(usuario);
    }

    public async Task<UsuarioDto?> ObtenerPorEmailAsync(string email)
    {
        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(u => u.Email == email);
        return usuario == null ? null : MapToDto(usuario);
    }

    public async Task<UsuarioDto> CrearAsync(UsuarioCrearDto dto)
    {
        if (_context.CurrentTenantId == null)
            throw new InvalidOperationException("Tenant no configurado");

        // Verificar email unico
        var existeEmail = await _context.Usuarios
            .AnyAsync(u => u.Email == dto.Email);
        if (existeEmail)
            throw new InvalidOperationException($"Ya existe un usuario con el email {dto.Email}");

        var usuario = new Usuario
        {
            TenantId = _context.CurrentTenantId.Value,
            Email = dto.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Nombre = dto.Nombre,
            Telefono = dto.Telefono,
            Rol = dto.Rol,
            Estado = "activo",
            EmailVerificado = true,
            CreadoEn = DateTime.UtcNow
        };

        _context.Usuarios.Add(usuario);
        await _context.SaveChangesAsync();

        return MapToDto(usuario);
    }

    public async Task<UsuarioDto> ActualizarAsync(int id, UsuarioActualizarDto dto)
    {
        var usuario = await _context.Usuarios.FindAsync(id);
        if (usuario == null)
            throw new KeyNotFoundException($"Usuario con ID {id} no encontrado");

        // Verificar email unico si cambio
        if (usuario.Email != dto.Email)
        {
            var existeEmail = await _context.Usuarios
                .AnyAsync(u => u.Email == dto.Email && u.Id != id);
            if (existeEmail)
                throw new InvalidOperationException($"Ya existe un usuario con el email {dto.Email}");
        }

        usuario.Email = dto.Email;
        usuario.Nombre = dto.Nombre;
        usuario.Telefono = dto.Telefono;
        usuario.Rol = dto.Rol;
        usuario.Avatar = dto.AvatarUrl;
        usuario.Estado = dto.Activo ? "activo" : "inactivo";
        usuario.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return MapToDto(usuario);
    }

    public async Task<bool> CambiarPasswordAsync(int id, CambiarPasswordDto dto)
    {
        var usuario = await _context.Usuarios.FindAsync(id);
        if (usuario == null)
            throw new KeyNotFoundException($"Usuario con ID {id} no encontrado");

        // Verificar password actual
        if (string.IsNullOrEmpty(usuario.PasswordHash) ||
            !BCrypt.Net.BCrypt.Verify(dto.PasswordActual, usuario.PasswordHash))
        {
            throw new InvalidOperationException("La contraseña actual es incorrecta");
        }

        usuario.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.PasswordNuevo);
        usuario.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DesactivarAsync(int id)
    {
        var usuario = await _context.Usuarios.FindAsync(id);
        if (usuario == null)
            return false;

        usuario.Estado = "inactivo";
        usuario.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task ActualizarUltimoAccesoAsync(int id)
    {
        var usuario = await _context.Usuarios.FindAsync(id);
        if (usuario != null)
        {
            usuario.UltimoAcceso = DateTime.UtcNow;
            usuario.IntentosFallidos = 0;
            await _context.SaveChangesAsync();
        }
    }

    // ========== Activacion de cuenta ==========

    public async Task<bool> ValidarTokenActivacionAsync(string token)
    {
        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(u => u.ResetPasswordToken == token
                && u.ResetPasswordExpira > DateTime.UtcNow
                && u.Estado == "pendiente");

        return usuario != null;
    }

    public async Task<UsuarioDto> ActivarCuentaAsync(ActivarCuentaDto dto)
    {
        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(u => u.ResetPasswordToken == dto.Token
                && u.ResetPasswordExpira > DateTime.UtcNow
                && u.Estado == "pendiente");

        if (usuario == null)
            throw new InvalidOperationException("TOKEN_INVALIDO_O_EXPIRADO");

        usuario.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
        usuario.Estado = "activo";
        usuario.EmailVerificado = true;
        usuario.ResetPasswordToken = null;
        usuario.ResetPasswordExpira = null;
        usuario.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return MapToDto(usuario);
    }

    public async Task ReenviarActivacionAsync(int id)
    {
        var usuario = await _context.Usuarios.FindAsync(id);
        if (usuario == null)
            throw new KeyNotFoundException($"Usuario con ID {id} no encontrado");

        if (usuario.Estado != "pendiente")
            throw new InvalidOperationException("El usuario ya ha activado su cuenta");

        // Generar nuevo token
        var token = GenerarToken();
        usuario.ResetPasswordToken = token;
        usuario.ResetPasswordExpira = DateTime.UtcNow.AddHours(TokenExpiracionHoras);
        usuario.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        // Enviar email de activacion
        await _emailService.EnviarVerificacionEmailAsync(usuario.Email, usuario.Nombre, token);
    }

    // ========== Recuperacion de password ==========

    public async Task<bool> SolicitarRecuperacionAsync(SolicitarRecuperacionDto dto)
    {
        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(u => u.Email == dto.Email && u.Estado == "activo");

        // Si no existe, retornamos true por seguridad (no revelar si existe el email)
        if (usuario == null)
            return true;

        // Control de abuso: verificar intentos recientes
        var intentosRecientes = await _context.Usuarios
            .CountAsync(u => u.Email == dto.Email
                && u.ResetPasswordExpira > DateTime.UtcNow.AddHours(-1));

        if (usuario.ResetPasswordExpira.HasValue &&
            usuario.ResetPasswordExpira > DateTime.UtcNow.AddHours(-1))
        {
            // Ya se envio un email recientemente
            var minutosRestantes = (int)(usuario.ResetPasswordExpira.Value.AddHours(-TokenExpiracionHoras + 1) - DateTime.UtcNow).TotalMinutes;
            if (minutosRestantes > 0)
            {
                throw new InvalidOperationException($"ESPERA_PARA_REENVIAR:{minutosRestantes}");
            }
        }

        // Generar token
        var token = GenerarToken();
        usuario.ResetPasswordToken = token;
        usuario.ResetPasswordExpira = DateTime.UtcNow.AddHours(TokenExpiracionHoras);
        usuario.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        // Enviar email de recuperacion
        await _emailService.EnviarRecuperacionPasswordAsync(usuario.Email, usuario.Nombre, token);

        return true;
    }

    public async Task<bool> ValidarTokenRecuperacionAsync(string token)
    {
        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(u => u.ResetPasswordToken == token
                && u.ResetPasswordExpira > DateTime.UtcNow
                && u.Estado == "activo");

        return usuario != null;
    }

    public async Task<bool> RecuperarPasswordAsync(RecuperarPasswordDto dto)
    {
        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(u => u.ResetPasswordToken == dto.Token
                && u.ResetPasswordExpira > DateTime.UtcNow
                && u.Estado == "activo");

        if (usuario == null)
            throw new InvalidOperationException("TOKEN_INVALIDO_O_EXPIRADO");

        usuario.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.PasswordNuevo);
        usuario.ResetPasswordToken = null;
        usuario.ResetPasswordExpira = null;
        usuario.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return true;
    }

    // ========== Helpers ==========

    private static string GenerarToken()
    {
        return Convert.ToBase64String(Guid.NewGuid().ToByteArray())
            .Replace("/", "_")
            .Replace("+", "-")
            .Replace("=", "")[..22]; // Token seguro de 22 caracteres
    }

    private static UsuarioDto MapToDto(Usuario u)
    {
        return new UsuarioDto
        {
            Id = u.Id,
            Email = u.Email,
            Nombre = u.Nombre,
            Rol = u.Rol,
            Telefono = u.Telefono,
            AvatarUrl = u.Avatar,
            Estado = u.Estado ?? "activo",
            Activo = u.Estado == "activo",
            FechaCreacion = u.CreadoEn ?? DateTime.MinValue,
            UltimoAcceso = u.UltimoAcceso
        };
    }
}
