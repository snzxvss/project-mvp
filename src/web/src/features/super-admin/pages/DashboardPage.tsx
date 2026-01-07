import { useEffect, useState } from 'react';
import {
  Building2,
  Users,
  DollarSign,
  MessageCircle,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  RefreshCw,
  Activity,
} from 'lucide-react';
import { superAdminDashboardApi } from '../services/superAdminApi';
import type { DashboardDto, ActividadRecienteDto } from '../types';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString('es-CO', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: number;
  color: 'purple' | 'green' | 'blue' | 'orange' | 'red';
}

function MetricCard({ title, value, subtitle, icon, trend, color }: MetricCardProps) {
  const colorClasses = {
    purple: 'bg-purple-600',
    green: 'bg-green-600',
    blue: 'bg-blue-600',
    orange: 'bg-orange-600',
    red: 'bg-red-600',
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex items-start justify-between">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-sm ${trend >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {trend >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            <span>{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
      <div className="mt-4">
        <p className="text-gray-400 text-sm">{title}</p>
        <p className="text-2xl font-bold text-white mt-1">{value}</p>
        {subtitle && <p className="text-gray-500 text-sm mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}

function ActivityItem({ actividad }: { actividad: ActividadRecienteDto }) {
  const getActivityIcon = (tipo: string) => {
    switch (tipo) {
      case 'nuevo_tenant':
        return <Building2 size={16} className="text-green-400" />;
      case 'pago':
        return <DollarSign size={16} className="text-blue-400" />;
      case 'sesion_wa':
        return <MessageCircle size={16} className="text-purple-400" />;
      default:
        return <Activity size={16} className="text-gray-400" />;
    }
  };

  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-700 last:border-0">
      <div className="p-2 bg-gray-700 rounded-lg">
        {getActivityIcon(actividad.tipo)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-white">{actividad.descripcion}</p>
        {actividad.tenantNombre && (
          <p className="text-xs text-gray-500">{actividad.tenantNombre}</p>
        )}
      </div>
      <div className="text-xs text-gray-500 whitespace-nowrap">
        {formatDate(actividad.fecha)}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardDto | null>(null);
  const [actividad, setActividad] = useState<ActividadRecienteDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashboardData, actividadData] = await Promise.all([
        superAdminDashboardApi.obtenerDashboard(),
        superAdminDashboardApi.obtenerActividad(10),
      ]);
      setDashboard(dashboardData);
      setActividad(actividadData);
    } catch {
      setError('Error al cargar datos del dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 flex items-center gap-3 text-red-400">
        <AlertCircle size={20} />
        <span>{error}</span>
        <button onClick={loadData} className="ml-auto hover:text-red-300">
          <RefreshCw size={18} />
        </button>
      </div>
    );
  }

  if (!dashboard) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-gray-400">Resumen ejecutivo del sistema</p>
        </div>
        <button
          onClick={loadData}
          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          title="Actualizar"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {/* Main Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="MRR"
          value={formatCurrency(dashboard.mrr)}
          subtitle={`ARR: ${formatCurrency(dashboard.arr)}`}
          icon={<DollarSign size={24} className="text-white" />}
          trend={dashboard.crecimientoMRR}
          color="green"
        />
        <MetricCard
          title="Tenants Activos"
          value={dashboard.tenantsActivos}
          subtitle={`Total: ${dashboard.tenantsTotales}`}
          icon={<Building2 size={24} className="text-white" />}
          trend={dashboard.nuevosTenantsMes > 0 ? Math.round((dashboard.nuevosTenantsMes / dashboard.tenantsTotales) * 100) : 0}
          color="purple"
        />
        <MetricCard
          title="Usuarios Totales"
          value={dashboard.usuariosTotales}
          icon={<Users size={24} className="text-white" />}
          color="blue"
        />
        <MetricCard
          title="Sesiones WhatsApp"
          value={`${dashboard.sesionesWAActivas}/${dashboard.sesionesWATotales}`}
          subtitle="Activas / Total"
          icon={<MessageCircle size={24} className="text-white" />}
          color="purple"
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-sm font-medium text-gray-400 mb-4">Pagos Pendientes</h3>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-3xl font-bold text-white">{dashboard.pagosPendientes}</p>
              <p className="text-sm text-gray-500 mt-1">transacciones</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold text-orange-400">{formatCurrency(dashboard.montoPendiente)}</p>
              <p className="text-xs text-gray-500">monto total</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-sm font-medium text-gray-400 mb-4">Nuevos este Mes</h3>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-3xl font-bold text-green-400">+{dashboard.nuevosTenantsMes}</p>
              <p className="text-sm text-gray-500 mt-1">tenants</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold text-red-400">-{dashboard.tenantsCanceladosMes}</p>
              <p className="text-xs text-gray-500">cancelados</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-sm font-medium text-gray-400 mb-4">Proxies</h3>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-3xl font-bold text-white">{dashboard.proxiesDisponibles}</p>
              <p className="text-sm text-gray-500 mt-1">disponibles</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold text-gray-400">{dashboard.proxiesTotales}</p>
              <p className="text-xs text-gray-500">total pool</p>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
            <Activity size={20} className="text-purple-400" />
            Actividad Reciente
          </h3>
          <div className="space-y-1">
            {actividad.length > 0 ? (
              actividad.map((item, index) => (
                <ActivityItem key={index} actividad={item} />
              ))
            ) : (
              <p className="text-gray-500 text-sm py-4 text-center">No hay actividad reciente</p>
            )}
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-medium text-white mb-4">Metricas Clave</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-gray-700">
              <span className="text-gray-400">Tasa de Retencion</span>
              <span className="text-white font-medium">
                {dashboard.tenantsTotales > 0
                  ? `${Math.round(((dashboard.tenantsTotales - dashboard.tenantsCanceladosMes) / dashboard.tenantsTotales) * 100)}%`
                  : 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-700">
              <span className="text-gray-400">ARPU (Promedio por Tenant)</span>
              <span className="text-white font-medium">
                {dashboard.tenantsActivos > 0
                  ? formatCurrency(dashboard.mrr / dashboard.tenantsActivos)
                  : 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-700">
              <span className="text-gray-400">Usuarios por Tenant</span>
              <span className="text-white font-medium">
                {dashboard.tenantsActivos > 0
                  ? (dashboard.usuariosTotales / dashboard.tenantsActivos).toFixed(1)
                  : 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-gray-400">Adopcion WhatsApp</span>
              <span className="text-white font-medium">
                {dashboard.tenantsActivos > 0
                  ? `${Math.round((dashboard.sesionesWATotales / dashboard.tenantsActivos) * 100)}%`
                  : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
