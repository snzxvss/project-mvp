using System.Diagnostics;
using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Data;
using MVP.Data.Entities;

namespace MVP.Core.Services.SuperAdmin;

public class SuperAdminConfigService : ISuperAdminConfigService
{
    private readonly MVPContext _context;
    private static readonly HttpClient _httpClient = new();

    // Claves de configuracion para Bright Data
    private const string KEY_CUSTOMER_ID = "BrightData:CustomerId";
    private const string KEY_ZONE = "BrightData:Zone";
    private const string KEY_API_KEY = "BrightData:ApiKey";
    private const string KEY_PROXY_PASSWORD = "BrightData:ProxyPassword";
    private const string KEY_DEFAULT_COUNTRY = "BrightData:DefaultCountry";
    private const string KEY_ALLOWLIST = "BrightData:Allowlist";

    // Claves de configuracion para IA/LLM
    private const string KEY_LLM_GROQ_API_KEY = "IA:GroqApiKey";
    private const string KEY_LLM_OPENAI_API_KEY = "IA:OpenAIApiKey";
    private const string KEY_LLM_DEFAULT_PROVIDER = "IA:DefaultProvider";
    private const string KEY_LLM_DEFAULT_MODEL = "IA:DefaultModel";

    public SuperAdminConfigService(MVPContext context)
    {
        _context = context;
    }

    public async Task<BrightDataConfigDto> ObtenerBrightDataConfigAsync()
    {
        var configs = await _context.ConfiguracionesGlobales
            .AsNoTracking()
            .Where(c => c.Clave.StartsWith("BrightData:"))
            .ToListAsync();

        var customerId = configs.FirstOrDefault(c => c.Clave == KEY_CUSTOMER_ID)?.Valor;
        var zone = configs.FirstOrDefault(c => c.Clave == KEY_ZONE)?.Valor;
        var apiKey = configs.FirstOrDefault(c => c.Clave == KEY_API_KEY)?.Valor;
        var proxyPassword = configs.FirstOrDefault(c => c.Clave == KEY_PROXY_PASSWORD)?.Valor;
        var defaultCountry = configs.FirstOrDefault(c => c.Clave == KEY_DEFAULT_COUNTRY)?.Valor;

        return new BrightDataConfigDto
        {
            CustomerId = customerId,
            Zone = zone,
            // Para secretos, solo indicar si estan configurados (no devolver el valor real)
            ApiKey = !string.IsNullOrEmpty(apiKey) ? "***configured***" : null,
            ProxyPassword = !string.IsNullOrEmpty(proxyPassword) ? "***configured***" : null,
            DefaultCountry = defaultCountry,
            IsConfigured = !string.IsNullOrEmpty(customerId) &&
                           !string.IsNullOrEmpty(zone) &&
                           !string.IsNullOrEmpty(apiKey) &&
                           !string.IsNullOrEmpty(proxyPassword)
        };
    }

    public async Task ActualizarBrightDataConfigAsync(BrightDataConfigUpdateDto dto)
    {
        await UpsertConfigAsync(KEY_CUSTOMER_ID, dto.CustomerId, false, "ID de cuenta Bright Data");
        await UpsertConfigAsync(KEY_ZONE, dto.Zone, false, "Zona del proxy Bright Data");

        // Solo actualizar secretos si se proporciona un valor real (no el placeholder)
        if (!string.IsNullOrEmpty(dto.ApiKey) && dto.ApiKey != "***configured***")
        {
            await UpsertConfigAsync(KEY_API_KEY, dto.ApiKey, true, "API Key para REST calls");
        }

        if (!string.IsNullOrEmpty(dto.ProxyPassword) && dto.ProxyPassword != "***configured***")
        {
            await UpsertConfigAsync(KEY_PROXY_PASSWORD, dto.ProxyPassword, true, "Password del proxy");
        }

        await UpsertConfigAsync(KEY_DEFAULT_COUNTRY, dto.DefaultCountry, false, "Pais por defecto");

        await _context.SaveChangesAsync();
    }

