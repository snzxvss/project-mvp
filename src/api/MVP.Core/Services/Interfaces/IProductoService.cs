using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Productos;

namespace MVP.Core.Services.Interfaces;

public interface IProductoService
{
    Task<PaginacionResultado<ProductoDto>> ObtenerTodosAsync(ProductoBusquedaDto filtros, PaginacionParametros paginacion);
    Task<ProductoDto?> ObtenerPorIdAsync(int id);
    Task<ProductoDto?> ObtenerPorCodigoAsync(string codigo);
    Task<ProductoDto> CrearAsync(ProductoCrearDto dto);
    Task<ProductoDto> ActualizarAsync(int id, ProductoActualizarDto dto);
    Task<bool> EliminarAsync(int id);
    Task<List<ProductoDto>> BuscarAsync(string termino, int limite = 10);
    Task<List<ProductoDto>> ObtenerBajoStockAsync();
}
