using System;
using System.Collections.Generic;

namespace MVP.Data.Entities;

public partial class ReporteEnvio
{
    public long Id { get; set; }

    public int ReporteProgramadoId { get; set; }

    public string? Estado { get; set; }

    public string? EmailsEnviados { get; set; }

    public string? ArchivoUrl { get; set; }

    public int? TamanoBytes { get; set; }

    public string? ErrorMensaje { get; set; }

    public DateTime? EnviadoEn { get; set; }

    public virtual ReportesProgramado ReporteProgramado { get; set; } = null!;
}
