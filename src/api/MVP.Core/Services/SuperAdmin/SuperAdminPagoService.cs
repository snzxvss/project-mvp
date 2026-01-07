using System.Text;
using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Common;
using MVP.Core.DTOs.SuperAdmin;
using MVP.Data;

namespace MVP.Core.Services.SuperAdmin;

public class SuperAdminPagoService : ISuperAdminPagoService
{
    private readonly MVPContext _context;

    public SuperAdminPagoService(MVPContext context)
    {
        _context = context;
    }

    public async Task<PaginacionResultado<PagoListDto>> ObtenerTodosAsync(PagoBusquedaDto filtros)
    {
        var query = _context.Pagos
            .AsNoTracking()
            .Include(p => p.Tenant)
            .Include(p => p.Suscripcion)
                .ThenInclude(s => s!.Plan)
            .AsQueryable();

        if (filtros.TenantId.HasValue)
            query = query.Where(p => p.TenantId == filtros.TenantId.Value);

        if (!string.IsNullOrEmpty(filtros.Estado))
            query = query.Where(p => p.Estado == filtros.Estado);

        if (filtros.FechaDesde.HasValue)
            query = query.Where(p => p.CreadoEn >= filtros.FechaDesde.Value);

        if (filtros.FechaHasta.HasValue)
            query = query.Where(p => p.CreadoEn <= filtros.FechaHasta.Value);

        var totalItems = await query.CountAsync();
        var totalPages = (int)Math.Ceiling(totalItems / (double)filtros.PageSize);

        var pagos = await query
            .OrderByDescending(p => p.CreadoEn)
            .Skip((filtros.PageNumber - 1) * filtros.PageSize)
            .Take(filtros.PageSize)
            .Select(p => new PagoListDto
            {
                Id = (int)p.Id,
                TenantId = p.TenantId,
                TenantNombre = p.Tenant.Nombre,
                SuscripcionId = p.SuscripcionId ?? 0,
                PlanNombre = p.Suscripcion != null ? p.Suscripcion.Plan.Nombre : "",
                Monto = p.Monto,
                Moneda = p.Moneda,
                MetodoPago = p.MetodoPago,
                ReferenciaExterna = p.WompiTransactionId,
                Estado = p.Estado ?? "pendiente",
                FechaPago = p.FechaPago,
                FechaCreacion = p.CreadoEn ?? DateTime.MinValue
            })
            .ToListAsync();

        return new PaginacionResultado<PagoListDto>
        {
            Items = pagos,
            PageNumber = filtros.PageNumber,
            PageSize = filtros.PageSize,
            TotalCount = totalItems
        };
    }

    public async Task<PagoListDto?> ObtenerPorIdAsync(int id)
    {
        return await _context.Pagos
            .AsNoTracking()
            .Include(p => p.Tenant)
            .Include(p => p.Suscripcion)
                .ThenInclude(s => s!.Plan)
            .Where(p => p.Id == id)
            .Select(p => new PagoListDto
            {
                Id = (int)p.Id,
                TenantId = p.TenantId,
                TenantNombre = p.Tenant.Nombre,
                SuscripcionId = p.SuscripcionId ?? 0,
                PlanNombre = p.Suscripcion != null ? p.Suscripcion.Plan.Nombre : "",
                Monto = p.Monto,
                Moneda = p.Moneda,
                MetodoPago = p.MetodoPago,
                ReferenciaExterna = p.WompiTransactionId,
                Estado = p.Estado ?? "pendiente",
                FechaPago = p.FechaPago,
                FechaCreacion = p.CreadoEn ?? DateTime.MinValue
            })
            .FirstOrDefaultAsync();
    }

    public async Task<PagoResumenDto> ObtenerResumenAsync(DateTime? fechaDesde = null, DateTime? fechaHasta = null)
    {
        var desde = fechaDesde ?? DateTime.UtcNow.AddMonths(-12);
        var hasta = fechaHasta ?? DateTime.UtcNow;
        var inicioMes = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);

        var pagos = await _context.Pagos
            .AsNoTracking()
            .Include(p => p.Suscripcion)
                .ThenInclude(s => s!.Plan)
            .Where(p => p.CreadoEn >= desde && p.CreadoEn <= hasta)
            .ToListAsync();

        var pagosExitosos = pagos.Where(p => p.Estado == "exitoso").ToList();
        var pagosPendientes = pagos.Where(p => p.Estado == "pendiente").ToList();
        var pagosFallidos = pagos.Where(p => p.Estado == "fallido").ToList();

        // MRR - Ingresos del mes actual
        var mrr = pagosExitosos
            .Where(p => p.FechaPago >= inicioMes)
            .Sum(p => p.Monto);

        // Calcular por plan
        var porPlan = await _context.Suscripciones
            .AsNoTracking()
            .Include(s => s.Plan)
            .Where(s => s.Estado == "activa")
            .GroupBy(s => s.Plan.Nombre)
            .Select(g => new PagosPorPlanDto
            {
                PlanNombre = g.Key,
                CantidadSuscriptores = g.Count(),
                IngresoMensual = g.Sum(s => s.Plan.Precio)
            })
            .ToListAsync();

        // Tendencia mensual
        var tendencia = pagosExitosos
            .GroupBy(p => new { Anio = p.FechaPago!.Value.Year, Mes = p.FechaPago.Value.Month })
            .Select(g => new PagoMensualDto
            {
                Anio = g.Key.Anio,
                Mes = g.Key.Mes,
                Total = g.Sum(p => p.Monto),
                CantidadPagos = g.Count()
            })
            .OrderBy(t => t.Anio)
            .ThenBy(t => t.Mes)
            .ToList();

        return new PagoResumenDto
        {
            TotalRecaudado = pagosExitosos.Sum(p => p.Monto),
            TotalPendiente = pagosPendientes.Sum(p => p.Monto),
            CantidadPagosExitosos = pagosExitosos.Count,
            CantidadPagosPendientes = pagosPendientes.Count,
            CantidadPagosFallidos = pagosFallidos.Count,
            MRR = mrr,
            ARR = mrr * 12,
            PorPlan = porPlan,
            TendenciaMensual = tendencia
        };
    }

    public async Task<byte[]> ExportarAsync(PagoBusquedaDto filtros)
    {
        var exportFiltros = new PagoBusquedaDto
        {
            TenantId = filtros.TenantId,
            Estado = filtros.Estado,
            FechaDesde = filtros.FechaDesde,
            FechaHasta = filtros.FechaHasta,
            PageNumber = 1,
            PageSize = 10000
        };
        var resultado = await ObtenerTodosAsync(exportFiltros);

        var sb = new StringBuilder();
        sb.AppendLine("ID,Tenant,Plan,Monto,Moneda,MetodoPago,Estado,FechaPago,FechaCreacion");

        foreach (var pago in resultado.Items)
        {
            sb.AppendLine($"{pago.Id},{EscapeCsv(pago.TenantNombre)},{EscapeCsv(pago.PlanNombre)},{pago.Monto},{pago.Moneda},{pago.MetodoPago},{pago.Estado},{pago.FechaPago:yyyy-MM-dd},{pago.FechaCreacion:yyyy-MM-dd}");
        }

        return Encoding.UTF8.GetBytes(sb.ToString());
    }

    private static string EscapeCsv(string? value)
    {
        if (string.IsNullOrEmpty(value)) return "";
        if (value.Contains(',') || value.Contains('"') || value.Contains('\n'))
        {
            return $"\"{value.Replace("\"", "\"\"")}\"";
        }
        return value;
    }
}
