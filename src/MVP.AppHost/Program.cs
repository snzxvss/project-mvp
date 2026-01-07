var builder = DistributedApplication.CreateBuilder(args);

// ===========================================
// NOTA: SQL Server y Redis son externos
// - SQL Server: Instalacion local (DESARROLLO9)
// - Redis: Docker (docker-compose up -d)
// ===========================================

// ===========================================
// BACKEND API (.NET)
// ===========================================

var api = builder.AddProject("api", "../api/MVP.API/MVP.API.csproj")
    .WithHttpEndpoint(port: 5001, name: "api-http")
    .WithExternalHttpEndpoints()
    .WithEnvironment("ASPNETCORE_ENVIRONMENT", "Development");

// ===========================================
// FRONTEND (React + Vite)
// ===========================================

var web = builder.AddNpmApp("web", "../web", "dev")
    .WithReference(api)
    .WaitFor(api)
    .WithHttpEndpoint(port: 5173, env: "VITE_PORT", isProxied: false)
    .WithExternalHttpEndpoints();

// ===========================================
// MCP SERVER (Node.js) - Chat IA y WhatsApp
// ===========================================

var mcp = builder.AddNpmApp("mcp", "../mcp", "dev")
    .WithReference(api)
    .WaitFor(api)
    .WithHttpEndpoint(port: 3001, env: "PORT")
    .WithExternalHttpEndpoints();

builder.Build().Run();
