import { useQuery } from '@tanstack/react-query';
import {
  DollarSign,
  ShoppingCart,
  Package,
  Users,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import api from '@/lib/api';
import { queryKeys } from '@/lib/queryClient';
import { DashboardResumenDto, RespuestaDto } from '@/types';

export function DashboardPage() {
  const { data: dashboard, isLoading } = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: async () => {
      const response = await api.get<RespuestaDto<DashboardResumenDto>>('/dashboard/resumen');
      return response.data.data;
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Resumen de tu negocio</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Ventas Hoy"
          value={formatCurrency(dashboard?.ventasHoy || 0)}
          icon={DollarSign}
          color="blue"
        />
        <StatCard
          title="Ventas del Mes"
          value={formatCurrency(dashboard?.ventasMes || 0)}
          icon={TrendingUp}
          color="green"
        />
        <StatCard
          title="Pedidos Pendientes"
          value={dashboard?.pedidosPendientes?.toString() || '0'}
          icon={ShoppingCart}
          color="yellow"
        />
        <StatCard
          title="Productos Stock Bajo"
          value={dashboard?.productosStockBajo?.toString() || '0'}
          icon={Package}
          color="red"
        />
      </div>

      {/* Two column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Productos mas vendidos */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Productos Mas Vendidos
          </h2>
          {dashboard?.productosMasVendidos?.length ? (
            <div className="space-y-3">
              {dashboard.productosMasVendidos.slice(0, 5).map((producto, index) => (
                <div
                  key={producto.productoId}
                  className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 text-xs font-semibold flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="text-gray-900">{producto.productoNombre}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      {producto.cantidadVendida} uds
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatCurrency(producto.totalVentas)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">
              No hay datos de ventas aun
            </p>
          )}
        </div>

        {/* Alertas */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle size={20} className="text-yellow-500" />
            Alertas
          </h2>
          {dashboard?.alertas?.length ? (
            <div className="space-y-3">
              {dashboard.alertas.slice(0, 5).map((alerta, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg ${
                    alerta.tipo === 'stock_bajo'
                      ? 'bg-red-50 border border-red-100'
                      : alerta.tipo === 'stock_agotado'
                      ? 'bg-yellow-50 border border-yellow-100'
                      : 'bg-gray-50 border border-gray-100'
                  }`}
                >
                  <p className="text-sm text-gray-900">{alerta.mensaje}</p>
                  {alerta.productoNombre && (
                    <p className="text-xs text-gray-500 mt-1">
                      {alerta.productoNombre} - Stock: {alerta.stock} / Min: {alerta.stockMinimo}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-green-600 text-center py-8">
              Todo esta en orden. No hay alertas.
            </p>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Acciones Rapidas
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <QuickAction
            icon={ShoppingCart}
            label="Nuevo Pedido"
            href="/pedidos/nuevo"
            color="blue"
          />
          <QuickAction
            icon={Package}
            label="Agregar Producto"
            href="/productos/nuevo"
            color="green"
          />
          <QuickAction
            icon={Users}
            label="Nuevo Cliente"
            href="/clientes/nuevo"
            color="purple"
          />
          <QuickAction
            icon={TrendingUp}
            label="Entrada Stock"
            href="/movimientos?tipo=entrada"
            color="yellow"
          />
        </div>
      </div>
    </div>
  );
}

// Componentes auxiliares
interface StatCardProps {
  title: string;
  value: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: 'blue' | 'green' | 'yellow' | 'red';
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    red: 'bg-red-50 text-red-600',
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${colors[color]}`}>
          <Icon size={24} />
        </div>
      </div>
    </div>
  );
}

interface QuickActionProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  href: string;
  color: 'blue' | 'green' | 'purple' | 'yellow';
}

function QuickAction({ icon: Icon, label, href, color }: QuickActionProps) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600 hover:bg-blue-100',
    green: 'bg-green-50 text-green-600 hover:bg-green-100',
    purple: 'bg-purple-50 text-purple-600 hover:bg-purple-100',
    yellow: 'bg-yellow-50 text-yellow-600 hover:bg-yellow-100',
  };

  return (
    <a
      href={href}
      className={`flex flex-col items-center gap-2 p-4 rounded-lg transition-colors ${colors[color]}`}
    >
      <Icon size={24} />
      <span className="text-sm font-medium">{label}</span>
    </a>
  );
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}
