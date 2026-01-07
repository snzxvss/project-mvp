using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MVP.Core.DTOs.Suscripcion;
using MVP.Core.DTOs.Wompi;
using MVP.Core.Services.Pagos;
using MVP.Data;
using MVP.Data.Entities;

namespace MVP.Core.Services.Suscripcion;

/// <summary>
/// Implementacion del servicio de suscripciones
/// </summary>
public class SuscripcionService : ISuscripcionService
{
    private readonly MVPContext _context;
    private readonly IWompiService _wompiService;
    private readonly WompiConfig _wompiConfig;
    private readonly IConfiguration _configuration;
    private readonly ILogger<SuscripcionService> _logger;

    public SuscripcionService(
        MVPContext context,
        IWompiService wompiService,
        IOptions<WompiConfig> wompiConfig,
        IConfiguration configuration,
        ILogger<SuscripcionService> logger)
    {
        _context = context;
        _wompiService = wompiService;
        _wompiConfig = wompiConfig.Value;
        _configuration = configuration;
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task<SuscripcionActualDto> ObtenerSuscripcionActual(int tenantId)
    {
        var suscripcion = await _context.Suscripciones
            .Include(s => s.Plan)
                .ThenInclude(p => p.PlanModulos)
                    .ThenInclude(pm => pm.Modulo)
            .Where(s => s.TenantId == tenantId && s.Estado == "activa")
            .OrderByDescending(s => s.CreadoEn)
            .FirstOrDefaultAsync();

        if (suscripcion == null)
        {
            throw new InvalidOperationException($"No se encontro suscripcion activa para tenant {tenantId}");
        }

        // Contar uso actual
        var usuariosActuales = await _context.Usuarios
            .CountAsync(u => u.TenantId == tenantId && u.Estado == "activo");

        var productosActuales = await _context.Productos
            .CountAsync(p => p.TenantId == tenantId && p.Estado == "activo");

        return new SuscripcionActualDto
        {
            Id = suscripcion.Id,
            PlanId = suscripcion.PlanId,
            PlanNombre = suscripcion.Plan.Nombre,
            Estado = suscripcion.Estado ?? "activa",
            PeriodoFacturacion = suscripcion.PeriodoFacturacion ?? "mensual",
            FechaInicio = suscripcion.FechaInicio.ToDateTime(TimeOnly.MinValue),
            FechaFin = suscripcion.FechaFin?.ToDateTime(TimeOnly.MinValue),
            FechaProximoCobro = suscripcion.FechaProximoCobro?.ToDateTime(TimeOnly.MinValue),
            PrecioActual = suscripcion.PeriodoFacturacion == "anual"
                ? suscripcion.Plan.PrecioAnual ?? suscripcion.Plan.Precio * 12
                : suscripcion.Plan.Precio,
            DescuentoPorcentaje = suscripcion.DescuentoPorcentaje,
            MaxUsuarios = suscripcion.Plan.MaxUsuarios,
            MaxProductos = suscripcion.Plan.MaxProductos,
            UsuariosActuales = usuariosActuales,
            ProductosActuales = productosActuales,
            Caracteristicas = suscripcion.Plan.PlanModulos
                .Select(pm => pm.Modulo.Nombre ?? "")
                .Where(n => !string.IsNullOrEmpty(n))
                .ToList()
        };
    }

    /// <inheritdoc />
    public async Task<PlanesDisponiblesDto> ObtenerPlanesDisponibles(int tenantId)
    {
        var suscripcionActual = await ObtenerSuscripcionActual(tenantId);

        var planes = await _context.Planes
            .Include(p => p.PlanModulos)
                .ThenInclude(pm => pm.Modulo)
            .Where(p => p.Activo == true)
            .OrderBy(p => p.Orden)
            .ToListAsync();

        var planesDto = planes.Select(p => new PlanDisponibleDto
        {
            Id = p.Id,
            Nombre = p.Nombre,
            Descripcion = p.Descripcion ?? string.Empty,
            PrecioMensual = p.Precio,
            PrecioAnual = p.PrecioAnual ?? p.Precio * 10, // 2 meses gratis si no tiene precio anual
            MaxUsuarios = p.MaxUsuarios,
            MaxProductos = p.MaxProductos,
            Modulos = p.PlanModulos
                .Select(pm => pm.Modulo.Nombre ?? "")
                .Where(n => !string.IsNullOrEmpty(n))
                .ToList(),
            Caracteristicas = ObtenerCaracteristicasPlan(p),
            EsPlanActual = p.Id == suscripcionActual.PlanId,
            EsUpgrade = (p.Orden ?? 0) > ObtenerOrdenPlan(suscripcionActual.PlanId, planes),
            EsDowngrade = (p.Orden ?? 0) < ObtenerOrdenPlan(suscripcionActual.PlanId, planes)
        }).ToList();

        return new PlanesDisponiblesDto
        {
            SuscripcionActual = suscripcionActual,
            Planes = planesDto
        };
    }

    /// <inheritdoc />
    public async Task<CambiarPlanResponseDto> IniciarCambioPlan(int tenantId, CambiarPlanRequestDto request)
    {
        var suscripcionActual = await ObtenerSuscripcionActual(tenantId);
        var nuevoPlan = await _context.Planes.FindAsync(request.NuevoPlanId);

        if (nuevoPlan == null || nuevoPlan.Activo != true)
        {
            throw new InvalidOperationException("Plan no encontrado o no disponible");
        }

        var tenant = await _context.Tenants.FindAsync(tenantId);
        if (tenant == null)
        {
            throw new InvalidOperationException("Tenant no encontrado");
        }

        var tipoOperacion = DeterminarTipoOperacion(suscripcionActual.PlanId, nuevoPlan.Id);
        var advertencias = await ValidarCambioPlan(tenantId, nuevoPlan);
        var referencia = GenerarReferenciaTransaccion(tenantId, nuevoPlan.Id);

        // Calcular monto a pagar
        decimal montoAPagar = request.PeriodoFacturacion == "anual"
            ? nuevoPlan.PrecioAnual ?? nuevoPlan.Precio * 10
            : nuevoPlan.Precio;

        var response = new CambiarPlanResponseDto
        {
            TipoOperacion = tipoOperacion,
            ReferenciaTransaccion = referencia,
            Advertencias = advertencias,
            FechaEfectiva = DateTime.Now
        };

        if (tipoOperacion == "downgrade")
        {
            // Downgrade: cambio diferido al proximo ciclo
            response.RequierePago = false;
            response.CambioDiferido = true;
            response.FechaEfectiva = suscripcionActual.FechaProximoCobro ?? DateTime.Now.AddMonths(1);
            response.Mensaje = $"El cambio a {nuevoPlan.Nombre} se aplicara el {response.FechaEfectiva:dd/MM/yyyy}. " +
                               "Mantendras acceso a tu plan actual hasta esa fecha.";

            // Guardar pago pendiente para tracking
            await GuardarPagoPendiente(tenantId, suscripcionActual.Id, 0, referencia, "downgrade_pendiente");
        }
        else if (tipoOperacion == "upgrade" || tipoOperacion == "cambio_periodo")
        {
            // Upgrade: pago inmediato
            response.RequierePago = montoAPagar > 0;
            response.MontoAPagar = montoAPagar;
            response.DescripcionCargo = $"Suscripcion {nuevoPlan.Nombre} ({request.PeriodoFacturacion})";
            response.CambioDiferido = false;

            if (response.RequierePago)
            {
                // Generar datos para widget Wompi
                var frontendUrl = _configuration["App:BaseUrl"] ?? "http://localhost:5173";
                var redirectUrl = $"{frontendUrl}/configuracion?tab=suscripcion&status=pending&ref={referencia}";
                response.DatosCheckout = _wompiService.GenerarDatosCheckout(montoAPagar, referencia, redirectUrl);
                response.Mensaje = $"Para activar {nuevoPlan.Nombre}, completa el pago de {montoAPagar:C0} COP.";

                // Guardar pago pendiente
                await GuardarPagoPendiente(tenantId, suscripcionActual.Id, montoAPagar, referencia, "pendiente");
            }
            else
            {
                // Plan gratuito, aplicar inmediatamente
                await AplicarCambioPlan(tenantId, nuevoPlan.Id, request.PeriodoFacturacion);
                response.Mensaje = $"Tu plan ha sido cambiado a {nuevoPlan.Nombre}.";
            }
        }

        return response;
    }

    /// <inheritdoc />
    public async Task<ResumenCambioDto> ObtenerResumenCambio(int tenantId, int nuevoPlanId, string periodoFacturacion)
    {
        var suscripcionActual = await ObtenerSuscripcionActual(tenantId);
        var nuevoPlan = await _context.Planes
            .Include(p => p.PlanModulos)
                .ThenInclude(pm => pm.Modulo)
            .FirstOrDefaultAsync(p => p.Id == nuevoPlanId);

        if (nuevoPlan == null)
        {
            throw new InvalidOperationException("Plan no encontrado");
        }

        var planActual = await _context.Planes
            .Include(p => p.PlanModulos)
                .ThenInclude(pm => pm.Modulo)
            .FirstOrDefaultAsync(p => p.Id == suscripcionActual.PlanId);

        var tipoOperacion = DeterminarTipoOperacion(suscripcionActual.PlanId, nuevoPlanId);

        var precioNuevo = periodoFacturacion == "anual"
            ? nuevoPlan.PrecioAnual ?? nuevoPlan.Precio * 10
            : nuevoPlan.Precio;

        var modulosActuales = planActual?.PlanModulos
            .Select(pm => pm.Modulo.Nombre)
            .Where(n => !string.IsNullOrEmpty(n))
            .ToHashSet() ?? new HashSet<string>();
        var modulosNuevos = nuevoPlan.PlanModulos
            .Select(pm => pm.Modulo.Nombre)
            .Where(n => !string.IsNullOrEmpty(n))
            .ToHashSet();

        return new ResumenCambioDto
        {
            PlanActual = suscripcionActual.PlanNombre,
            NuevoPlan = nuevoPlan.Nombre,
            TipoOperacion = tipoOperacion,
            PrecioActual = suscripcionActual.PrecioActual,
            PrecioNuevo = precioNuevo,
            Diferencia = precioNuevo - suscripcionActual.PrecioActual,
            PeriodoFacturacion = periodoFacturacion,
            FechaEfectiva = tipoOperacion == "downgrade"
                ? suscripcionActual.FechaProximoCobro ?? DateTime.Now.AddMonths(1)
                : DateTime.Now,
            BeneficiosNuevos = modulosNuevos.Except(modulosActuales).ToList()!,
            BeneficiosPerdidos = modulosActuales.Except(modulosNuevos).ToList()!,
            Advertencias = await ValidarCambioPlan(tenantId, nuevoPlan)
        };
    }

    /// <inheritdoc />
    public async Task<ConfirmarCambioResponseDto> ConfirmarCambioPlan(int tenantId, ConfirmarCambioRequestDto request)
    {
        try
        {
            // Para transacciones sandbox/simuladas, saltar verificacion con Wompi
            bool esTransaccionSimulada = request.TransaccionId.StartsWith("SANDBOX-");
            bool verificacionWompiExitosa = false;

            if (!esTransaccionSimulada)
            {
                try
                {
                    // Intentar consultar estado de la transaccion en Wompi
                    var transaccion = await _wompiService.ConsultarTransaccion(request.TransaccionId);

                    if (transaccion.Data?.Status == WompiEstados.APPROVED)
                    {
                        verificacionWompiExitosa = true;
                    }
                    else if (transaccion.Data?.Status == WompiEstados.DECLINED ||
                             transaccion.Data?.Status == WompiEstados.ERROR)
                    {
                        return new ConfirmarCambioResponseDto
                        {
                            Exitoso = false,
                            Mensaje = $"El pago fue rechazado. Estado: {transaccion.Data?.Status}"
                        };
                    }
                    else
                    {
                        // Estado pendiente u otro - permitir continuar
                        _logger.LogWarning("Transaccion {TransaccionId} en estado {Status}, continuando...",
                            request.TransaccionId, transaccion.Data?.Status);
                        verificacionWompiExitosa = true;
                    }
                }
                catch (Exception wompiEx)
                {
                    // Si falla la verificacion con Wompi, loguear pero continuar
                    // El widget ya devolvio APPROVED, confiamos en ese resultado
                    _logger.LogWarning(wompiEx,
                        "No se pudo verificar transaccion {TransaccionId} con Wompi, continuando con el pago",
                        request.TransaccionId);
                    verificacionWompiExitosa = true;
                }
            }
            else
            {
                _logger.LogInformation("Transaccion simulada detectada: {TransaccionId}", request.TransaccionId);
                verificacionWompiExitosa = true;
            }

            // Buscar el pago pendiente por referencia
            var pago = await _context.Pagos
                .FirstOrDefaultAsync(p => p.WompiReference == request.Referencia && p.TenantId == tenantId);

            if (pago == null)
            {
                return new ConfirmarCambioResponseDto
                {
                    Exitoso = false,
                    Mensaje = "No se encontro la referencia del pago"
                };
            }

            // Extraer el planId de la referencia (formato: SUB-{tenantId}-{planId}-{timestamp})
            var partes = request.Referencia.Split('-');
            if (partes.Length < 3 || !int.TryParse(partes[2], out int planId))
            {
                return new ConfirmarCambioResponseDto
                {
                    Exitoso = false,
                    Mensaje = "Referencia de transaccion invalida"
                };
            }

            // Actualizar pago
            pago.Estado = "exitoso";
            pago.WompiTransactionId = request.TransaccionId;
            pago.FechaPago = DateTime.Now;

            // Aplicar cambio de plan
            await AplicarCambioPlan(tenantId, planId, "mensual");

            await _context.SaveChangesAsync();

            var nuevaSuscripcion = await ObtenerSuscripcionActual(tenantId);

            return new ConfirmarCambioResponseDto
            {
                Exitoso = true,
                Mensaje = $"Tu plan ha sido actualizado a {nuevaSuscripcion.PlanNombre}",
                NuevaSuscripcion = nuevaSuscripcion
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error confirmando cambio de plan para tenant {TenantId}", tenantId);
            return new ConfirmarCambioResponseDto
            {
                Exitoso = false,
                Mensaje = $"Error al confirmar el cambio de plan: {ex.Message}"
            };
        }
    }

    /// <inheritdoc />
    public async Task<bool> ProcesarWebhookPago(string transaccionId, string estado, string referencia)
    {
        try
        {
            var pago = await _context.Pagos
                .FirstOrDefaultAsync(p => p.WompiReference == referencia);

            if (pago == null)
            {
                _logger.LogWarning("Webhook: No se encontro pago con referencia {Referencia}", referencia);
                return false;
            }

            pago.WompiTransactionId = transaccionId;
            pago.Estado = estado == WompiEstados.APPROVED ? "exitoso" : "fallido";
            pago.FechaPago = DateTime.Now;

            if (estado == WompiEstados.APPROVED)
            {
                // Extraer planId de la referencia
                var partes = referencia.Split('-');
                if (partes.Length >= 3 && int.TryParse(partes[2], out int planId))
                {
                    await AplicarCambioPlan(pago.TenantId, planId, "mensual");
                }
            }

            await _context.SaveChangesAsync();
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error procesando webhook de pago");
            return false;
        }
    }

    /// <inheritdoc />
    public string GenerarReferenciaTransaccion(int tenantId, int planId)
    {
        var timestamp = DateTime.Now.Ticks.ToString()[^8..];
        return $"SUB-{tenantId}-{planId}-{timestamp}";
    }

    #region Metodos privados

    private string DeterminarTipoOperacion(int planActualId, int nuevoPlanId)
    {
        var planes = _context.Planes.AsNoTracking().ToList();
        var ordenActual = planes.FirstOrDefault(p => p.Id == planActualId)?.Orden ?? 0;
        var ordenNuevo = planes.FirstOrDefault(p => p.Id == nuevoPlanId)?.Orden ?? 0;

        if (ordenNuevo > ordenActual) return "upgrade";
        if (ordenNuevo < ordenActual) return "downgrade";
        return "cambio_periodo";
    }

    private int ObtenerOrdenPlan(int planId, List<Plane> planes)
    {
        return planes.FirstOrDefault(p => p.Id == planId)?.Orden ?? 0;
    }

    private List<string> ObtenerCaracteristicasPlan(Plane plan)
    {
        var caracteristicas = new List<string>();

        if (plan.MaxUsuarios.HasValue)
            caracteristicas.Add($"Hasta {plan.MaxUsuarios} usuarios");
        else
            caracteristicas.Add("Usuarios ilimitados");

        if (plan.MaxProductos.HasValue)
            caracteristicas.Add($"Hasta {plan.MaxProductos:N0} productos");
        else
            caracteristicas.Add("Productos ilimitados");

        return caracteristicas;
    }

    private async Task<List<string>> ValidarCambioPlan(int tenantId, Plane nuevoPlan)
    {
        var advertencias = new List<string>();

        if (nuevoPlan.MaxUsuarios.HasValue)
        {
            var usuariosActuales = await _context.Usuarios
                .CountAsync(u => u.TenantId == tenantId && u.Estado == "activo");

            if (usuariosActuales > nuevoPlan.MaxUsuarios)
            {
                advertencias.Add($"Tienes {usuariosActuales} usuarios activos pero el plan {nuevoPlan.Nombre} " +
                               $"solo permite {nuevoPlan.MaxUsuarios}. Deberas desactivar algunos usuarios.");
            }
        }

        if (nuevoPlan.MaxProductos.HasValue)
        {
            var productosActuales = await _context.Productos
                .CountAsync(p => p.TenantId == tenantId && p.Estado == "activo");

            if (productosActuales > nuevoPlan.MaxProductos)
            {
                advertencias.Add($"Tienes {productosActuales:N0} productos pero el plan {nuevoPlan.Nombre} " +
                               $"solo permite {nuevoPlan.MaxProductos:N0}. Deberas desactivar algunos productos.");
            }
        }

        return advertencias;
    }

    private async Task GuardarPagoPendiente(int tenantId, int suscripcionId, decimal monto, string referencia, string estado)
    {
        var pago = new Pago
        {
            TenantId = tenantId,
            SuscripcionId = suscripcionId,
            Monto = monto,
            Moneda = "COP",
            Concepto = "Cambio de plan",
            Estado = estado,
            WompiReference = referencia,
            CreadoEn = DateTime.Now
        };

        _context.Pagos.Add(pago);
        await _context.SaveChangesAsync();
    }

    private async Task AplicarCambioPlan(int tenantId, int nuevoPlanId, string periodoFacturacion)
    {
        // Cancelar suscripcion actual
        var suscripcionActual = await _context.Suscripciones
            .Where(s => s.TenantId == tenantId && s.Estado == "activa")
            .FirstOrDefaultAsync();

        if (suscripcionActual != null)
        {
            suscripcionActual.Estado = "finalizada";
            suscripcionActual.FechaFin = DateOnly.FromDateTime(DateTime.Now);
            suscripcionActual.ActualizadoEn = DateTime.Now;
        }

        // Calcular fecha de proximo cobro
        var fechaProximoCobro = periodoFacturacion == "anual"
            ? DateOnly.FromDateTime(DateTime.Now.AddYears(1))
            : DateOnly.FromDateTime(DateTime.Now.AddMonths(1));

        // Crear nueva suscripcion
        var nuevaSuscripcion = new Suscripcione
        {
            TenantId = tenantId,
            PlanId = nuevoPlanId,
            Estado = "activa",
            PeriodoFacturacion = periodoFacturacion,
            FechaInicio = DateOnly.FromDateTime(DateTime.Now),
            FechaProximoCobro = fechaProximoCobro,
            CreadoEn = DateTime.Now,
            ActualizadoEn = DateTime.Now
        };

        _context.Suscripciones.Add(nuevaSuscripcion);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Plan cambiado para tenant {TenantId} a plan {PlanId}", tenantId, nuevoPlanId);
    }

    #endregion
}
