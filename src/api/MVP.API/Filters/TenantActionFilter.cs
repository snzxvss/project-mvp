using Microsoft.AspNetCore.Mvc.Filters;
using MVP.Data;
using MVP.Data.Services;

namespace MVP.API.Filters;

/// <summary>
/// Action Filter que configura el tenant ANTES de ejecutar la acción del controller.
/// Esto asegura que el tenant esté configurado antes de cualquier query a la BD.
/// </summary>
public class TenantActionFilter : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var httpContext = context.HttpContext;

        // Obtener servicios del DI
        var dbContext = httpContext.RequestServices.GetRequiredService<MVPContext>();
        var tenantService = httpContext.RequestServices.GetRequiredService<ITenantService>();

        // Si el usuario está autenticado, leer tenant_id del JWT
        if (httpContext.User.Identity?.IsAuthenticated == true)
        {
            var tenantClaim = httpContext.User.FindFirst("tenant_id");
            if (tenantClaim != null && int.TryParse(tenantClaim.Value, out int tenantId))
            {
                tenantService.SetTenant(tenantId);
                dbContext.SetTenant(tenantId);
            }
        }
        // Si no está autenticado, permitir header X-Tenant-Id (desarrollo)
        else if (httpContext.Request.Headers.TryGetValue("X-Tenant-Id", out var headerTenantId))
        {
            if (int.TryParse(headerTenantId, out int tenantId))
            {
                tenantService.SetTenant(tenantId);
                dbContext.SetTenant(tenantId);
            }
        }

        await next();
    }
}
