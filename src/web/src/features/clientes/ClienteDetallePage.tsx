import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  User,
  Building,
  Mail,
  Phone,
  MapPin,
  Calendar,
  ShoppingCart,
  Clock,
  Package,
  Edit,
} from 'lucide-react';
import { clienteService } from '@/services/clienteService';
import { pedidoService } from '@/services/pedidoService';
import { queryKeys } from '@/lib/queryClient';

const ESTADOS_PEDIDO: Record<string, { nombre: string; color: string }> = {
  pendiente: { nombre: 'Pendiente', color: 'bg-yellow-100 text-yellow-700' },
  confirmado: { nombre: 'Confirmado', color: 'bg-blue-100 text-blue-700' },
  en_preparacion: { nombre: 'En Preparacion', color: 'bg-purple-100 text-purple-700' },
  enviado: { nombre: 'Enviado', color: 'bg-indigo-100 text-indigo-700' },
  entregado: { nombre: 'Entregado', color: 'bg-green-100 text-green-700' },
  cancelado: { nombre: 'Cancelado', color: 'bg-red-100 text-red-700' },
};

export function ClienteDetallePage() {
  const { id } = useParams();

  // Query para datos del cliente
  const { data: cliente, isLoading: cargandoCliente } = useQuery({
    queryKey: queryKeys.cliente(Number(id)),
    queryFn: () => clienteService.obtenerPorId(Number(id)),
    enabled: Boolean(id),
  });

  // Query para pedidos del cliente
  const { data: pedidosData, isLoading: cargandoPedidos } = useQuery({
    queryKey: [...queryKeys.pedidos, 'cliente', id],
    queryFn: () => pedidoService.obtenerTodos({ clienteId: Number(id), tamanoPagina: 50 }),
    enabled: Boolean(id),
  });

  const pedidos = pedidosData?.items || [];

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('es-CO', {
      day: '2-digit',
      month: 'short',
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

  // Calcular estadisticas
  const estadisticas = {
    totalPedidos: pedidos.length,
    totalComprado: pedidos
      .filter((p) => p.estado !== 'cancelado')
      .reduce((sum, p) => sum + p.total, 0),
    pedidosPendientes: pedidos.filter((p) =>
      ['pendiente', 'confirmado', 'en_preparacion'].includes(p.estado)
    ).length,
  };

  if (cargandoCliente) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!cliente) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <User size={48} className="mb-4 opacity-50" />
        <p>Cliente no encontrado</p>
        <Link to="/clientes" className="text-blue-600 hover:underline mt-2">
          Volver a clientes
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/clientes"
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <div
              className={`h-12 w-12 rounded-full flex items-center justify-center ${
                cliente.tipoCliente === 'empresa'
                  ? 'bg-purple-100 text-purple-600'
                  : 'bg-blue-100 text-blue-600'
              }`}
            >
              {cliente.tipoCliente === 'empresa' ? <Building size={24} /> : <User size={24} />}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{cliente.nombre}</h1>
              <p className="text-gray-600">
                {cliente.tipoCliente === 'empresa' ? 'Empresa' : 'Persona Natural'}
                {cliente.documento && ` - ${cliente.tipoDocumento}: ${cliente.documento}`}
              </p>
            </div>
          </div>
        </div>
        <Link
          to={`/clientes/${cliente.id}`}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Edit size={18} />
          Editar
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel izquierdo - Informacion del cliente */}
        <div className="space-y-6">
          {/* Datos de contacto */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Contacto</h2>
            <div className="space-y-3">
              {cliente.email && (
                <div className="flex items-center gap-3 text-gray-600">
                  <Mail size={18} className="text-gray-400" />
                  <a href={`mailto:${cliente.email}`} className="hover:text-blue-600">
                    {cliente.email}
                  </a>
                </div>
              )}
              {cliente.telefono && (
                <div className="flex items-center gap-3 text-gray-600">
                  <Phone size={18} className="text-gray-400" />
                  <a href={`tel:${cliente.telefono}`} className="hover:text-blue-600">
                    {cliente.telefono}
                  </a>
                </div>
              )}
              {cliente.direccion && (
                <div className="flex items-start gap-3 text-gray-600">
                  <MapPin size={18} className="text-gray-400 mt-0.5" />
                  <p>{cliente.direccion}</p>
                </div>
              )}
              {!cliente.email && !cliente.telefono && !cliente.direccion && (
                <p className="text-gray-400 text-sm">Sin informacion de contacto</p>
              )}
            </div>
          </div>

          {/* Estadisticas */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Resumen</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-gray-600">
                  <ShoppingCart size={18} className="text-gray-400" />
                  <span>Total pedidos</span>
                </div>
                <span className="font-semibold text-gray-900">{estadisticas.totalPedidos}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock size={18} className="text-gray-400" />
                  <span>Pendientes</span>
                </div>
                <span className="font-semibold text-yellow-600">{estadisticas.pedidosPendientes}</span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                <span className="text-gray-600">Total comprado</span>
                <span className="font-bold text-gray-900">{formatCurrency(estadisticas.totalComprado)}</span>
              </div>
            </div>
          </div>

          {/* Fecha de registro */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-2 text-gray-600">
              <Calendar size={18} className="text-gray-400" />
              <span>Cliente desde {formatDate(cliente.fechaCreacion)}</span>
            </div>
            {cliente.ultimaCompra && (
              <div className="flex items-center gap-2 text-gray-600 mt-2">
                <Clock size={18} className="text-gray-400" />
                <span>Ultima compra: {formatDate(cliente.ultimaCompra)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Panel derecho - Historial de pedidos */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Historial de Pedidos</h2>
              <Link
                to={`/pedidos/nuevo?clienteId=${cliente.id}`}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                + Nuevo pedido
              </Link>
            </div>

            {cargandoPedidos ? (
              <div className="flex items-center justify-center h-48">
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-600"></div>
              </div>
            ) : pedidos.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-gray-500">
                <Package size={40} className="mb-3 opacity-50" />
                <p>Este cliente no tiene pedidos</p>
                <Link
                  to={`/pedidos/nuevo?clienteId=${cliente.id}`}
                  className="text-blue-600 hover:underline mt-2 text-sm"
                >
                  Crear primer pedido
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {pedidos.map((pedido) => {
                  const estado = ESTADOS_PEDIDO[pedido.estado] || ESTADOS_PEDIDO.pendiente;
                  return (
                    <Link
                      key={pedido.id}
                      to={`/pedidos/${pedido.id}`}
                      className="block px-6 py-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <span className="font-medium text-gray-900">{pedido.numeroPedido}</span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${estado.color}`}>
                            {estado.nombre}
                          </span>
                        </div>
                        <span className="font-semibold text-gray-900">
                          {formatCurrency(pedido.total)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <span>{pedido.cantidadItems} productos</span>
                        <span>{formatDateTime(pedido.fechaPedido)}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
