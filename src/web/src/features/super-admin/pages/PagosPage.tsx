import { useEffect, useState, useCallback } from 'react';
import {
  DollarSign,
  Search,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Filter,
  AlertCircle,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { superAdminPagosApi } from '../services/superAdminApi';
import type { PagoListDto, PagoResumenDto, PaginacionResultado } from '../types';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  }).format(value);
}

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
    exitoso: 'bg-green-900/30 text-green-400 border-green-700',
    pendiente: 'bg-yellow-900/30 text-yellow-400 border-yellow-700',
    fallido: 'bg-red-900/30 text-red-400 border-red-700',
    reembolsado: 'bg-blue-900/30 text-blue-400 border-blue-700',
  };
  return clases[estado.toLowerCase()] || 'bg-gray-700 text-gray-400 border-gray-600';
}

export function PagosPage() {
  const [data, setData] = useState<PaginacionResultado<PagoListDto> | null>(null);
  const [resumen, setResumen] = useState<PagoResumenDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const pageSize = 10;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [pagosData, resumenData] = await Promise.all([
        superAdminPagosApi.obtenerTodos({
          pageNumber,
          pageSize,
          estado: estadoFiltro || undefined,
          fechaDesde: fechaDesde || undefined,
          fechaHasta: fechaHasta || undefined,
        }),
        superAdminPagosApi.obtenerResumen({
          fechaDesde: fechaDesde || undefined,
          fechaHasta: fechaHasta || undefined,
        }),
      ]);
      setData(pagosData);
      setResumen(resumenData);
    } catch {
      setError('Error al cargar pagos');
    } finally {
      setLoading(false);
    }
  }, [pageNumber, estadoFiltro, fechaDesde, fechaHasta]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Pagos</h1>
          <p className="text-gray-400">Historial de transacciones y reportes</p>
        </div>
        <button
          onClick={loadData}
          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          title="Actualizar"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {/* Summary Cards */}
      {resumen && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div className="p-3 bg-green-600/20 rounded-lg">
                <DollarSign size={24} className="text-green-400" />
              </div>
              <TrendingUp size={20} className="text-green-400" />
            </div>
            <p className="text-gray-400 text-sm mt-4">MRR</p>
            <p className="text-2xl font-bold text-white">{formatCurrency(resumen.mrr)}</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="p-3 bg-blue-600/20 rounded-lg w-fit">
              <DollarSign size={24} className="text-blue-400" />
            </div>
            <p className="text-gray-400 text-sm mt-4">Total Recaudado</p>
            <p className="text-2xl font-bold text-white">{formatCurrency(resumen.totalRecaudado)}</p>
            <p className="text-sm text-gray-500">{resumen.cantidadPagosExitosos} pagos exitosos</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="p-3 bg-yellow-600/20 rounded-lg w-fit">
              <DollarSign size={24} className="text-yellow-400" />
            </div>
            <p className="text-gray-400 text-sm mt-4">Pendiente</p>
            <p className="text-2xl font-bold text-white">{formatCurrency(resumen.totalPendiente)}</p>
            <p className="text-sm text-gray-500">{resumen.cantidadPagosPendientes} pendientes</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="p-3 bg-red-600/20 rounded-lg w-fit">
              <DollarSign size={24} className="text-red-400" />
            </div>
            <p className="text-gray-400 text-sm mt-4">Fallidos</p>
            <p className="text-2xl font-bold text-white">{resumen.cantidadPagosFallidos}</p>
            <p className="text-sm text-gray-500">transacciones</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-gray-500" />
            <select
              value={estadoFiltro}
              onChange={(e) => {
                setEstadoFiltro(e.target.value);
                setPageNumber(1);
              }}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Todos los estados</option>
              <option value="exitoso">Exitoso</option>
              <option value="pendiente">Pendiente</option>
              <option value="fallido">Fallido</option>
              <option value="reembolsado">Reembolsado</option>
            </select>
          </div>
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
                    Tenant
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Plan
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">
                    Monto
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Metodo
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Estado
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">
                    Fecha Pago
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {data?.items.map((pago) => (
                  <tr key={pago.id} className="hover:bg-gray-700/50 transition-colors">
                    <td className="px-4 py-4">
                      <p className="text-white">{pago.tenantNombre}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-gray-400">{pago.planNombre}</span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <span className="text-white font-medium">{formatCurrency(pago.monto)}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-gray-400">{pago.metodoPago || '-'}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getEstadoBadge(pago.estado)}`}>
                        {pago.estado}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-gray-400 text-sm">{formatDate(pago.fechaPago)}</span>
                    </td>
                  </tr>
                ))}
                {data?.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      No se encontraron pagos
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
