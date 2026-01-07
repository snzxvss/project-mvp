# Estrategia de Testing

## Principios

1. **Test lo que importa** - Lógica de negocio, no boilerplate
2. **Pirámide de testing** - Más unitarios, menos E2E
3. **CI obligatorio** - No merge sin tests verdes
4. **Cobertura mínima** - 80% en Core/Services

---

## Pirámide de Tests

```
                    ┌─────────┐
                    │   E2E   │  5%   - Flujos críticos completos
                    │ Cypress │
                   ┌┴─────────┴┐
                   │Integration│ 25%  - APIs, DB, servicios
                   │  xUnit    │
                  ┌┴───────────┴┐
                  │    Unit     │ 70%  - Lógica de negocio
                  │   xUnit     │
                  └─────────────┘
```

---

## Stack de Testing

| Capa | Tecnología | Uso |
|------|------------|-----|
| **Backend Unit** | xUnit + Moq | Servicios, validaciones |
| **Backend Integration** | xUnit + TestContainers | API endpoints, DB |
| **Frontend Unit** | Vitest + Testing Library | Componentes, hooks |
| **Frontend Integration** | Vitest + MSW | Flujos con API mock |
| **E2E** | Cypress | Flujos críticos completos |
| **MCP/WhatsApp** | Jest | Servicios Node.js |

---

## Estructura de Proyectos de Test

```
tests/
├── MVP.API.Tests/              # Tests de integración API
│   ├── Controllers/
│   │   ├── ProductosControllerTests.cs
│   │   ├── AuthControllerTests.cs
│   │   └── PedidosControllerTests.cs
│   ├── Fixtures/
│   │   └── ApiFixture.cs       # Setup compartido
│   └── MVP.API.Tests.csproj
│
├── MVP.Core.Tests/             # Tests unitarios de servicios
│   ├── Services/
│   │   ├── ProductoServiceTests.cs
│   │   ├── PedidoServiceTests.cs
│   │   └── AuthServiceTests.cs
│   ├── Validators/
│   │   └── ProductoValidatorTests.cs
│   └── MVP.Core.Tests.csproj
│
├── MVP.Data.Tests/             # Tests de repositorios
│   └── MVP.Data.Tests.csproj
│
└── MVP.E2E/                    # Tests end-to-end
    ├── cypress/
    │   ├── e2e/
    │   │   ├── auth.cy.ts
    │   │   ├── productos.cy.ts
    │   │   └── pedidos.cy.ts
    │   ├── fixtures/
    │   └── support/
    └── cypress.config.ts

src/web/
└── src/
    └── __tests__/              # Tests frontend
        ├── components/
        ├── hooks/
        └── features/

src/mcp/
└── src/
    └── __tests__/              # Tests MCP
        ├── tools/
        └── services/

src/whatsapp/
└── src/
    └── __tests__/              # Tests WhatsApp
        ├── handlers/
        └── queue/
```

---

## Tests Unitarios - Backend (.NET)

### Ejemplo: ProductoService

