import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Clock,
  CheckCircle,
  XCircle,
  Truck,
  Package,
  User,
  Calendar,
  FileText,
  Phone,
  MapPin,
  Printer,
  ChevronRight,
} from 'lucide-react';
import { pedidoService } from '@/services/pedidoService';
import { queryKeys } from '@/lib/queryClient';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

const ESTADOS_PEDIDO = [
  { valor: 'pendiente', nombre: 'Pendiente', icono: Clock, color: 'bg-amber-100 text-amber-700', borderColor: 'border-amber-300' },
  { valor: 'confirmado', nombre: 'Confirmado', icono: CheckCircle, color: 'bg-blue-100 text-blue-700', borderColor: 'border-blue-300' },
  { valor: 'en_preparacion', nombre: 'Preparando', icono: Package, color: 'bg-purple-100 text-purple-700', borderColor: 'border-purple-300' },
  { valor: 'enviado', nombre: 'Enviado', icono: Truck, color: 'bg-indigo-100 text-indigo-700', borderColor: 'border-indigo-300' },
  { valor: 'entregado', nombre: 'Entregado', icono: CheckCircle, color: 'bg-emerald-100 text-emerald-700', borderColor: 'border-emerald-300' },
  { valor: 'cancelado', nombre: 'Cancelado', icono: XCircle, color: 'bg-red-100 text-red-700', borderColor: 'border-red-300' },
];

const FLUJO_ESTADOS = ['pendiente', 'confirmado', 'en_preparacion', 'enviado', 'entregado'];

