namespace MVP.Core.DTOs.Dashboard;

/// <summary>
/// DTO para resumen del dashboard
/// </summary>
public class DashboardResumenDto
{
    public decimal VentasHoy { get; set; }
    public decimal VentasMes { get; set; }
    public int PedidosPendientes { get; set; }
    public int ProductosBajoStock { get; set; }
    public int ClientesActivos { get; set; }
    public int ProductosActivos { get; set; }
}

/// <summary>
/// DTO para alertas de stock bajo
/// </summary>
public class AlertaStockDto
{
    public int ProductoId { get; set; }
    public string ProductoCodigo { get; set; } = null!;
    public string ProductoNombre { get; set; } = null!;
    public decimal StockActual { get; set; }
    public decimal StockMinimo { get; set; }
    public string Severidad { get; set; } = null!; // critico, bajo
}

/// <summary>
/// DTO para productos mas vendidos
/// </summary>
public class ProductoMasVendidoDto
{
    public int ProductoId { get; set; }
    public string ProductoCodigo { get; set; } = null!;
    public string ProductoNombre { get; set; } = null!;
    public decimal CantidadVendida { get; set; }
    public decimal TotalVentas { get; set; }
}

/// <summary>
/// DTO para ventas por periodo
/// </summary>
public class VentasPeriodoDto
{
    public DateTime Fecha { get; set; }
    public decimal Total { get; set; }
    public int CantidadPedidos { get; set; }
}

/// <summary>
/// DTO para pedidos recientes
/// </summary>
public class PedidoRecienteDto
{
    public int Id { get; set; }
    public string NumeroPedido { get; set; } = null!;
    public string? ClienteNombre { get; set; }
    public decimal Total { get; set; }
    public string Estado { get; set; } = null!;
    public DateTime Fecha { get; set; }
}
