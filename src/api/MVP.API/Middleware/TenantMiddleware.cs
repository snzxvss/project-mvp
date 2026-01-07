using Microsoft.Extensions.Logging;
using MVP.Data;
using MVP.Data.Services;

namespace MVP.API.Middleware;

/// <summary>
/// Middleware para configurar el tenant en el contexto de la base de datos.
/// Lee el tenant_id del JWT o del header X-Tenant-Id (desarrollo).
/// </summary>
public class TenantMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<TenantMiddleware> _logger;

    public TenantMiddleware(RequestDelegate next, ILogger<TenantMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context, MVPContext dbContext, ITenantService tenantService)
    {
        _logger.LogInformation("[TenantMiddleware] Procesando: {Method} {Path}",
            context.Request.Method, context.Request.Path);

        // Debug: Ver si el header Authorization llega
        var authHeader = context.Request.Headers["Authorization"].FirstOrDefault();
        _logger.LogInformation("[TenantMiddleware] Authorization header: {Auth}",
            string.IsNullOrEmpty(authHeader) ? "(NO ENVIADO)" : authHeader.Substring(0, Math.Min(50, authHeader.Length)) + "...");

        _logger.LogInformation("[TenantMiddleware] IsAuthenticated: {Auth}",
            context.User.Identity?.IsAuthenticated);

        // 1. Si el usuario esta autenticado, leer tenant_id del JWT
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var claims = context.User.Claims.Select(c => $"{c.Type}={c.Value}").ToList();
            _logger.LogInformation("[TenantMiddleware] Claims ({Count}): {Claims}",
                claims.Count, string.Join(", ", claims));

            var tenantClaim = context.User.FindFirst("tenant_id");
            if (tenantClaim != null && int.TryParse(tenantClaim.Value, out int tenantId))
            {
                _logger.LogInformation("[TenantMiddleware] Configurando tenant: {Tenant}", tenantId);
                // Establecer en el servicio y en el contexto
                tenantService.SetTenant(tenantId);
                dbContext.SetTenant(tenantId);
            }
            else
            {
                _logger.LogWarning("[TenantMiddleware] Claim 'tenant_id' NO encontrado en JWT autenticado!");
            }
        }
        // 2. Si no esta autenticado, permitir header X-Tenant-Id (solo desarrollo)
        else if (context.Request.Headers.TryGetValue("X-Tenant-Id", out var headerTenantId))
        {
            if (int.TryParse(headerTenantId, out int tenantId))
            {
                _logger.LogInformation("[TenantMiddleware] Tenant via header X-Tenant-Id: {Tenant}", tenantId);
                tenantService.SetTenant(tenantId);
                dbContext.SetTenant(tenantId);
            }
        }
        else
        {
            _logger.LogDebug("[TenantMiddleware] Request sin autenticacion ni header X-Tenant-Id");
        }

        await _next(context);
    }
}