export function PedidoDetallePage() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const { data: pedido, isLoading } = useQuery({
    queryKey: queryKeys.pedido(Number(id)),
    queryFn: () => pedidoService.obtenerPorId(Number(id)),
    enabled: Boolean(id),
  });

  const cambiarEstadoMutation = useMutation({
    mutationFn: ({ estado }: { estado: string }) =>
      pedidoService.cambiarEstado(Number(id), estado),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.pedidos });
      await queryClient.invalidateQueries({ queryKey: queryKeys.pedido(Number(id)) });
      notificar.exito('Estado actualizado');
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
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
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

  const getSiguienteEstado = () => {
    if (!pedido) return null;
    const idx = FLUJO_ESTADOS.indexOf(pedido.estado);
    if (idx === -1 || idx === FLUJO_ESTADOS.length - 1) return null;
    return FLUJO_ESTADOS[idx + 1];
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!pedido) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <Package size={48} className="mb-4 opacity-50" />
        <p className="text-lg font-medium">Pedido no encontrado</p>
        <Link to="/pedidos" className="text-blue-600 hover:underline mt-2">
          Volver a pedidos
        </Link>
      </div>
    );
  }

  const estadoConfig = getEstadoConfig(pedido.estado);
  const EstadoIcono = estadoConfig.icono;
  const siguienteEstado = getSiguienteEstado();
  const siguienteEstadoConfig = siguienteEstado ? getEstadoConfig(siguienteEstado) : null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Link
            to="/pedidos"
            className="mt-1 p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">
                {pedido.numeroPedido}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${estadoConfig.color}`}
              >
                <EstadoIcono size={16} />
                {estadoConfig.nombre}
              </span>
            </div>
            <p className="text-gray-500 mt-1 capitalize">{formatDate(pedido.fechaPedido)}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button className="p-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
            <Printer size={20} />
          </button>
          {siguienteEstado && pedido.estado !== 'cancelado' && (
            <button
              onClick={() => cambiarEstadoMutation.mutate({ estado: siguienteEstado })}
              disabled={cambiarEstadoMutation.isPending}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-colors ${siguienteEstadoConfig?.color} ${siguienteEstadoConfig?.borderColor} border-2 hover:opacity-80 disabled:opacity-50`}
            >
              {(() => {
                const Icono = siguienteEstadoConfig?.icono || CheckCircle;
                return <Icono size={18} />;
              })()}
              Marcar como {siguienteEstadoConfig?.nombre}
            </button>
          )}
        </div>
      </div>

      {/* Timeline de estado */}
      {pedido.estado !== 'cancelado' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between relative">
            {/* Linea de fondo */}
            <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-200"></div>

            {FLUJO_ESTADOS.map((estado, idx) => {
              const config = getEstadoConfig(estado);
              const Icono = config.icono;
              const estadoIdx = FLUJO_ESTADOS.indexOf(pedido.estado);
              const isCompleted = idx <= estadoIdx;
              const isCurrent = idx === estadoIdx;

              return (
                <div key={estado} className="flex flex-col items-center relative z-10">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                      isCompleted
                        ? `${config.color} ${config.borderColor}`
                        : 'bg-white border-gray-200 text-gray-400'
                    } ${isCurrent ? 'ring-4 ring-blue-100' : ''}`}
                  >
                    <Icono size={18} />
                  </div>
                  <span
                    className={`mt-2 text-xs font-medium ${
                      isCompleted ? 'text-gray-900' : 'text-gray-400'
                    }`}
                  >
                    {config.nombre}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Informacion principal */}
        <div className="lg:col-span-2 space-y-6">
          {/* Items del pedido */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Productos</h2>
              <span className="text-sm text-gray-500">{pedido.detalles.length} items</span>
            </div>
            <div className="divide-y divide-gray-50">
              {pedido.detalles.map((detalle, idx) => (
                <div key={detalle.id} className="px-6 py-4 flex items-center gap-4 hover:bg-gray-50/50 transition-colors">
                  <div className="flex items-center justify-center h-10 w-10 bg-gray-100 rounded-lg text-sm font-medium text-gray-500">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900">{detalle.productoNombre}</p>
                    <p className="text-sm text-gray-500">{detalle.productoCodigo}</p>
                  </div>
                  <div className="text-center px-4">
                    <p className="text-sm text-gray-500">Cantidad</p>
                    <p className="font-semibold text-gray-900">{detalle.cantidad}</p>
                  </div>
                  <div className="text-right min-w-[100px]">
                    <p className="text-sm text-gray-500">{formatCurrency(detalle.precioUnitario)}</p>
                    <p className="font-semibold text-gray-900">
                      {formatCurrency(detalle.subtotal)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Totales */}
            <div className="px-6 py-5 bg-gray-50 border-t border-gray-100">
              <div className="space-y-2 max-w-xs ml-auto">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="text-gray-900 font-medium">{formatCurrency(pedido.subtotal)}</span>
                </div>
                {pedido.descuento > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Descuento</span>
                    <span className="text-emerald-600 font-medium">-{formatCurrency(pedido.descuento)}</span>
                  </div>
                )}
                {pedido.iva > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">IVA</span>
                    <span className="text-gray-900 font-medium">{formatCurrency(pedido.iva)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-3 border-t border-gray-200">
                  <span className="text-lg font-semibold text-gray-900">Total</span>
                  <span className="text-xl font-bold text-gray-900">
                    {formatCurrency(pedido.total)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Notas */}
          {pedido.notas && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-3">
                <FileText size={18} className="text-gray-400" />
                <h2 className="font-semibold text-gray-900">Notas</h2>
              </div>
              <p className="text-gray-600 whitespace-pre-wrap bg-gray-50 rounded-lg p-4">{pedido.notas}</p>
            </div>
          )}
        </div>

        {/* Panel lateral */}
        <div className="space-y-6">
          {/* Cliente */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <User size={18} className="text-gray-400" />
              <h2 className="font-semibold text-gray-900">Cliente</h2>
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-600 font-semibold text-lg">
                  {(pedido.clienteNombre || 'C')[0].toUpperCase()}
                </span>
              </div>
              <div>
                <p className="font-medium text-gray-900">
                  {pedido.clienteNombre || 'Cliente General'}
                </p>
                {pedido.clienteTelefono && (
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <Phone size={12} />
                    {pedido.clienteTelefono}
                  </p>
                )}
              </div>
            </div>
            {pedido.direccionEntrega && (
              <div className="pt-4 border-t border-gray-100">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Direccion de entrega</p>
                <div className="flex items-start gap-2 text-gray-600">
                  <MapPin size={16} className="mt-0.5 flex-shrink-0" />
                  <p className="text-sm">{pedido.direccionEntrega}</p>
                </div>
              </div>
            )}
            {pedido.clienteId && (
              <Link
                to={`/clientes/${pedido.clienteId}`}
                className="mt-4 flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors"
              >
                Ver perfil del cliente
                <ChevronRight size={16} />
              </Link>
            )}
          </div>

          {/* Vendedor */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <User size={18} className="text-gray-400" />
              <h2 className="font-semibold text-gray-900">Vendedor</h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center">
                <span className="text-gray-600 font-medium">
                  {(pedido.vendedorNombre || 'V')[0].toUpperCase()}
                </span>
              </div>
              <p className="font-medium text-gray-900">{pedido.vendedorNombre || 'Sin asignar'}</p>
            </div>
          </div>

          {/* Fechas */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar size={18} className="text-gray-400" />
              <h2 className="font-semibold text-gray-900">Fechas</h2>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Creado</p>
                <p className="text-gray-900 capitalize">{formatDate(pedido.fechaPedido)}</p>
              </div>
              {pedido.fechaEntrega && (
                <div className="pt-3 border-t border-gray-100">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Entregado</p>
                  <p className="text-gray-900 capitalize">{formatDate(pedido.fechaEntrega)}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
