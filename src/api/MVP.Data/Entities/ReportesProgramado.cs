using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class ReportesProgramado
{
    public int Id { get; set; }

    public int TenantId { get; set; }

    public string Nombre { get; set; } = null!;

    public string TipoReporte { get; set; } = null!;

    public string? Descripcion { get; set; }

    public string? Configuracion { get; set; }

    public string? Formato { get; set; }

    public string Frecuencia { get; set; } = null!;

    public int? DiaSemana { get; set; }

    public int? DiaMes { get; set; }

    public TimeOnly? Hora { get; set; }

    public string EmailsDestino { get; set; } = null!;

    public string? Estado { get; set; }

    public DateTime? UltimaEjecucion { get; set; }

    public DateTime? ProximaEjecucion { get; set; }

    public string? UltimoError { get; set; }

    public int? CreadoPor { get; set; }

    public DateTime? CreadoEn { get; set; }

    public DateTime? ActualizadoEn { get; set; }

    public virtual Usuario? CreadoPorNavigation { get; set; }

    public virtual ICollection<ReporteEnvio> ReporteEnvios { get; set; } = new List<ReporteEnvio>();

    public virtual Tenant Tenant { get; set; } = null!;
}