    public async Task<BrightDataTestResultDto> ProbarConexionBrightDataAsync()
    {
        try
        {
            var configs = await _context.ConfiguracionesGlobales
                .AsNoTracking()
                .Where(c => c.Clave.StartsWith("BrightData:"))
                .ToListAsync();

            var customerId = configs.FirstOrDefault(c => c.Clave == KEY_CUSTOMER_ID)?.Valor;
            var zone = configs.FirstOrDefault(c => c.Clave == KEY_ZONE)?.Valor;
            var proxyPassword = configs.FirstOrDefault(c => c.Clave == KEY_PROXY_PASSWORD)?.Valor;
            var defaultCountry = configs.FirstOrDefault(c => c.Clave == KEY_DEFAULT_COUNTRY)?.Valor ?? "co";

            if (string.IsNullOrEmpty(customerId) || string.IsNullOrEmpty(zone) || string.IsNullOrEmpty(proxyPassword))
            {
                return new BrightDataTestResultDto
                {
                    Exitoso = false,
                    Mensaje = "Configuracion incompleta. Faltan credenciales de Bright Data."
                };
            }

            // Construir proxy URL: http://brd-customer-{customer_id}-zone-{zone}:{password}@brd.superproxy.io:22225
            var proxyUser = $"brd-customer-{customerId}-zone-{zone}-country-{defaultCountry}";
            var proxyUrl = new Uri($"http://{proxyUser}:{proxyPassword}@brd.superproxy.io:22225");

            var handler = new HttpClientHandler
            {
                Proxy = new WebProxy(proxyUrl),
                UseProxy = true
            };

            using var client = new HttpClient(handler)
            {
                Timeout = TimeSpan.FromSeconds(30)
            };

            var sw = Stopwatch.StartNew();

            // Probar obteniendo la IP publica
            var response = await client.GetStringAsync("https://lumtest.com/myip.json");

            sw.Stop();

            var ipInfo = JsonSerializer.Deserialize<JsonElement>(response);
            var publicIp = ipInfo.TryGetProperty("ip", out var ipProp) ? ipProp.GetString() : "Desconocida";

            return new BrightDataTestResultDto
            {
                Exitoso = true,
                Mensaje = "Conexion exitosa con Bright Data",
                IpPublica = publicIp,
                TiempoRespuestaMs = (int)sw.ElapsedMilliseconds
            };
        }
        catch (HttpRequestException ex)
        {
            return new BrightDataTestResultDto
            {
                Exitoso = false,
                Mensaje = $"Error de conexion: {ex.Message}"
            };
        }
        catch (TaskCanceledException)
        {
            return new BrightDataTestResultDto
            {
                Exitoso = false,
                Mensaje = "Tiempo de espera agotado (30s)"
            };
        }
        catch (Exception ex)
        {
            return new BrightDataTestResultDto
            {
                Exitoso = false,
                Mensaje = $"Error: {ex.Message}"
            };
        }
    }

    public async Task<BrightDataAllowlistDto> ObtenerAllowlistAsync()
    {
        var config = await _context.ConfiguracionesGlobales
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Clave == KEY_ALLOWLIST);

        if (config == null || string.IsNullOrEmpty(config.Valor))
        {
            return new BrightDataAllowlistDto { Ips = new List<BrightDataIpDto>() };
        }

