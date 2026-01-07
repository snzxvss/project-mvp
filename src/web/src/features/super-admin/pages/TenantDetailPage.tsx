import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Building2,
  ArrowLeft,
  Users,
  Package,
  ShoppingCart,
  UserCheck,
  MessageCircle,
  Calendar,
  Mail,
  Phone,
  MapPin,
  AlertCircle,
  RefreshCw,
  Power,
  PowerOff,
  Edit,
} from 'lucide-react';
import { superAdminTenantsApi } from '../services/superAdminApi';
import type { TenantDetalleDto } from '../types';

function formatDate(dateString?: string): string {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function formatCurrency(value?: number): string {
  if (value === undefined) return '-';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  }).format(value);
}

function getEstadoBadge(estado: string) {
  const clases: Record<string, string> = {
    activo: 'bg-green-900/30 text-green-400 border-green-700',
    suspendido: 'bg-yellow-900/30 text-yellow-400 border-yellow-700',
    inactivo: 'bg-red-900/30 text-red-400 border-red-700',
    pendiente: 'bg-blue-900/30 text-blue-400 border-blue-700',
  };
  return clases[estado.toLowerCase()] || 'bg-gray-700 text-gray-400 border-gray-600';
}

export function TenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tenant, setTenant] = useState<TenantDetalleDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await superAdminTenantsApi.obtenerPorId(parseInt(id));
      setTenant(data);
    } catch {
      setError('Error al cargar tenant');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleImpersonar = async () => {
    if (!tenant) return;
    try {
      const token = await superAdminTenantsApi.impersonar(tenant.id);
      const url = `${window.location.origin}/dashboard?impersonate=${token}`;
      window.open(url, '_blank');
    } catch {
      alert('Error al impersonar');
    }
  };

  const handleCambiarEstado = async (nuevoEstado: string) => {
    if (!tenant || !confirm(`¿Cambiar estado a "${nuevoEstado}"?`)) return;
    try {
      await superAdminTenantsApi.cambiarEstado(tenant.id, { estado: nuevoEstado });
      loadData();
    } catch {
      alert('Error al cambiar estado');
    }
  };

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

  if (!tenant) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/super-admin/tenants')}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-purple-600/20 flex items-center justify-center">
              <Building2 size={24} className="text-purple-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{tenant.nombre}</h1>
              <p className="text-gray-400">{tenant.codigo}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleImpersonar}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <UserCheck size={18} />
            Impersonar
          </button>
          {tenant.estado === 'activo' ? (
            <button
              onClick={() => handleCambiarEstado('suspendido')}
              className="flex items-center gap-2 bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <PowerOff size={18} />
              Suspender
            </button>
          ) : (
            <button
              onClick={() => handleCambiarEstado('activo')}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Power size={18} />
              Activar
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Info Principal */}
        <div className="lg:col-span-2 space-y-6">
          {/* Datos de empresa */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-white">Informacion General</h2>
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getEstadoBadge(tenant.estado)}`}>
                {tenant.estado}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tenant.nit && (
                <div className="flex items-center gap-3">
                  <Edit size={18} className="text-gray-500" />
                  <div>
                    <p className="text-xs text-gray-500">NIT</p>
                    <p className="text-white">{tenant.nit}</p>
                  </div>
                </div>
              )}
              {tenant.email && (
                <div className="flex items-center gap-3">
                  <Mail size={18} className="text-gray-500" />
                  <div>
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="text-white">{tenant.email}</p>
                  </div>
                </div>
              )}
              {tenant.telefono && (
                <div className="flex items-center gap-3">
                  <Phone size={18} className="text-gray-500" />
                  <div>
                    <p className="text-xs text-gray-500">Telefono</p>
                    <p className="text-white">{tenant.telefono}</p>
                  </div>
                </div>
              )}
              {tenant.direccion && (
                <div className="flex items-center gap-3">
                  <MapPin size={18} className="text-gray-500" />
                  <div>
                    <p className="text-xs text-gray-500">Direccion</p>
                    <p className="text-white">{tenant.direccion}</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Calendar size={18} className="text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">Fecha Registro</p>
                  <p className="text-white">{formatDate(tenant.fechaCreacion)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar size={18} className="text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">Ultimo Acceso</p>
                  <p className="text-white">{formatDate(tenant.ultimoAcceso)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Suscripcion */}
          {tenant.suscripcionActual && (
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h2 className="text-lg font-medium text-white mb-4">Suscripcion Actual</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <p className="text-xs text-gray-500">Plan</p>
                  <p className="text-xl font-bold text-purple-400">{tenant.suscripcionActual.planNombre}</p>
                </div>
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <p className="text-xs text-gray-500">Precio Mensual</p>
                  <p className="text-xl font-bold text-white">
                    {formatCurrency(tenant.suscripcionActual.precioMensual)}
                  </p>
                </div>
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <p className="text-xs text-gray-500">Estado</p>
                  <p className={`text-xl font-bold ${tenant.suscripcionActual.estado === 'activa' ? 'text-green-400' : 'text-yellow-400'}`}>
                    {tenant.suscripcionActual.estado}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-4 text-sm text-gray-400">
                <span>Inicio: {formatDate(tenant.suscripcionActual.fechaInicio)}</span>
                {tenant.suscripcionActual.fechaFin && (
                  <span>Fin: {formatDate(tenant.suscripcionActual.fechaFin)}</span>
                )}
              </div>
            </div>
          )}

          {/* WhatsApp */}
          {tenant.whatsAppSesion && (
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h2 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
                <MessageCircle size={20} className="text-green-400" />
                Sesion WhatsApp
              </h2>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Numero</p>
                  <p className="text-white">{tenant.whatsAppSesion.numero || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Estado</p>
                  <p className={tenant.whatsAppSesion.estado === 'conectado' ? 'text-green-400' : 'text-yellow-400'}>
                    {tenant.whatsAppSesion.estado}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Ultima Conexion</p>
                  <p className="text-white">{formatDate(tenant.whatsAppSesion.ultimaConexion)}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Estadisticas */}
        <div className="space-y-4">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-lg font-medium text-white mb-4">Estadisticas</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Users size={20} className="text-blue-400" />
                  <span className="text-gray-400">Usuarios</span>
                </div>
                <span className="text-xl font-bold text-white">{tenant.totalUsuarios}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Package size={20} className="text-green-400" />
                  <span className="text-gray-400">Productos</span>
                </div>
                <span className="text-xl font-bold text-white">{tenant.totalProductos}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <ShoppingCart size={20} className="text-purple-400" />
                  <span className="text-gray-400">Pedidos</span>
                </div>
                <span className="text-xl font-bold text-white">{tenant.totalPedidos}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <UserCheck size={20} className="text-orange-400" />
                  <span className="text-gray-400">Clientes</span>
                </div>
                <span className="text-xl font-bold text-white">{tenant.totalClientes}</span>
              </div>
            </div>
          </div>

          {/* Limites del Plan */}
          {tenant.suscripcionActual && (
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h2 className="text-lg font-medium text-white mb-4">Limites del Plan</h2>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">Usuarios</span>
                    <span className="text-white">
                      {tenant.totalUsuarios} / {tenant.suscripcionActual.limiteUsuarios || '∞'}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full"
                      style={{
                        width: tenant.suscripcionActual.limiteUsuarios
                          ? `${Math.min(100, (tenant.totalUsuarios / tenant.suscripcionActual.limiteUsuarios) * 100)}%`
                          : '10%',
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">Productos</span>
                    <span className="text-white">
                      {tenant.totalProductos} / {tenant.suscripcionActual.limiteProductos || '∞'}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full"
                      style={{
                        width: tenant.suscripcionActual.limiteProductos
                          ? `${Math.min(100, (tenant.totalProductos / tenant.suscripcionActual.limiteProductos) * 100)}%`
                          : '10%',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
