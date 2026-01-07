using MVP.Core.DTOs.Categorias;

namespace MVP.Core.Services.Interfaces;

public interface ICategoriaService
{
    Task<List<CategoriaDto>> ObtenerTodasAsync();
    Task<CategoriaDto?> ObtenerPorIdAsync(int id);
    Task<CategoriaDto> CrearAsync(CategoriaCrearDto dto);
    Task<CategoriaDto> ActualizarAsync(int id, CategoriaActualizarDto dto);
    Task<bool> EliminarAsync(int id);
    Task<List<CategoriaSelectDto>> ObtenerParaSelectAsync();
}
