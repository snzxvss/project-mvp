namespace MVP.Data.Services;

public interface ITenantService
{
    int? TenantId { get; }
    void SetTenant(int tenantId);
}
