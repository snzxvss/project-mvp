using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Usuarios;

namespace MVP.Core.Services.Interfaces;

public interface IUsuarioService
{
    Task<PaginacionResultado<UsuarioDto>> ObtenerTodosAsync(PaginacionParametros paginacion);
    Task<UsuarioDto?> ObtenerPorIdAsync(int id);
    Task<UsuarioDto?> ObtenerPorEmailAsync(string email);
    Task<UsuarioDto> CrearAsync(UsuarioCrearDto dto);
    Task<UsuarioDto> ActualizarAsync(int id, UsuarioActualizarDto dto);
    Task<bool> CambiarPasswordAsync(int id, CambiarPasswordDto dto);
    Task<bool> DesactivarAsync(int id);
    Task ActualizarUltimoAccesoAsync(int id);

    // Activacion de cuenta
    Task<bool> ValidarTokenActivacionAsync(string token);
    Task<UsuarioDto> ActivarCuentaAsync(ActivarCuentaDto dto);
    Task ReenviarActivacionAsync(int id);

    // Recuperacion de password
    Task<bool> SolicitarRecuperacionAsync(SolicitarRecuperacionDto dto);
    Task<bool> ValidarTokenRecuperacionAsync(string token);
    Task<bool> RecuperarPasswordAsync(RecuperarPasswordDto dto);
}
