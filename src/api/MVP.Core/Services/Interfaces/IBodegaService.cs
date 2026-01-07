using MVP.Core.DTOs.Bodegas;

namespace MVP.Core.Services.Interfaces;

public interface IBodegaService
{
    Task<List<BodegaDto>> ObtenerTodasAsync();
    Task<BodegaDto?> ObtenerPorIdAsync(int id);
    Task<BodegaDto> CrearAsync(BodegaCrearDto dto);
    Task<BodegaDto> ActualizarAsync(int id, BodegaActualizarDto dto);
    Task<bool> EliminarAsync(int id);
    Task<List<BodegaSelectDto>> ObtenerActivasAsync();
}
