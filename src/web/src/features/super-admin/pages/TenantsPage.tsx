import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  UserCheck,
  Power,
  PowerOff,
  MoreVertical,
  AlertCircle,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { superAdminTenantsApi } from '../services/superAdminApi';
import type { TenantListDto, PaginacionResultado } from '../types';

function formatDate(dateString?: string): string {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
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

export function TenantsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<PaginacionResultado<TenantListDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [actionMenuId, setActionMenuId] = useState<number | null>(null);
  const pageSize = 10;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await superAdminTenantsApi.obtenerTodos({
        pageNumber,
        pageSize,
        busqueda: busqueda || undefined,
        estado: estadoFiltro || undefined,
      });
      setData(result);
    } catch {
      setError('Error al cargar tenants');
    } finally {
      setLoading(false);
    }
  }, [pageNumber, busqueda, estadoFiltro]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleImpersonar = async (id: number) => {
    try {
      const token = await superAdminTenantsApi.impersonar(id);
      // Abrir en nueva ventana con el token
      const url = `${window.location.origin}/dashboard?impersonate=${token}`;
      window.open(url, '_blank');
    } catch {
      alert('Error al impersonar tenant');
    }
    setActionMenuId(null);
  };

  const handleCambiarEstado = async (id: number, nuevoEstado: string) => {
    if (!confirm(`¿Cambiar estado a "${nuevoEstado}"?`)) return;
    try {
      await superAdminTenantsApi.cambiarEstado(id, { estado: nuevoEstado });
      loadData();
    } catch {
      alert('Error al cambiar estado');
    }
    setActionMenuId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Tenants</h1>
          <p className="text-gray-400">Gestion de empresas registradas</p>
        </div>
        <button
          onClick={() => navigate('/super-admin/tenants/nuevo')}
          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={18} />
          Nuevo Tenant
        </button>
      </div>

      {/* Filters */}
      <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPageNumber(1);
              }}
              placeholder="Buscar por nombre, codigo o NIT..."
              className="w-full bg-gray-700 border border-gray-600 rounded-lg py-2 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <select
            value={estadoFiltro}
            onChange={(e) => {
              setEstadoFiltro(e.target.value);
              setPageNumber(1);
            }}
            className="bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="">Todos los estados</option>
            <option value="activo">Activo</option>
            <option value="suspendido">Suspendido</option>
            <option value="inactivo">Inactivo</option>
            <option value="pendiente">Pendiente</option>
          </select>
          <button
            onClick={loadData}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
            title="Actualizar"
          >
            <RefreshCw size={20} />
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 flex items-center gap-3 text-red-400">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-900/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Tenant
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Plan
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Usuarios
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Ultimo Acceso
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Creado
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {data?.items.map((tenant) => (
                  <tr key={tenant.id} className="hover:bg-gray-700/50 transition-colors">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-purple-600/20 flex items-center justify-center">
                          <Building2 size={20} className="text-purple-400" />
                        </div>
                        <div>
                          <p className="text-white font-medium">{tenant.nombre}</p>
                          <p className="text-gray-500 text-sm">{tenant.codigo}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-white">{tenant.planActual || '-'}</span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className="text-white">{tenant.totalUsuarios}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getEstadoBadge(tenant.estado)}`}>
                        {tenant.estado}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-gray-400 text-sm">{formatDate(tenant.ultimoAcceso)}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-gray-400 text-sm">{formatDate(tenant.fechaCreacion)}</span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="relative inline-block">
                        <button
                          onClick={() => setActionMenuId(actionMenuId === tenant.id ? null : tenant.id)}
                          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                        >
                          <MoreVertical size={18} />
                        </button>
                        {actionMenuId === tenant.id && (
                          <div className="absolute right-0 top-full mt-1 w-48 bg-gray-700 rounded-lg shadow-xl border border-gray-600 py-1 z-10">
                            <button
                              onClick={() => {
                                navigate(`/super-admin/tenants/${tenant.id}`);
                                setActionMenuId(null);
                              }}
                              className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-600 flex items-center gap-2"
                            >
                              <Eye size={16} />
                              Ver Detalle
                            </button>
                            <button
                              onClick={() => handleImpersonar(tenant.id)}
                              className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-600 flex items-center gap-2"
                            >
                              <UserCheck size={16} />
                              Impersonar
                            </button>
                            <hr className="my-1 border-gray-600" />
                            {tenant.estado === 'activo' ? (
                              <button
                                onClick={() => handleCambiarEstado(tenant.id, 'suspendido')}
                                className="w-full px-4 py-2 text-left text-sm text-yellow-400 hover:bg-gray-600 flex items-center gap-2"
                              >
                                <PowerOff size={16} />
                                Suspender
                              </button>
                            ) : (
                              <button
                                onClick={() => handleCambiarEstado(tenant.id, 'activo')}
                                className="w-full px-4 py-2 text-left text-sm text-green-400 hover:bg-gray-600 flex items-center gap-2"
                              >
                                <Power size={16} />
                                Activar
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {data?.items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      No se encontraron tenants
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-700 flex items-center justify-between">
            <p className="text-sm text-gray-400">
              Mostrando {(pageNumber - 1) * pageSize + 1} a {Math.min(pageNumber * pageSize, data.totalCount)} de {data.totalCount}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                disabled={pageNumber === 1}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-gray-400 text-sm">
                {pageNumber} / {data.totalPages}
              </span>
              <button
                onClick={() => setPageNumber((p) => Math.min(data.totalPages, p + 1))}
                disabled={pageNumber === data.totalPages}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Click outside to close menu */}
      {actionMenuId && (
        <div className="fixed inset-0 z-0" onClick={() => setActionMenuId(null)} />
      )}
    </div>
  );
}