        try
        {
            var ips = JsonSerializer.Deserialize<List<BrightDataIpDto>>(config.Valor);
            return new BrightDataAllowlistDto { Ips = ips ?? new List<BrightDataIpDto>() };
        }
        catch
        {
            return new BrightDataAllowlistDto { Ips = new List<BrightDataIpDto>() };
        }
    }

    public async Task AgregarIpAllowlistAsync(string ip)
    {
        var allowlist = await ObtenerAllowlistAsync();

        // Verificar si ya existe
        if (allowlist.Ips.Any(i => i.Ip == ip))
        {
            throw new InvalidOperationException("La IP ya existe en la lista");
        }

        allowlist.Ips.Add(new BrightDataIpDto
        {
            Ip = ip,
            AgregadoEn = DateTime.UtcNow
        });

        var jsonValue = JsonSerializer.Serialize(allowlist.Ips);
        await UpsertConfigAsync(KEY_ALLOWLIST, jsonValue, false, "Lista de IPs permitidas para Bright Data");
        await _context.SaveChangesAsync();
    }

    public async Task EliminarIpAllowlistAsync(string ip)
    {
        var allowlist = await ObtenerAllowlistAsync();

        var ipToRemove = allowlist.Ips.FirstOrDefault(i => i.Ip == ip);
        if (ipToRemove == null)
        {
            throw new InvalidOperationException("La IP no existe en la lista");
        }

        allowlist.Ips.Remove(ipToRemove);

        var jsonValue = JsonSerializer.Serialize(allowlist.Ips);
        await UpsertConfigAsync(KEY_ALLOWLIST, jsonValue, false, "Lista de IPs permitidas para Bright Data");
        await _context.SaveChangesAsync();
    }

    private async Task UpsertConfigAsync(string clave, string? valor, bool esSecreto, string descripcion)
    {
        var config = await _context.ConfiguracionesGlobales
            .FirstOrDefaultAsync(c => c.Clave == clave);

        if (config == null)
        {
            config = new ConfiguracionGlobal
            {
                Clave = clave,
                Valor = valor,
                EsSecreto = esSecreto,
                Descripcion = descripcion,
                CreadoEn = DateTime.UtcNow
            };
            _context.ConfiguracionesGlobales.Add(config);
        }
        else
        {
            config.Valor = valor;
            config.ActualizadoEn = DateTime.UtcNow;
        }
    }

    // ==================== LLM Configuration ====================

    public async Task<LlmConfigDto> ObtenerLlmConfigAsync()
    {
        var configs = await _context.ConfiguracionesGlobales
            .AsNoTracking()
            .Where(c => c.Clave.StartsWith("IA:"))
            .ToListAsync();

        var groqApiKey = configs.FirstOrDefault(c => c.Clave == KEY_LLM_GROQ_API_KEY)?.Valor;
        var openAiApiKey = configs.FirstOrDefault(c => c.Clave == KEY_LLM_OPENAI_API_KEY)?.Valor;
        var defaultProvider = configs.FirstOrDefault(c => c.Clave == KEY_LLM_DEFAULT_PROVIDER)?.Valor ?? "groq";
        var defaultModel = configs.FirstOrDefault(c => c.Clave == KEY_LLM_DEFAULT_MODEL)?.Valor ?? "llama-3.1-70b-versatile";

        return new LlmConfigDto
        {
            // Para secretos, solo indicar si estan configurados (no devolver el valor real)
            GroqApiKey = !string.IsNullOrEmpty(groqApiKey) ? "***configured***" : null,
            OpenAiApiKey = !string.IsNullOrEmpty(openAiApiKey) ? "***configured***" : null,
            DefaultProvider = defaultProvider,
            DefaultModel = defaultModel,
            IsConfigured = !string.IsNullOrEmpty(groqApiKey) || !string.IsNullOrEmpty(openAiApiKey)
        };
    }

    public async Task<LlmConfigInternalDto> ObtenerLlmConfigInternaAsync()
    {
        var configs = await _context.ConfiguracionesGlobales
            .AsNoTracking()
            .Where(c => c.Clave.StartsWith("IA:"))
            .ToListAsync();

        return new LlmConfigInternalDto
        {
            GroqApiKey = configs.FirstOrDefault(c => c.Clave == KEY_LLM_GROQ_API_KEY)?.Valor,
            OpenAiApiKey = configs.FirstOrDefault(c => c.Clave == KEY_LLM_OPENAI_API_KEY)?.Valor,
            DefaultProvider = configs.FirstOrDefault(c => c.Clave == KEY_LLM_DEFAULT_PROVIDER)?.Valor ?? "groq",
            DefaultModel = configs.FirstOrDefault(c => c.Clave == KEY_LLM_DEFAULT_MODEL)?.Valor ?? "llama-3.1-70b-versatile"
        };
    }

    public async Task ActualizarLlmConfigAsync(LlmConfigUpdateDto dto)
    {
        // Solo actualizar secretos si se proporciona un valor real (no el placeholder)
        if (!string.IsNullOrEmpty(dto.GroqApiKey) && dto.GroqApiKey != "***configured***")
        {
            await UpsertConfigAsync(KEY_LLM_GROQ_API_KEY, dto.GroqApiKey, true, "API Key de GROQ para LLM");
        }

        if (!string.IsNullOrEmpty(dto.OpenAiApiKey) && dto.OpenAiApiKey != "***configured***")
        {
            await UpsertConfigAsync(KEY_LLM_OPENAI_API_KEY, dto.OpenAiApiKey, true, "API Key de OpenAI para LLM");
        }

        if (!string.IsNullOrEmpty(dto.DefaultProvider))
        {
            await UpsertConfigAsync(KEY_LLM_DEFAULT_PROVIDER, dto.DefaultProvider, false, "Proveedor LLM por defecto (groq/openai)");
        }

        if (!string.IsNullOrEmpty(dto.DefaultModel))
        {
            await UpsertConfigAsync(KEY_LLM_DEFAULT_MODEL, dto.DefaultModel, false, "Modelo LLM por defecto");
        }

        await _context.SaveChangesAsync();
    }
}