```csharp
// tests/MVP.Core.Tests/Services/ProductoServiceTests.cs
public class ProductoServiceTests
{
    private readonly Mock<MVPContext> _mockContext;
    private readonly Mock<ITenantContext> _mockTenant;
    private readonly ProductoService _service;

    public ProductoServiceTests()
    {
        _mockContext = new Mock<MVPContext>();
        _mockTenant = new Mock<ITenantContext>();
        _mockTenant.Setup(t => t.TenantId).Returns(1);

        _service = new ProductoService(_mockContext.Object, _mockTenant.Object);
    }

    [Fact]
    public async Task GetAll_DebeRetornarSoloProductosActivos()
    {
        // Arrange
        var productos = new List<Producto>
        {
            new() { Id = 1, Nombre = "Cemento", Estado = "activo", TenantId = 1 },
            new() { Id = 2, Nombre = "Arena", Estado = "inactivo", TenantId = 1 },
            new() { Id = 3, Nombre = "Varilla", Estado = "activo", TenantId = 1 }
        }.AsQueryable();

        var mockSet = CreateMockDbSet(productos);
        _mockContext.Setup(c => c.Productos).Returns(mockSet.Object);

        // Act
        var result = await _service.GetAllAsync();

        // Assert
        Assert.Equal(2, result.Count);
        Assert.All(result, p => Assert.Equal("activo", p.Estado));
    }

    [Fact]
    public async Task GetAll_ConBusqueda_DebeFiltraPorNombre()
    {
        // Arrange
        var productos = new List<Producto>
        {
            new() { Id = 1, Nombre = "Cemento Argos", Estado = "activo", TenantId = 1 },
            new() { Id = 2, Nombre = "Cemento Holcim", Estado = "activo", TenantId = 1 },
            new() { Id = 3, Nombre = "Arena", Estado = "activo", TenantId = 1 }
        }.AsQueryable();

        var mockSet = CreateMockDbSet(productos);
        _mockContext.Setup(c => c.Productos).Returns(mockSet.Object);

        // Act
        var result = await _service.GetAllAsync(busqueda: "Cemento");

        // Assert
        Assert.Equal(2, result.Count);
        Assert.All(result, p => Assert.Contains("Cemento", p.Nombre));
    }

    [Fact]
    public async Task Create_ConStockNegativo_DebeLanzarExcepcion()
    {
        // Arrange
        var dto = new ProductoCreateDto
        {
            Nombre = "Test",
            PrecioVenta = 10000,
            StockActual = -5  // Inválido
        };

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(
            () => _service.CreateAsync(dto)
        );
    }

    [Fact]
    public async Task Create_ConDatosValidos_DebeCrearProducto()
    {
        // Arrange
        var dto = new ProductoCreateDto
        {
            Nombre = "Producto Test",
            CategoriaId = 1,
            PrecioVenta = 50000,
            StockActual = 100
        };

        _mockContext.Setup(c => c.Productos.Add(It.IsAny<Producto>()));
        _mockContext.Setup(c => c.SaveChangesAsync(default)).ReturnsAsync(1);

        // Act
        var result = await _service.CreateAsync(dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("Producto Test", result.Nombre);
        _mockContext.Verify(c => c.SaveChangesAsync(default), Times.Once);
    }
}
```

### Ejemplo: PedidoService (Transacciones)

```csharp
public class PedidoServiceTests
{
    [Fact]
    public async Task CrearPedido_DebeActualizarStock()
    {
        // Arrange
        var producto = new Producto { Id = 1, StockActual = 100 };
        var items = new List<PedidoItemDto>
        {
            new() { ProductoId = 1, Cantidad = 10 }
        };

        _mockContext.Setup(c => c.Productos.FindAsync(1))
            .ReturnsAsync(producto);

        // Act
        await _service.CrearPedidoAsync(clienteId: 1, items);

        // Assert
        Assert.Equal(90, producto.StockActual);  // 100 - 10
    }

    [Fact]
    public async Task CrearPedido_StockInsuficiente_DebeLanzarExcepcion()
    {
        // Arrange
        var producto = new Producto { Id = 1, StockActual = 5 };
        var items = new List<PedidoItemDto>
        {
            new() { ProductoId = 1, Cantidad = 10 }  // Pide más de lo que hay
        };

        _mockContext.Setup(c => c.Productos.FindAsync(1))
            .ReturnsAsync(producto);

        // Act & Assert
        var ex = await Assert.ThrowsAsync<BusinessException>(
            () => _service.CrearPedidoAsync(clienteId: 1, items)
        );
        Assert.Contains("stock insuficiente", ex.Message.ToLower());
    }

    [Fact]
    public async Task CrearPedido_DebeCrearMovimientosDeStock()
    {
        // Arrange
        var producto = new Producto { Id = 1, StockActual = 100 };
        var items = new List<PedidoItemDto>
        {
            new() { ProductoId = 1, Cantidad = 10 }
        };

        _mockContext.Setup(c => c.Productos.FindAsync(1)).ReturnsAsync(producto);

        // Act
        await _service.CrearPedidoAsync(clienteId: 1, items);

        // Assert
        _mockContext.Verify(c => c.Movimientos.Add(It.Is<Movimiento>(m =>
            m.ProductoId == 1 &&
            m.Tipo == "salida" &&
            m.Cantidad == 10
        )), Times.Once);
    }
}
```

