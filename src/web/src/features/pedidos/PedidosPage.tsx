import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  Truck,
  Package,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import { pedidoService } from '@/services/pedidoService';
import { queryKeys } from '@/lib/queryClient';
import { PedidoListadoDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

const ESTADOS_PEDIDO = [
  { valor: 'pendiente', nombre: 'Pendiente', icono: Clock, color: 'bg-amber-100 text-amber-700', borderColor: 'border-amber-200' },
  { valor: 'confirmado', nombre: 'Confirmado', icono: CheckCircle, color: 'bg-blue-100 text-blue-700', borderColor: 'border-blue-200' },
  { valor: 'en_preparacion', nombre: 'Preparando', icono: Package, color: 'bg-purple-100 text-purple-700', borderColor: 'border-purple-200' },
  { valor: 'enviado', nombre: 'Enviado', icono: Truck, color: 'bg-indigo-100 text-indigo-700', borderColor: 'border-indigo-200' },
  { valor: 'entregado', nombre: 'Entregado', icono: CheckCircle, color: 'bg-emerald-100 text-emerald-700', borderColor: 'border-emerald-200' },
  { valor: 'cancelado', nombre: 'Cancelado', icono: XCircle, color: 'bg-red-100 text-red-700', borderColor: 'border-red-200' },
];

export function PedidosPage() {
  const queryClient = useQueryClient();
  const [pagina, setPagina] = useState(1);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<string>('');
  const [pedidoCambiarEstado, setPedidoCambiarEstado] = useState<PedidoListadoDto | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: [...queryKeys.pedidos, pagina, filtroEstado, busqueda],
    queryFn: () =>
      pedidoService.obtenerTodos({
        pagina,
        tamanoPagina: 10,
        estado: filtroEstado || undefined,
        numeroPedido: busqueda || undefined,
      }),
  });

  // Query para pedidos pendientes (resumen)
  const { data: pendientes } = useQuery({
    queryKey: [...queryKeys.pedidos, 'pendientes'],
    queryFn: () => pedidoService.obtenerPendientes(),
  });

  const cambiarEstadoMutation = useMutation({
    mutationFn: ({ id, estado }: { id: number; estado: string }) =>
      pedidoService.cambiarEstado(id, estado),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.pedidos });
      const estadoNombre = ESTADOS_PEDIDO.find(e => e.valor === variables.estado)?.nombre || variables.estado;
      notificar.exito(`Pedido actualizado a: ${estadoNombre}`);
      setPedidoCambiarEstado(null);
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const cancelarMutation = useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo?: string }) =>
      pedidoService.cancelar(id, motivo),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.pedidos });
      notificar.exito('Pedido cancelado');
      setPedidoCambiarEstado(null);
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const getEstadoConfig = (estado: string) => {
    return ESTADOS_PEDIDO.find((e) => e.valor === estado) || ESTADOS_PEDIDO[0];
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('es-CO', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(value);

  const getSiguienteEstado = (estadoActual: string): string | null => {
    const flujo = ['pendiente', 'confirmado', 'en_preparacion', 'enviado', 'entregado'];
    const idx = flujo.indexOf(estadoActual);
    if (idx === -1 || idx === flujo.length - 1) return null;
    return flujo[idx + 1];
  };

  // Calcular resumen
  const resumen = {
    pendientes: pendientes?.filter(p => p.estado === 'pendiente').length || 0,
    enProceso: pendientes?.filter(p => ['confirmado', 'en_preparacion', 'enviado'].includes(p.estado)).length || 0,
    totalPendiente: pendientes?.reduce((acc, p) => acc + p.total, 0) || 0,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pedidos</h1>
          <p className="text-gray-500 mt-1">Gestiona y da seguimiento a los pedidos</p>
        </div>
        <Link
          to="/pedidos/nuevo"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition-colors shadow-sm font-medium"
        >
          <Plus size={20} />
          Nuevo Pedido
        </Link>
      </div>

      {/* Resumen Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Pendientes</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{resumen.pendientes}</p>
            </div>
            <div className="h-12 w-12 bg-amber-100 rounded-xl flex items-center justify-center">
              <AlertCircle className="text-amber-600" size={24} />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">En Proceso</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">{resumen.enProceso}</p>
            </div>
            <div className="h-12 w-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <Package className="text-blue-600" size={24} />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Valor Pendiente</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(resumen.totalPendiente)}</p>
            </div>
            <div className="h-12 w-12 bg-emerald-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="text-emerald-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPagina(1);
              }}
              placeholder="Buscar por numero de pedido..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => { setFiltroEstado(''); setPagina(1); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filtroEstado === '' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Todos
            </button>
            {ESTADOS_PEDIDO.slice(0, 4).map((e) => (
              <button
                key={e.valor}
                onClick={() => { setFiltroEstado(e.valor); setPagina(1); }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filtroEstado === e.valor ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {e.nombre}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
          </div>
        ) : data?.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <ShoppingCart size={48} className="mb-4 opacity-50" />
            <p className="text-lg font-medium">No hay pedidos</p>
            <p className="text-sm text-gray-400 mt-1">
              {filtroEstado ? 'No hay pedidos con este estado' : 'Crea tu primer pedido'}
            </p>
            {!filtroEstado && (
              <Link to="/pedidos/nuevo" className="text-blue-600 hover:underline mt-3 text-sm font-medium">
                Crear pedido
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50/50">
                  <tr>
                    <th className="text-left px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Pedido
                    </th>
                    <th className="text-left px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Cliente
                    </th>
                    <th className="text-left px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Fecha
                    </th>
                    <th className="text-center px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Items
                    </th>
                    <th className="text-right px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="text-center px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="text-right px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data?.items.map((pedido) => {
                    const estadoConfig = getEstadoConfig(pedido.estado);
                    const EstadoIcono = estadoConfig.icono;
                    const siguienteEstado = getSiguienteEstado(pedido.estado);
                    return (
                      <tr key={pedido.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-5 py-4">
                          <Link
                            to={`/pedidos/${pedido.id}`}
                            className="font-mono font-semibold text-blue-600 hover:text-blue-700"
                          >
                            {pedido.numeroPedido}
                          </Link>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-gray-900">
                            {pedido.clienteNombre || 'Cliente General'}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-600">
                          {formatDate(pedido.fechaPedido)}
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className="inline-flex items-center justify-center min-w-[28px] h-7 bg-gray-100 text-gray-700 rounded-full text-sm font-medium px-2">
                            {pedido.cantidadItems}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <span className="font-semibold text-gray-900">
                            {formatCurrency(pedido.total)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <button
                            onClick={() => siguienteEstado && setPedidoCambiarEstado(pedido)}
                            disabled={!siguienteEstado || pedido.estado === 'cancelado'}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border ${estadoConfig.color} ${estadoConfig.borderColor} ${
                              siguienteEstado && pedido.estado !== 'cancelado' ? 'cursor-pointer hover:opacity-80 transition-opacity' : 'cursor-default'
                            }`}
                          >
                            <EstadoIcono size={14} />
                            {estadoConfig.nombre}
                          </button>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            to={`/pedidos/${pedido.id}`}
                            className="inline-flex items-center justify-center h-9 w-9 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Eye size={18} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data && data.totalPaginas > 1 && (
              <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100 bg-gray-50/30">
                <p className="text-sm text-gray-500">
                  Mostrando <span className="font-medium text-gray-700">{(pagina - 1) * 10 + 1}</span> a{' '}
                  <span className="font-medium text-gray-700">{Math.min(pagina * 10, data.totalItems)}</span> de{' '}
                  <span className="font-medium text-gray-700">{data.totalItems}</span>
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPagina((p) => Math.max(1, p - 1))}
                    disabled={pagina === 1}
                    className="p-2 text-gray-500 hover:text-gray-700 hover:bg-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <span className="px-3 py-1 text-sm font-medium text-gray-600">
                    {pagina} / {data.totalPaginas}
                  </span>
                  <button
                    onClick={() => setPagina((p) => Math.min(data.totalPaginas, p + 1))}
                    disabled={pagina === data.totalPaginas}
                    className="p-2 text-gray-500 hover:text-gray-700 hover:bg-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal Cambiar Estado */}
      {pedidoCambiarEstado && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">
                Actualizar Estado
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                Pedido <span className="font-mono font-medium text-gray-700">{pedidoCambiarEstado.numeroPedido}</span>
              </p>
            </div>

            <div className="p-6">
              <div className="mb-5">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Estado actual</p>
                <div
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg ${getEstadoConfig(pedidoCambiarEstado.estado).color}`}
                >
                  {(() => {
                    const config = getEstadoConfig(pedidoCambiarEstado.estado);
                    const Icono = config.icono;
                    return <Icono size={16} />;
                  })()}
                  <span className="font-medium">{getEstadoConfig(pedidoCambiarEstado.estado).nombre}</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Cambiar a</p>
                <div className="grid grid-cols-2 gap-2">
                  {ESTADOS_PEDIDO.filter(
                    (e) =>
                      e.valor !== pedidoCambiarEstado.estado &&
                      e.valor !== 'cancelado'
                  ).map((estado) => {
                    const Icono = estado.icono;
                    return (
                      <button
                        key={estado.valor}
                        onClick={() =>
                          cambiarEstadoMutation.mutate({
                            id: pedidoCambiarEstado.id,
                            estado: estado.valor,
                          })
                        }
                        disabled={cambiarEstadoMutation.isPending}
                        className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 ${estado.borderColor} ${estado.color} hover:opacity-80 transition-all disabled:opacity-50`}
                      >
                        <Icono size={18} />
                        <span className="font-medium">{estado.nombre}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {(cambiarEstadoMutation.isError || cancelarMutation.isError) && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-600 text-sm">
                    {getErrorMessage(cambiarEstadoMutation.error || cancelarMutation.error)}
                  </p>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-gray-50 flex justify-between">
              <button
                onClick={() =>
                  cancelarMutation.mutate({
                    id: pedidoCambiarEstado.id,
                  })
                }
                disabled={cancelarMutation.isPending || cambiarEstadoMutation.isPending}
                className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium text-sm"
              >
                Cancelar pedido
              </button>
              <button
                onClick={() => setPedidoCambiarEstado(null)}
                className="px-5 py-2 bg-gray-200 text-gray-700 hover:bg-gray-300 rounded-lg transition-colors font-medium text-sm"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
