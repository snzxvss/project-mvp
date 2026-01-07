import { useEffect, useState, useCallback } from 'react';
import {
  MessageCircle,
  Search,
  ChevronLeft,
  ChevronRight,
  Phone,
  Wifi,
  WifiOff,
  AlertCircle,
  RefreshCw,
  Power,
  RotateCw,
} from 'lucide-react';
import { superAdminWhatsAppApi } from '../services/superAdminApi';
import type { WhatsAppSesionDto, WhatsAppEstadisticasDto, PaginacionResultado } from '../types';

function formatDate(dateString?: string): string {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleString('es-CO', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getEstadoBadge(estado: string) {
  const clases: Record<string, string> = {
    conectado: 'bg-green-900/30 text-green-400 border-green-700',
    desconectado: 'bg-gray-700 text-gray-400 border-gray-600',
    pendiente: 'bg-yellow-900/30 text-yellow-400 border-yellow-700',
    error: 'bg-red-900/30 text-red-400 border-red-700',
  };
  return clases[estado.toLowerCase()] || 'bg-gray-700 text-gray-400 border-gray-600';
}

export function WhatsAppPage() {
  const [data, setData] = useState<PaginacionResultado<WhatsAppSesionDto> | null>(null);
  const [stats, setStats] = useState<WhatsAppEstadisticasDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const pageSize = 10;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sesiones, estadisticas] = await Promise.all([
        superAdminWhatsAppApi.obtenerSesiones({
          pageNumber,
          pageSize,
          estado: estadoFiltro || undefined,
        }),
        superAdminWhatsAppApi.obtenerEstadisticas(),
      ]);
      setData(sesiones);
      setStats(estadisticas);
    } catch {
      setError('Error al cargar sesiones');
    } finally {
      setLoading(false);
    }
  }, [pageNumber, estadoFiltro]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDesconectar = async (id: number) => {
    if (!confirm('¿Desconectar esta sesion?')) return;
    try {
      await superAdminWhatsAppApi.desconectar(id);
      loadData();
    } catch {
      alert('Error al desconectar sesion');
    }
  };

  const handleRotarProxy = async (id: number) => {
    if (!confirm('¿Rotar proxy de esta sesion?')) return;
    try {
      await superAdminWhatsAppApi.rotarProxy(id);
      loadData();
    } catch {
      alert('Error al rotar proxy');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <MessageCircle className="text-green-400" />
            WhatsApp
          </h1>
          <p className="text-gray-400">Gestion de sesiones y estadisticas</p>
        </div>
        <button
          onClick={loadData}
          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          title="Actualizar"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-green-600/20 rounded-lg">
                <Wifi size={24} className="text-green-400" />
              </div>
            </div>
            <p className="text-gray-400 text-sm">Sesiones Conectadas</p>
            <p className="text-2xl font-bold text-white">{stats.sesionesConectadas}</p>
            <p className="text-sm text-gray-500">de {stats.totalSesiones} totales</p>
          </div>

          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-gray-600/20 rounded-lg">
                <WifiOff size={24} className="text-gray-400" />
              </div>
            </div>
            <p className="text-gray-400 text-sm">Desconectadas</p>
            <p className="text-2xl font-bold text-white">{stats.sesionesDesconectadas}</p>
          </div>

          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-red-600/20 rounded-lg">
                <AlertCircle size={24} className="text-red-400" />
              </div>
            </div>
            <p className="text-gray-400 text-sm">Con Error</p>
            <p className="text-2xl font-bold text-white">{stats.sesionesConError}</p>
          </div>

          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-purple-600/20 rounded-lg">
                <MessageCircle size={24} className="text-purple-400" />
              </div>
            </div>
            <p className="text-gray-400 text-sm">Mensajes Hoy</p>
            <p className="text-2xl font-bold text-white">{stats.mensajesTotalesHoy}</p>
            <p className="text-sm text-gray-500">{stats.mensajesTotalesMes} este mes</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
        <div className="flex flex-col md:flex-row gap-4">
          <select
            value={estadoFiltro}
            onChange={(e) => {
              setEstadoFiltro(e.target.value);
              setPageNumber(1);
            }}
            className="bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="">Todos los estados</option>
            <option value="conectado">Conectado</option>
            <option value="desconectado">Desconectado</option>
            <option value="pendiente">Pendiente</option>
            <option value="error">Error</option>
          </select>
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Tenant
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Numero
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Estado
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-400 uppercase">
                    Mensajes
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Ultima Conexion
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {data?.items.map((sesion) => (
                  <tr key={sesion.id} className="hover:bg-gray-700/50 transition-colors">
                    <td className="px-4 py-4">
                      <p className="text-white">{sesion.tenantNombre}</p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Phone size={16} className="text-gray-500" />
                        <span className="text-white">{sesion.numero || '-'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getEstadoBadge(sesion.estado)}`}>
                        {sesion.estado}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <div className="text-sm">
                        <span className="text-green-400">{sesion.mensajesEnviados}</span>
                        <span className="text-gray-500"> / </span>
                        <span className="text-blue-400">{sesion.mensajesRecibidos}</span>
                      </div>
                      <p className="text-xs text-gray-500">env / rec</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-gray-400 text-sm">{formatDate(sesion.ultimaConexion)}</span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleRotarProxy(sesion.id)}
                          className="p-2 text-gray-400 hover:text-purple-400 hover:bg-gray-700 rounded-lg transition-colors"
                          title="Rotar Proxy"
                        >
                          <RotateCw size={16} />
                        </button>
                        {sesion.estado === 'conectado' && (
                          <button
                            onClick={() => handleDesconectar(sesion.id)}
                            className="p-2 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded-lg transition-colors"
                            title="Desconectar"
                          >
                            <Power size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {data?.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      No se encontraron sesiones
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
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg disabled:opacity-50"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-gray-400 text-sm">{pageNumber} / {data.totalPages}</span>
              <button
                onClick={() => setPageNumber((p) => Math.min(data.totalPages, p + 1))}
                disabled={pageNumber === data.totalPages}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg disabled:opacity-50"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