### Ejemplo: AuthService

```csharp
public class AuthServiceTests
{
    [Fact]
    public async Task Login_CredencialesCorrectas_DebeRetornarTokens()
    {
        // Arrange
        var usuario = new Usuario
        {
            Id = 1,
            Email = "test@test.com",
            PasswordHash = HashPassword("Password123"),
            Estado = "activo"
        };

        _mockContext.Setup(c => c.Usuarios
            .FirstOrDefaultAsync(It.IsAny<Expression<Func<Usuario, bool>>>(), default))
            .ReturnsAsync(usuario);

        // Act
        var result = await _service.LoginAsync("test@test.com", "Password123");

        // Assert
        Assert.NotNull(result.AccessToken);
        Assert.NotNull(result.RefreshToken);
    }

    [Fact]
    public async Task Login_PasswordIncorrecto_DebeIncrementarIntentos()
    {
        // Arrange
        var usuario = new Usuario
        {
            Id = 1,
            Email = "test@test.com",
            PasswordHash = HashPassword("Password123"),
            IntentosFallidos = 0
        };

        _mockContext.Setup(c => c.Usuarios
            .FirstOrDefaultAsync(It.IsAny<Expression<Func<Usuario, bool>>>(), default))
            .ReturnsAsync(usuario);

        // Act
        await Assert.ThrowsAsync<AuthException>(
            () => _service.LoginAsync("test@test.com", "WrongPassword")
        );

        // Assert
        Assert.Equal(1, usuario.IntentosFallidos);
    }

    [Fact]
    public async Task Login_5IntentosFallidos_DebeBloquearCuenta()
    {
        // Arrange
        var usuario = new Usuario
        {
            Id = 1,
            Email = "test@test.com",
            PasswordHash = HashPassword("Password123"),
            IntentosFallidos = 4  // Ya tiene 4 intentos
        };

        _mockContext.Setup(c => c.Usuarios
            .FirstOrDefaultAsync(It.IsAny<Expression<Func<Usuario, bool>>>(), default))
            .ReturnsAsync(usuario);

        // Act
        await Assert.ThrowsAsync<AuthException>(
            () => _service.LoginAsync("test@test.com", "WrongPassword")
        );

        // Assert
        Assert.Equal(5, usuario.IntentosFallidos);
        Assert.NotNull(usuario.BloqueadoHasta);
        Assert.True(usuario.BloqueadoHasta > DateTime.Now);
    }
}
```

---

## Tests de Integración - API

### Fixture Compartido

