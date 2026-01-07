using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace MVP.Data.Services;

public class TenantService : ITenantService
{
    private static int _instanceCounter = 0;
    private readonly int _instanceId;
    private readonly IHttpContextAccessor _httpContextAccessor;
    private readonly ILogger<TenantService> _logger;
    private int? _tenantId;

    public TenantService(IHttpContextAccessor httpContextAccessor, ILogger<TenantService> logger)
    {
        _httpContextAccessor = httpContextAccessor;
        _logger = logger;
        _instanceId = Interlocked.Increment(ref _instanceCounter);
        _logger.LogInformation("[TenantService #{Id}] Instancia creada", _instanceId);
    }

    public int? TenantId
    {
        get
        {
            // Si ya se establecio manualmente, usar ese valor
            if (_tenantId.HasValue)
            {
                _logger.LogDebug("[TenantService #{Id}] Retornando tenant cacheado: {Tenant}", _instanceId, _tenantId);
                return _tenantId;
            }

            var httpContext = _httpContextAccessor.HttpContext;
            if (httpContext == null)
            {
                _logger.LogWarning("[TenantService #{Id}] HttpContext es NULL", _instanceId);
                return null;
            }

            var user = httpContext.User;
            if (user?.Identity?.IsAuthenticated != true)
            {
                _logger.LogWarning("[TenantService #{Id}] User no autenticado. IsAuthenticated: {Auth}",
                    _instanceId, user?.Identity?.IsAuthenticated);
                return null;
            }

            _logger.LogInformation("[TenantService #{Id}] User autenticado. Claims count: {Count}",
                _instanceId, user.Claims.Count());

            // Loguear TODOS los claims para debug
            var claimsList = user.Claims.Select(c => $"{c.Type}={c.Value}").ToList();
            _logger.LogInformation("[TenantService #{Id}] Claims disponibles: {Claims}",
                _instanceId, string.Join(", ", claimsList));

            // Intentar obtener del JWT claim
            var claim = user.FindFirst("tenant_id");
            if (claim != null && int.TryParse(claim.Value, out int id))
            {
                _logger.LogInformation("[TenantService #{Id}] Tenant encontrado en JWT: {Tenant}", _instanceId, id);
                _tenantId = id;
                return id;
            }

            _logger.LogError("[TenantService #{Id}] Claim 'tenant_id' NO encontrado en el JWT!", _instanceId);
            return null;
        }
    }

    public void SetTenant(int tenantId)
    {
        _logger.LogInformation("[TenantService #{Id}] SetTenant({Tenant}) llamado", _instanceId, tenantId);
        _tenantId = tenantId;
    }
}
