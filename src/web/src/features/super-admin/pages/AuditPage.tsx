import { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  Search,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Filter,
  AlertCircle,
  RefreshCw,
  Eye,
  X,
} from 'lucide-react';
import { superAdminAuditApi } from '../services/superAdminApi';
import type { AuditLogDto, PaginacionResultado } from '../types';

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getAccionBadge(accion: string) {
  const clases: Record<string, string> = {
    INSERT: 'bg-green-900/30 text-green-400 border-green-700',
    UPDATE: 'bg-blue-900/30 text-blue-400 border-blue-700',
    DELETE: 'bg-red-900/30 text-red-400 border-red-700',
    LOGIN: 'bg-purple-900/30 text-purple-400 border-purple-700',
    LOGOUT: 'bg-gray-700 text-gray-400 border-gray-600',
  };
  return clases[accion.toUpperCase()] || 'bg-gray-700 text-gray-400 border-gray-600';
}

export function AuditPage() {
  const [data, setData] = useState<PaginacionResultado<AuditLogDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [tabla, setTabla] = useState('');
  const [accion, setAccion] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLogDto | null>(null);
  const pageSize = 15;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await superAdminAuditApi.obtenerTodos({
        pageNumber,
        pageSize,
        tabla: tabla || undefined,
        accion: accion || undefined,
        fechaDesde: fechaDesde || undefined,
        fechaHasta: fechaHasta || undefined,
      });
      setData(result);
    } catch {
      setError('Error al cargar logs de auditoria');
    } finally {
      setLoading(false);
    }
  }, [pageNumber, tabla, accion, fechaDesde, fechaHasta]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <FileText className="text-purple-400" />
            Auditoria
          </h1>
          <p className="text-gray-400">Registro de actividad del sistema</p>
        </div>
        <button
          onClick={loadData}
          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          title="Actualizar"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {/* Filters */}
      <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-gray-500" />
            <select
              value={tabla}
              onChange={(e) => {
                setTabla(e.target.value);
                setPageNumber(1);
              }}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Todas las tablas</option>
              <option value="Tenants">Tenants</option>
              <option value="Usuarios">Usuarios</option>
              <option value="Productos">Productos</option>
              <option value="Pedidos">Pedidos</option>
              <option value="Pagos">Pagos</option>
              <option value="Suscripciones">Suscripciones</option>
            </select>
          </div>
          <select
            value={accion}
            onChange={(e) => {
              setAccion(e.target.value);
              setPageNumber(1);
            }}
            className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="">Todas las acciones</option>
            <option value="INSERT">INSERT</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
            <option value="LOGIN">LOGIN</option>
            <option value="LOGOUT">LOGOUT</option>
          </select>
          <div className="flex items-center gap-2">
            <Calendar size={18} className="text-gray-500" />
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => {
                setFechaDesde(e.target.value);
                setPageNumber(1);
              }}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <span className="text-gray-500">-</span>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => {
                setFechaHasta(e.target.value);
                setPageNumber(1);
              }}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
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
                    Fecha
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Tabla
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Accion
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Usuario
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Tenant
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    IP
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">
                    Detalle
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {data?.items.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-700/50 transition-colors">
                    <td className="px-4 py-3">
                      <span className="text-gray-400 text-sm">{formatDate(log.fecha)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-white">{log.tabla}</span>
                      {log.registroId && (
                        <span className="text-gray-500 text-sm ml-1">#{log.registroId}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getAccionBadge(log.accion)}`}>
                        {log.accion}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-white">{log.usuarioNombre || '-'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-gray-400">{log.tenantNombre || '-'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-gray-500 text-sm font-mono">{log.ip || '-'}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {(log.valoresAnteriores || log.valoresNuevos) && (
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="p-2 text-gray-400 hover:text-purple-400 hover:bg-gray-700 rounded-lg transition-colors"
                          title="Ver detalle"
                        >
                          <Eye size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {data?.items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      No se encontraron registros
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

      {/* Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-xl border border-gray-700 max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <h3 className="text-lg font-medium text-white">Detalle del Registro</h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[60vh] space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 uppercase">Tabla</p>
                  <p className="text-white">{selectedLog.tabla}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Accion</p>
                  <p className="text-white">{selectedLog.accion}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Fecha</p>
                  <p className="text-white">{formatDate(selectedLog.fecha)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Usuario</p>
                  <p className="text-white">{selectedLog.usuarioNombre || '-'}</p>
                </div>
              </div>

              {selectedLog.valoresAnteriores && (
                <div>
                  <p className="text-xs text-gray-500 uppercase mb-2">Valores Anteriores</p>
                  <pre className="bg-gray-900 rounded-lg p-3 text-sm text-gray-300 overflow-x-auto">
                    {JSON.stringify(JSON.parse(selectedLog.valoresAnteriores), null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.valoresNuevos && (
                <div>
                  <p className="text-xs text-gray-500 uppercase mb-2">Valores Nuevos</p>
                  <pre className="bg-gray-900 rounded-lg p-3 text-sm text-gray-300 overflow-x-auto">
                    {JSON.stringify(JSON.parse(selectedLog.valoresNuevos), null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
