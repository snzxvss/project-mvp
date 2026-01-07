using MVP.Core.DTOs.SuperAdmin;

namespace MVP.Core.Services.SuperAdmin;

public interface ISuperAdminConfigService
{
    Task<BrightDataConfigDto> ObtenerBrightDataConfigAsync();
    Task ActualizarBrightDataConfigAsync(BrightDataConfigUpdateDto dto);
    Task<BrightDataTestResultDto> ProbarConexionBrightDataAsync();
    Task<BrightDataAllowlistDto> ObtenerAllowlistAsync();
    Task AgregarIpAllowlistAsync(string ip);
    Task EliminarIpAllowlistAsync(string ip);

    // LLM Configuration
    Task<LlmConfigDto> ObtenerLlmConfigAsync();
    Task<LlmConfigInternalDto> ObtenerLlmConfigInternaAsync();
    Task ActualizarLlmConfigAsync(LlmConfigUpdateDto dto);
}
