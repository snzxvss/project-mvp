using System;

namespace MVP.Data.Entities;

/// <summary>
/// Configuraciones globales del sistema (no por tenant).
/// Usado para almacenar credenciales de servicios externos como Bright Data.
/// </summary>
public partial class ConfiguracionGlobal
{
    public int Id { get; set; }

    public string Clave { get; set; } = null!;

    public string? Valor { get; set; }

    public bool EsSecreto { get; set; }

    public string? Descripcion { get; set; }

    public DateTime CreadoEn { get; set; }

    public DateTime? ActualizadoEn { get; set; }
}
