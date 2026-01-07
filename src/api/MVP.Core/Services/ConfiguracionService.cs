using Microsoft.EntityFrameworkCore;
using MVP.Core.DTOs.Configuracion;
using MVP.Core.Services.Interfaces;
using MVP.Data;
using MVP.Data.Entities;
using MVP.Data.Services;

namespace MVP.Core.Services;

public class ConfiguracionService : IConfiguracionService
{
    private readonly MVPContext _context;
    private readonly ITenantService _tenantService;
    private readonly string _uploadsPath;

    // Claves de configuracion
    private const string KEY_MONEDA = "moneda";
    private const string KEY_FORMATO_FECHA = "formato_fecha";
    private const string KEY_ZONA_HORARIA = "zona_horaria";
    private const string KEY_DIAS_VENCIMIENTO = "dias_vencimiento_pedido";
    private const string KEY_NOTIF_EMAIL = "notificaciones_email";
    private const string KEY_ALERTAS_STOCK = "alertas_stock_bajo";

    public ConfiguracionService(MVPContext context, ITenantService tenantService)
    {
        _context = context;
        _tenantService = tenantService;
        _uploadsPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "logos");
    }

    private int GetTenantId()
    {
        var tenantId = _tenantService.TenantId;
        if (tenantId == null)
            throw new InvalidOperationException("Tenant no configurado");
        return tenantId.Value;
    }

    public async Task<EmpresaDto> ObtenerEmpresaAsync()
    {
        var tenantId = GetTenantId();

        // Buscar sin filtro multi-tenant porque Tenants no tiene tenant_id
        var tenant = await _context.Tenants
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == tenantId);

        if (tenant == null)
            throw new KeyNotFoundException($"Tenant {tenantId} no encontrado");

        return MapToEmpresaDto(tenant);
    }

    public async Task<EmpresaDto> ActualizarEmpresaAsync(EmpresaActualizarDto dto)
    {
        var tenantId = GetTenantId();

        var tenant = await _context.Tenants
            .FirstOrDefaultAsync(t => t.Id == tenantId);

        if (tenant == null)
            throw new KeyNotFoundException($"Tenant {tenantId} no encontrado");

        tenant.Nombre = dto.Nombre;
        tenant.Nit = dto.Nit;
        tenant.Telefono = dto.Telefono;
        tenant.Email = dto.Email;
        tenant.Direccion = dto.Direccion;
        tenant.ActualizadoEn = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return MapToEmpresaDto(tenant);
    }

    public async Task<string> ActualizarLogoAsync(Stream archivo, string nombreArchivo)
    {
        var tenantId = GetTenantId();

        // Crear directorio si no existe
        if (!Directory.Exists(_uploadsPath))
            Directory.CreateDirectory(_uploadsPath);

        // Generar nombre unico
        var extension = Path.GetExtension(nombreArchivo);
        var nuevoNombre = $"logo_{tenantId}_{DateTime.UtcNow.Ticks}{extension}";
        var rutaCompleta = Path.Combine(_uploadsPath, nuevoNombre);

        // Guardar archivo
        using (var fileStream = new FileStream(rutaCompleta, FileMode.Create))
        {
            await archivo.CopyToAsync(fileStream);
        }

        // Actualizar tenant
        var tenant = await _context.Tenants
            .FirstOrDefaultAsync(t => t.Id == tenantId);

        if (tenant == null)
            throw new KeyNotFoundException($"Tenant {tenantId} no encontrado");

        // Eliminar logo anterior si existe
        if (!string.IsNullOrEmpty(tenant.Logo))
        {
            var logoAnterior = Path.Combine(_uploadsPath, Path.GetFileName(tenant.Logo));
            if (File.Exists(logoAnterior))
                File.Delete(logoAnterior);
        }

        tenant.Logo = $"/uploads/logos/{nuevoNombre}";
        tenant.ActualizadoEn = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return tenant.Logo;
    }

    public async Task<PreferenciasDto> ObtenerPreferenciasAsync()
    {
        var tenantId = GetTenantId();

        var configuraciones = await _context.TenantConfiguracions
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId)
            .ToListAsync();

        return new PreferenciasDto
        {
            Moneda = ObtenerValor(configuraciones, KEY_MONEDA, "COP"),
            FormatoFecha = ObtenerValor(configuraciones, KEY_FORMATO_FECHA, "dd/MM/yyyy"),
            ZonaHoraria = ObtenerValor(configuraciones, KEY_ZONA_HORARIA, "America/Bogota"),
            DiasVencimientoPedido = int.Parse(ObtenerValor(configuraciones, KEY_DIAS_VENCIMIENTO, "30")),
            NotificacionesEmail = bool.Parse(ObtenerValor(configuraciones, KEY_NOTIF_EMAIL, "true")),
            AlertasStockBajo = bool.Parse(ObtenerValor(configuraciones, KEY_ALERTAS_STOCK, "true"))
        };
    }

    public async Task<PreferenciasDto> ActualizarPreferenciasAsync(PreferenciasDto dto)
    {
        var tenantId = GetTenantId();

        await GuardarConfiguracion(tenantId, KEY_MONEDA, dto.Moneda, "string", "Moneda del sistema");
        await GuardarConfiguracion(tenantId, KEY_FORMATO_FECHA, dto.FormatoFecha, "string", "Formato de fecha");
        await GuardarConfiguracion(tenantId, KEY_ZONA_HORARIA, dto.ZonaHoraria, "string", "Zona horaria");
        await GuardarConfiguracion(tenantId, KEY_DIAS_VENCIMIENTO, dto.DiasVencimientoPedido.ToString(), "int", "Dias para vencimiento de pedido");
        await GuardarConfiguracion(tenantId, KEY_NOTIF_EMAIL, dto.NotificacionesEmail.ToString().ToLower(), "bool", "Notificaciones por email");
        await GuardarConfiguracion(tenantId, KEY_ALERTAS_STOCK, dto.AlertasStockBajo.ToString().ToLower(), "bool", "Alertas de stock bajo");

        await _context.SaveChangesAsync();

        return dto;
    }

    private static string ObtenerValor(List<TenantConfiguracion> configs, string clave, string valorDefault)
    {
        var config = configs.FirstOrDefault(c => c.Clave == clave);
        return config?.Valor ?? valorDefault;
    }

    private async Task GuardarConfiguracion(int tenantId, string clave, string valor, string tipo, string descripcion)
    {
        var config = await _context.TenantConfiguracions
            .FirstOrDefaultAsync(c => c.TenantId == tenantId && c.Clave == clave);

        if (config == null)
        {
            config = new TenantConfiguracion
            {
                TenantId = tenantId,
                Clave = clave,
                Valor = valor,
                Tipo = tipo,
                Descripcion = descripcion
            };
            _context.TenantConfiguracions.Add(config);
        }
        else
        {
            config.Valor = valor;
        }
    }

    private static EmpresaDto MapToEmpresaDto(Tenant tenant)
    {
        return new EmpresaDto
        {
            Id = tenant.Id,
            Codigo = tenant.Codigo,
            Nombre = tenant.Nombre,
            Nit = tenant.Nit,
            Telefono = tenant.Telefono,
            Email = tenant.Email,
            Direccion = tenant.Direccion,
            Logo = tenant.Logo
        };
    }
}