```csharp
// tests/MVP.API.Tests/Fixtures/ApiFixture.cs
public class ApiFixture : IAsyncLifetime
{
    public HttpClient Client { get; private set; }
    private WebApplicationFactory<Program> _factory;
    private MsSqlContainer _sqlContainer;
    private RedisContainer _redisContainer;

    public async Task InitializeAsync()
    {
        // Iniciar contenedores
        _sqlContainer = new MsSqlBuilder()
            .WithImage("mcr.microsoft.com/mssql/server:2022-latest")
            .Build();

        _redisContainer = new RedisBuilder()
            .WithImage("redis:7-alpine")
            .Build();

        await _sqlContainer.StartAsync();
        await _redisContainer.StartAsync();

        // Configurar WebApplicationFactory
        _factory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder =>
            {
                builder.ConfigureServices(services =>
                {
                    // Reemplazar connection strings
                    services.RemoveAll<DbContextOptions<MVPContext>>();
                    services.AddDbContext<MVPContext>(options =>
                        options.UseSqlServer(_sqlContainer.GetConnectionString()));

                    services.RemoveAll<IConnectionMultiplexer>();
                    services.AddSingleton<IConnectionMultiplexer>(
                        ConnectionMultiplexer.Connect(_redisContainer.GetConnectionString()));
                });
            });

        Client = _factory.CreateClient();

        // Ejecutar migrations/seeds
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MVPContext>();
        await db.Database.EnsureCreatedAsync();
        await SeedTestData(db);
    }

    public async Task DisposeAsync()
    {
        await _sqlContainer.DisposeAsync();
        await _redisContainer.DisposeAsync();
        await _factory.DisposeAsync();
    }

    private async Task SeedTestData(MVPContext db)
    {
        // Tenant de prueba
        db.Tenants.Add(new Tenant
        {
            Id = 1,
            Codigo = "TEST",
            Nombre = "Tenant Test",
            Plan = "pro"
        });

        // Usuario de prueba
        db.Usuarios.Add(new Usuario
        {
            Id = 1,
            TenantId = 1,
            Email = "test@test.com",
            PasswordHash = HashPassword("Test123!"),
            Rol = "admin",
            Estado = "activo"
        });

        await db.SaveChangesAsync();
    }
}
```

### Tests de Controllers

```csharp
// tests/MVP.API.Tests/Controllers/ProductosControllerTests.cs
[Collection("Api")]
public class ProductosControllerTests : IClassFixture<ApiFixture>
{
    private readonly HttpClient _client;
    private readonly string _token;

    public ProductosControllerTests(ApiFixture fixture)
    {
        _client = fixture.Client;
        _token = GetAuthToken();
    }

    [Fact]
    public async Task Get_SinAuth_DebeRetornar401()
    {
        // Act
        var response = await _client.GetAsync("/api/productos");

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Get_ConAuth_DebeRetornarProductos()
    {
        // Arrange
        _client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", _token);

        // Act
        var response = await _client.GetAsync("/api/productos");
        var content = await response.Content.ReadFromJsonAsync<List<ProductoDto>>();

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(content);
    }

    [Fact]
    public async Task Post_ProductoValido_DebeCrear()
    {
        // Arrange
        _client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", _token);

        var producto = new
        {
            Nombre = "Producto Test",
            CategoriaId = 1,
            PrecioVenta = 50000,
            StockActual = 100
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/productos", producto);
        var content = await response.Content.ReadFromJsonAsync<ProductoDto>();

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal("Producto Test", content.Nombre);
    }

    [Fact]
    public async Task Post_SinNombre_DebeRetornar400()
    {
        // Arrange
        _client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", _token);

        var producto = new
        {
            CategoriaId = 1,
            PrecioVenta = 50000
            // Falta Nombre
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/productos", producto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Delete_ProductoExistente_DebeSoftDelete()
    {
        // Arrange
        _client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", _token);

        // Act
        var response = await _client.DeleteAsync("/api/productos/1");

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // Verificar que ya no aparece en lista
        var getResponse = await _client.GetAsync("/api/productos");
        var productos = await getResponse.Content.ReadFromJsonAsync<List<ProductoDto>>();
        Assert.DoesNotContain(productos, p => p.Id == 1);
    }
}
```

### Tests de Auth

```csharp
[Collection("Api")]
public class AuthControllerTests : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Login_CredencialesCorrectas_DebeRetornarTokens()
    {
        // Arrange
        var login = new { Email = "test@test.com", Password = "Test123!" };

        // Act
        var response = await _client.PostAsJsonAsync("/api/auth/login", login);
        var content = await response.Content.ReadFromJsonAsync<LoginResponse>();

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(content.AccessToken);
        Assert.NotNull(content.RefreshToken);
    }

    [Fact]
    public async Task Login_CredencialesIncorrectas_DebeRetornar401()
    {
        // Arrange
        var login = new { Email = "test@test.com", Password = "WrongPassword" };

        // Act
        var response = await _client.PostAsJsonAsync("/api/auth/login", login);

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task RefreshToken_TokenValido_DebeRenovar()
    {
        // Arrange
        var loginResponse = await Login();
        var refresh = new { RefreshToken = loginResponse.RefreshToken };

        // Act
        var response = await _client.PostAsJsonAsync("/api/auth/refresh", refresh);
        var content = await response.Content.ReadFromJsonAsync<LoginResponse>();

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotEqual(loginResponse.AccessToken, content.AccessToken);
    }
}
```

