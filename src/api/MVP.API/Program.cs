using System.Text;
using MVP.Data;
using MVP.Data.Services;
using MVP.Core.Services;
using MVP.Core.Services.Interfaces;
using MVP.Core.Services.SuperAdmin;
using MVP.Core.Services.Pagos;
using MVP.Core.Services.Suscripcion;
using MVP.Core.DTOs.Wompi;
using MVP.API.Middleware;
using MVP.API.Filters;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// ===========================================
// ASPIRE SERVICE DEFAULTS (Telemetria, Health Checks)
// ===========================================
builder.AddServiceDefaults();

// ===========================================
// DATABASE - SQL Server Local
// ===========================================
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Server=localhost;Database=MVP;Trusted_Connection=True;TrustServerCertificate=True;";

builder.Services.AddDbContext<MVPContext>(options =>
    options.UseSqlServer(connectionString));

// ===========================================
// CACHE - Redis (Docker)
// ===========================================
var redisConnection = builder.Configuration.GetConnectionString("Redis") ?? "localhost:6379";

builder.Services.AddStackExchangeRedisCache(options =>
{
    options.Configuration = redisConnection;
    options.InstanceName = "MVP_";
});

// ===========================================
// DEPENDENCY INJECTION - Servicios
// ===========================================

// HttpContextAccessor para acceder al contexto HTTP desde servicios
builder.Services.AddHttpContextAccessor();

// TenantService - Lee el tenant_id del JWT automaticamente
builder.Services.AddScoped<ITenantService, TenantService>();

// Servicios de negocio
builder.Services.AddScoped<IProductoService, ProductoService>();
builder.Services.AddScoped<ICategoriaService, CategoriaService>();
builder.Services.AddScoped<IClienteService, ClienteService>();
builder.Services.AddScoped<IPedidoService, PedidoService>();
builder.Services.AddScoped<IMovimientoService, MovimientoService>();
builder.Services.AddScoped<IBodegaService, BodegaService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<IUsuarioService, UsuarioService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IInventarioService, InventarioService>();
builder.Services.AddScoped<IConfiguracionService, ConfiguracionService>();

// Pagos - Wompi
builder.Services.Configure<WompiConfig>(builder.Configuration.GetSection("Wompi"));
builder.Services.AddHttpClient<IWompiService, WompiService>();

// Suscripciones
builder.Services.AddScoped<ISuscripcionService, SuscripcionService>();

// Super Admin Services
builder.Services.AddScoped<ISuperAdminAuthService, SuperAdminAuthService>();
builder.Services.AddScoped<ISuperAdminTenantService, SuperAdminTenantService>();
builder.Services.AddScoped<ISuperAdminPlanService, SuperAdminPlanService>();
builder.Services.AddScoped<ISuperAdminPagoService, SuperAdminPagoService>();
builder.Services.AddScoped<ISuperAdminProxyService, SuperAdminProxyService>();
builder.Services.AddScoped<ISuperAdminSesionService, SuperAdminSesionService>();
builder.Services.AddScoped<ISuperAdminAuditService, SuperAdminAuditService>();
builder.Services.AddScoped<ISuperAdminDashboardService, SuperAdminDashboardService>();
builder.Services.AddScoped<ISuperAdminConfigService, SuperAdminConfigService>();

// ===========================================
// AUTHENTICATION - JWT
// ===========================================
var jwtKey = builder.Configuration["Jwt:Key"] ?? "MvpSecretKey2024!@#$%^&*()_+SuperSecure123456789";
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "MVP";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "MVP";

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
        ValidateIssuer = true,
        ValidIssuer = jwtIssuer,
        ValidateAudience = true,
        ValidAudience = jwtAudience,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.Zero
    };
});

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy => policy.RequireRole("admin", "superadmin"));
    options.AddPolicy("VendedorOrAdmin", policy => policy.RequireRole("vendedor", "admin", "superadmin"));
    options.AddPolicy("SuperAdminOnly", policy => policy.RequireClaim("tipo", "superadmin"));
});

// ===========================================
// SWAGGER con JWT
// ===========================================
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new()
    {
        Title = "MVP API",
        Version = "v1",
        Description = "API MVP - Sistema de gestion de inventario multi-tenant"
    });

    // Configurar autenticacion JWT en Swagger
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header usando el esquema Bearer. Ejemplo: 'Bearer {token}'",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

// ===========================================
// CONTROLLERS
// ===========================================
builder.Services.AddControllers(options =>
{
    // Registrar TenantActionFilter globalmente
    options.Filters.Add<TenantActionFilter>();
})
.AddJsonOptions(options =>
{
    // Usar camelCase para compatibilidad con frontend JavaScript/TypeScript
    options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
});

// ===========================================
// CORS
// ===========================================
builder.Services.AddCors(options =>
{
    options.AddPolicy("Development", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:3000")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

// ===========================================
// MIDDLEWARE PIPELINE
// ===========================================

// Manejo global de excepciones
app.UseMiddleware<ExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.UseCors("Development");
}

// NOTA: No usar HTTPS redirect en desarrollo - causa pérdida del header Authorization en redirects
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();

// Configurar tenant DESPUÉS de auth pero ANTES de controllers
app.UseMiddleware<TenantMiddleware>();

app.MapControllers();
app.MapDefaultEndpoints();

// Endpoint de prueba
app.MapGet("/", () => Results.Ok(new
{
    App = "MVP API",
    Version = "1.0.0",
    Status = "Running",
    Database = "SQL Server Local",
    Cache = "Redis (Docker)",
    Auth = "JWT Bearer"
}));

app.Run();
