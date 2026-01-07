using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.Inventario;

namespace MVP.Core.Services.Interfaces;

public interface IInventarioService
{
    /// <summary>
    /// Obtiene lista paginada de productos con stock y contadores globales
    /// </summary>
    Task<StockResultadoDto> ObtenerStockAsync(StockBusquedaDto filtros, PaginacionParametros paginacion);

    /// <summary>
    /// Obtiene solo los contadores de stock (para refresh rapido)
    /// </summary>
    Task<StockContadoresDto> ObtenerContadoresAsync();
}
