using MVP.Core.DTOs.Configuracion;

namespace MVP.Core.Services.Interfaces;

public interface IConfiguracionService
{
    Task<EmpresaDto> ObtenerEmpresaAsync();
    Task<EmpresaDto> ActualizarEmpresaAsync(EmpresaActualizarDto dto);
    Task<string> ActualizarLogoAsync(Stream archivo, string nombreArchivo);
    Task<PreferenciasDto> ObtenerPreferenciasAsync();
    Task<PreferenciasDto> ActualizarPreferenciasAsync(PreferenciasDto dto);
}
