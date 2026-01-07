namespace MVP.Core.DTOs.SuperAdmin;

/// <summary>
/// Configuracion de LLM para el MCP Server
/// </summary>
public class LlmConfigDto
{
    public string? GroqApiKey { get; set; }
    public string? OpenAiApiKey { get; set; }
    public string DefaultProvider { get; set; } = "groq";
    public string DefaultModel { get; set; } = "llama-3.1-70b-versatile";
    public bool IsConfigured { get; set; }
}

/// <summary>
/// DTO para actualizar configuracion de LLM
/// </summary>
public class LlmConfigUpdateDto
{
    public string? GroqApiKey { get; set; }
    public string? OpenAiApiKey { get; set; }
    public string? DefaultProvider { get; set; }
    public string? DefaultModel { get; set; }
}

/// <summary>
/// DTO interno para el MCP (incluye keys reales)
/// </summary>
public class LlmConfigInternalDto
{
    public string? GroqApiKey { get; set; }
    public string? OpenAiApiKey { get; set; }
    public string DefaultProvider { get; set; } = "groq";
    public string DefaultModel { get; set; } = "llama-3.1-70b-versatile";
}