---

## Tests Frontend - React

### Configuración Vitest

```typescript
// vite.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      exclude: ['node_modules/', 'src/test/']
    }
  }
});

// src/test/setup.ts
import '@testing-library/jest-dom';
import { server } from './mocks/server';

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

### Mock Service Worker (MSW)

```typescript
// src/test/mocks/handlers.ts
import { http, HttpResponse } from 'msw';

export const handlers = [
  // Auth
  http.post('/api/auth/login', async ({ request }) => {
    const body = await request.json();
    if (body.email === 'test@test.com' && body.password === 'Test123!') {
      return HttpResponse.json({
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        usuario: { id: 1, nombre: 'Test User', rol: 'admin' }
      });
    }
    return new HttpResponse(null, { status: 401 });
  }),

  // Productos
  http.get('/api/productos', () => {
    return HttpResponse.json([
      { id: 1, nombre: 'Cemento', stock: 50, precio: 32000 },
      { id: 2, nombre: 'Arena', stock: 100, precio: 15000 }
    ]);
  }),

  http.post('/api/productos', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({ id: 3, ...body }, { status: 201 });
  }),

  // Clientes
  http.get('/api/clientes', () => {
    return HttpResponse.json([
      { id: 1, nombre: 'Juan López', telefono: '+57 300 123 4567' }
    ]);
  })
];

// src/test/mocks/server.ts
import { setupServer } from 'msw/node';
import { handlers } from './handlers';

export const server = setupServer(...handlers);
```

### Tests de Componentes

```typescript
// src/__tests__/components/ProductoCard.test.tsx
import { render, screen } from '@testing-library/react';
import { ProductoCard } from '@/components/ProductoCard';

describe('ProductoCard', () => {
  const producto = {
    id: 1,
    nombre: 'Cemento Argos',
    stock: 50,
    stockMinimo: 10,
    precio: 32000
  };

  it('debe mostrar nombre y precio', () => {
    render(<ProductoCard producto={producto} />);

    expect(screen.getByText('Cemento Argos')).toBeInTheDocument();
    expect(screen.getByText('$32,000')).toBeInTheDocument();
  });

  it('debe mostrar alerta si stock bajo', () => {
    const productoBajoStock = { ...producto, stock: 5 };
    render(<ProductoCard producto={productoBajoStock} />);

    expect(screen.getByTestId('alerta-stock')).toBeInTheDocument();
  });

  it('no debe mostrar alerta si stock normal', () => {
    render(<ProductoCard producto={producto} />);

    expect(screen.queryByTestId('alerta-stock')).not.toBeInTheDocument();
  });
});
```

### Tests de Hooks

```typescript
// src/__tests__/hooks/useProductos.test.tsx
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useProductos } from '@/hooks/useProductos';

const wrapper = ({ children }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};

