using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Data;

namespace MVP.Core.Services.SuperAdmin;

public class SuperAdminDashboardService : ISuperAdminDashboardService
{
    private readonly MVPContext _context;

    public SuperAdminDashboardService(MVPContext context)
    {
        _context = context;
    }

    public async Task<DashboardDto> ObtenerDashboardAsync()
    {
        var inicioMes = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);
        var hace30Dias = DateTime.UtcNow.AddDays(-30);

        // Tenants
        var tenants = await _context.Tenants.AsNoTracking().ToListAsync();
        var tenantsActivos = tenants.Count(t => t.Estado == "activo");

        // Usuarios
        var totalUsuarios = await _context.Usuarios.IgnoreQueryFilters().CountAsync();

        // Pagos
        var pagos = await _context.Pagos
            .AsNoTracking()
            .Where(p => p.FechaPago >= inicioMes && p.Estado == "exitoso")
            .ToListAsync();
        var mrr = pagos.Sum(p => p.Monto);

        var pagosPendientes = await _context.Pagos
            .AsNoTracking()
            .Where(p => p.Estado == "pendiente")
            .ToListAsync();

        // WhatsApp
        var sesionesWA = await _context.WhatsAppSesiones.AsNoTracking().ToListAsync();
        var proxies = await _context.ProxyPools.AsNoTracking().ToListAsync();

        // Nuevos tenants este mes
        var nuevosTenantsMes = tenants.Count(t => t.CreadoEn >= inicioMes);
        var tenantsCanceladosMes = await _context.Suscripciones
            .AsNoTracking()
            .Where(s => s.CanceladoEn >= inicioMes)
            .Select(s => s.TenantId)
            .Distinct()
            .CountAsync();

        // MRR mes anterior para calcular crecimiento
        var inicioMesAnterior = inicioMes.AddMonths(-1);
        var finMesAnterior = inicioMes.AddDays(-1);
        var mrrAnterior = await _context.Pagos
            .AsNoTracking()
            .Where(p => p.FechaPago >= inicioMesAnterior && p.FechaPago <= finMesAnterior && p.Estado == "exitoso")
            .SumAsync(p => p.Monto);

        var crecimientoMRR = mrrAnterior > 0 ? ((mrr - mrrAnterior) / mrrAnterior) * 100 : 0;

        // Actividad reciente
        var actividadReciente = await ObtenerActividadRecienteAsync(10);

        return new DashboardDto
        {
            MRR = mrr,
            ARR = mrr * 12,
            TenantsActivos = tenantsActivos,
            TenantsTotales = tenants.Count,
            UsuariosTotales = totalUsuarios,
            PagosPendientes = pagosPendientes.Count,
            MontoPendiente = pagosPendientes.Sum(p => p.Monto),
            SesionesWAActivas = sesionesWA.Count(s => s.Estado == "conectado"),
            SesionesWATotales = sesionesWA.Count,
            ProxiesDisponibles = proxies.Count(p => p.Estado == "disponible"),
            ProxiesTotales = proxies.Count,
            NuevosTenantsMes = nuevosTenantsMes,
            TenantsCanceladosMes = tenantsCanceladosMes,
            CrecimientoMRR = crecimientoMRR,
            ActividadReciente = actividadReciente
        };
    }

    public async Task<TendenciasDto> ObtenerTendenciasAsync(int dias = 30)
    {
        var fechaInicio = DateTime.UtcNow.AddDays(-dias);

        // Tenants nuevos por dia
        var tenantsNuevos = await _context.Tenants
            .AsNoTracking()
            .Where(t => t.CreadoEn >= fechaInicio)
            .GroupBy(t => t.CreadoEn!.Value.Date)
            .Select(g => new MetricaDiariaDto
            {
                Fecha = DateOnly.FromDateTime(g.Key),
                Valor = g.Count()
            })
            .OrderBy(m => m.Fecha)
            .ToListAsync();

        // Ingresos por dia
        var ingresosPorDia = await _context.Pagos
            .AsNoTracking()
            .Where(p => p.FechaPago >= fechaInicio && p.Estado == "exitoso")
            .GroupBy(p => p.FechaPago!.Value.Date)
            .Select(g => new MetricaDiariaDto
            {
                Fecha = DateOnly.FromDateTime(g.Key),
                Valor = g.Sum(p => p.Monto)
            })
            .OrderBy(m => m.Fecha)
            .ToListAsync();

        // Mensajes WA por dia (simulado por ahora)
        var mensajesWA = new List<MetricaDiariaDto>();

        return new TendenciasDto
        {
            TenantsNuevosPorDia = tenantsNuevos,
            IngresosPorDia = ingresosPorDia,
            MensajesWAPorDia = mensajesWA
        };
    }

    public async Task<List<ActividadRecienteDto>> ObtenerActividadRecienteAsync(int limite = 20)
    {
        var actividad = new List<ActividadRecienteDto>();

        // Nuevos tenants
        var nuevosTenants = await _context.Tenants
            .AsNoTracking()
            .OrderByDescending(t => t.CreadoEn)
            .Take(5)
            .Select(t => new ActividadRecienteDto
            {
                Tipo = "nuevo_tenant",
                Descripcion = $"Nuevo tenant registrado: {t.Nombre}",
                TenantId = t.Id,
                TenantNombre = t.Nombre,
                Fecha = t.CreadoEn ?? DateTime.MinValue
            })
            .ToListAsync();

        // Pagos recientes
        var pagosRecientes = await _context.Pagos
            .AsNoTracking()
            .Include(p => p.Tenant)
            .Where(p => p.Estado == "exitoso")
            .OrderByDescending(p => p.FechaPago)
            .Take(5)
            .Select(p => new ActividadRecienteDto
            {
                Tipo = "pago",
                Descripcion = $"Pago recibido de {p.Tenant.Nombre}",
                TenantId = p.TenantId,
                TenantNombre = p.Tenant.Nombre,
                Monto = p.Monto,
                Fecha = p.FechaPago ?? DateTime.MinValue
            })
            .ToListAsync();

        // Cancelaciones
        var cancelaciones = await _context.Suscripciones
            .AsNoTracking()
            .Include(s => s.Tenant)
            .Where(s => s.CanceladoEn != null)
            .OrderByDescending(s => s.CanceladoEn)
            .Take(5)
            .Select(s => new ActividadRecienteDto
            {
                Tipo = "cancelacion",
                Descripcion = $"Suscripcion cancelada: {s.Tenant.Nombre}",
                TenantId = s.TenantId,
                TenantNombre = s.Tenant.Nombre,
                Fecha = s.CanceladoEn ?? DateTime.MinValue
            })
            .ToListAsync();

        actividad.AddRange(nuevosTenants);
        actividad.AddRange(pagosRecientes);
        actividad.AddRange(cancelaciones);

        return actividad
            .OrderByDescending(a => a.Fecha)
            .Take(limite)
            .ToList();
    }
}