describe('useProductos', () => {
  it('debe cargar productos', async () => {
    const { result } = renderHook(() => useProductos(), { wrapper });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toHaveLength(2);
    expect(result.current.data[0].nombre).toBe('Cemento');
  });

  it('debe filtrar por búsqueda', async () => {
    const { result } = renderHook(
      () => useProductos({ busqueda: 'Cemento' }),
      { wrapper }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toHaveLength(1);
  });
});
```

### Tests de Formularios

```typescript
// src/__tests__/features/productos/ProductoForm.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductoForm } from '@/features/productos/ProductoForm';

describe('ProductoForm', () => {
  const onSubmit = vi.fn();

  beforeEach(() => {
    onSubmit.mockClear();
  });

  it('debe validar campos requeridos', async () => {
    render(<ProductoForm onSubmit={onSubmit} />);

    const submitBtn = screen.getByRole('button', { name: /guardar/i });
    await userEvent.click(submitBtn);

    expect(screen.getByText(/nombre es requerido/i)).toBeInTheDocument();
    expect(screen.getByText(/precio es requerido/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('debe enviar datos válidos', async () => {
    render(<ProductoForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText(/nombre/i), 'Producto Test');
    await userEvent.type(screen.getByLabelText(/precio/i), '50000');
    await userEvent.selectOptions(screen.getByLabelText(/categoría/i), '1');

    await userEvent.click(screen.getByRole('button', { name: /guardar/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        nombre: 'Producto Test',
        precioVenta: 50000,
        categoriaId: 1
      });
    });
  });

  it('debe validar precio positivo', async () => {
    render(<ProductoForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText(/nombre/i), 'Test');
    await userEvent.type(screen.getByLabelText(/precio/i), '-100');

    await userEvent.click(screen.getByRole('button', { name: /guardar/i }));

    expect(screen.getByText(/precio debe ser mayor a 0/i)).toBeInTheDocument();
  });
});
```

---

## Tests E2E - Cypress

### Configuración

```typescript
// cypress.config.ts
import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    supportFile: 'cypress/support/e2e.ts',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    viewportWidth: 1280,
    viewportHeight: 720,
    video: false,
    screenshotOnRunFailure: true
  }
});

// cypress/support/commands.ts
Cypress.Commands.add('login', (email = 'test@test.com', password = 'Test123!') => {
  cy.visit('/login');
  cy.get('[data-testid="email"]').type(email);
  cy.get('[data-testid="password"]').type(password);
  cy.get('[data-testid="submit"]').click();
  cy.url().should('eq', Cypress.config().baseUrl + '/');
});

Cypress.Commands.add('createProducto', (producto) => {
  cy.request({
    method: 'POST',
    url: '/api/productos',
    body: producto,
    headers: { Authorization: `Bearer ${Cypress.env('token')}` }
  });
});
```

### Tests E2E

```typescript
// cypress/e2e/auth.cy.ts
describe('Autenticación', () => {
  it('debe hacer login exitoso', () => {
    cy.visit('/login');
    cy.get('[data-testid="email"]').type('test@test.com');
    cy.get('[data-testid="password"]').type('Test123!');
    cy.get('[data-testid="submit"]').click();

    cy.url().should('eq', Cypress.config().baseUrl + '/');
    cy.contains('Buenos días').should('be.visible');
  });

  it('debe mostrar error con credenciales inválidas', () => {
    cy.visit('/login');
    cy.get('[data-testid="email"]').type('wrong@test.com');
    cy.get('[data-testid="password"]').type('wrong');
    cy.get('[data-testid="submit"]').click();

    cy.contains('Credenciales inválidas').should('be.visible');
    cy.url().should('include', '/login');
  });

  it('debe hacer logout', () => {
    cy.login();
    cy.get('[data-testid="user-menu"]').click();
    cy.contains('Cerrar sesión').click();

    cy.url().should('include', '/login');
  });
});

// cypress/e2e/productos.cy.ts
describe('Productos', () => {
  beforeEach(() => {
    cy.login();
    cy.visit('/productos');
  });

  it('debe listar productos', () => {
    cy.get('[data-testid="producto-row"]').should('have.length.greaterThan', 0);
  });

  it('debe crear producto nuevo', () => {
    cy.contains('Nuevo Producto').click();

    cy.get('[data-testid="nombre"]').type('Producto E2E Test');
    cy.get('[data-testid="categoria"]').select('Construcción');
    cy.get('[data-testid="precio"]').type('50000');
    cy.get('[data-testid="stock"]').type('100');

    cy.contains('Guardar').click();

    cy.contains('Producto guardado').should('be.visible');
    cy.contains('Producto E2E Test').should('be.visible');
  });

  it('debe buscar productos', () => {
    cy.get('[data-testid="busqueda"]').type('Cemento');
    cy.get('[data-testid="producto-row"]').each(($row) => {
      cy.wrap($row).should('contain', 'Cemento');
    });
  });
});

// cypress/e2e/pedidos.cy.ts
describe('Pedidos', () => {
  beforeEach(() => {
    cy.login();
  });

  it('debe crear pedido completo', () => {
    cy.visit('/pedidos/nuevo');

    // Seleccionar cliente
    cy.get('[data-testid="cliente-search"]').type('Juan');
    cy.contains('Juan López').click();

    // Agregar productos
    cy.get('[data-testid="producto-search"]').type('Cemento');
    cy.contains('Cemento Argos').click();
    cy.get('[data-testid="cantidad-0"]').clear().type('5');

    cy.get('[data-testid="producto-search"]').type('Varilla');
    cy.contains('Varilla 1/2').click();
    cy.get('[data-testid="cantidad-1"]').clear().type('10');

    // Verificar total
    cy.get('[data-testid="total"]').should('contain', '$');

    // Crear pedido
    cy.contains('Crear Pedido').click();

    cy.contains('Pedido creado').should('be.visible');
    cy.url().should('match', /\/pedidos\/\d+/);
  });
});
```

---

## Tests MCP/WhatsApp - Jest

```typescript
// src/mcp/src/__tests__/tools/buscarProductos.test.ts
import { buscarProductos } from '../../tools/buscarProductos';
import { mockApi } from '../mocks/api';

jest.mock('../../services/api', () => mockApi);

describe('buscarProductos tool', () => {
  it('debe buscar por query', async () => {
    mockApi.get.mockResolvedValue({
      data: [{ id: 1, nombre: 'Cemento Argos', stock: 50 }]
    });

    const result = await buscarProductos({ query: 'cemento' });

    expect(mockApi.get).toHaveBeenCalledWith('/api/productos/buscar?q=cemento');
    expect(result).toHaveLength(1);
    expect(result[0].nombre).toBe('Cemento Argos');
  });

  it('debe retornar vacío si no hay resultados', async () => {
    mockApi.get.mockResolvedValue({ data: [] });

    const result = await buscarProductos({ query: 'xyz123' });

    expect(result).toHaveLength(0);
  });
});

// src/whatsapp/src/__tests__/handlers/messageHandler.test.ts
describe('MessageHandler', () => {
  it('debe responder a /menu', async () => {
    const message = { body: '/menu', from: '573001234567' };

    const response = await handleMessage(message);

    expect(response).toContain('Menú principal');
    expect(response).toContain('/productos');
    expect(response).toContain('/pedido');
  });

  it('debe consultar stock', async () => {
    const message = { body: '/stock cemento', from: '573001234567' };

    const response = await handleMessage(message);

    expect(response).toContain('Cemento');
    expect(response).toMatch(/\d+ unidades/);
  });
});
```

---

## Cobertura Esperada

| Módulo | Mínimo | Objetivo |
|--------|--------|----------|
| MVP.Core (Services) | 80% | 90% |
| MVP.API (Controllers) | 70% | 80% |
| Frontend (Components) | 70% | 80% |
| Frontend (Hooks) | 80% | 90% |
| MCP (Tools) | 80% | 90% |
| WhatsApp (Handlers) | 70% | 80% |

---

## Comandos

```bash
# Backend
dotnet test                              # Todos los tests
dotnet test --filter "Category=Unit"     # Solo unitarios
dotnet test --filter "Category=Integration"
dotnet test /p:CollectCoverage=true      # Con cobertura

# Frontend
npm test                                 # Vitest watch mode
npm run test:coverage                    # Con cobertura
npm run test:ui                          # Vitest UI

# E2E
npm run cypress:open                     # Cypress UI
npm run cypress:run                      # Headless

# MCP/WhatsApp
npm test                                 # Jest
npm run test:coverage
```

---

## CI Integration

Los tests se ejecutan en cada PR. Ver `06-operaciones/cicd.md` para configuración de GitHub Actions.
