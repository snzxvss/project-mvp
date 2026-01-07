import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  ArrowUpCircle,
  LogOut,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Package,
  X,
  Filter,
  Calendar,
} from 'lucide-react';
import { movimientoService } from '@/services/movimientoService';
import { productoService } from '@/services/productoService';
import { queryKeys } from '@/lib/queryClient';
import { MovimientoEntradaDto, MovimientoSalidaDto, MovimientoAjusteDto, ProductoDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

type TipoMovimiento = 'Entrada' | 'Salida' | 'Ajuste';

const TIPOS_MOVIMIENTO = [
  { valor: 'Entrada', nombre: 'Entrada', icono: ArrowUpCircle, color: 'text-green-600', bgColor: 'bg-green-600 hover:bg-green-700' },
  { valor: 'Salida', nombre: 'Salida', icono: LogOut, color: 'text-orange-600', bgColor: 'bg-orange-600 hover:bg-orange-700' },
  { valor: 'Ajuste', nombre: 'Ajuste', icono: RefreshCw, color: 'text-blue-600', bgColor: 'bg-blue-600 hover:bg-blue-700' },
];

interface FormData {
  cantidad: number;
  costoUnitario?: number;
  referencia?: string;
  notas?: string;
  nuevoStock?: number;
  motivo?: string;
}

// Obtener primer y ultimo dia del mes actual
const getInicioMes = () => {
  const fecha = new Date();
  return new Date(fecha.getFullYear(), fecha.getMonth(), 1).toISOString().split('T')[0];
};

const getFinMes = () => {
  const fecha = new Date();
  return new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).toISOString().split('T')[0];
};

export function MovimientosTab() {
  const queryClient = useQueryClient();
  const [pagina, setPagina] = useState(1);
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<string>('');
  const [fechaDesde, setFechaDesde] = useState(getInicioMes());
  const [fechaHasta, setFechaHasta] = useState(getFinMes());
  const [modalAbierto, setModalAbierto] = useState(false);
  const [tipoMovimiento, setTipoMovimiento] = useState<TipoMovimiento>('Entrada');

  // Form state
  const [formData, setFormData] = useState<FormData>({
    cantidad: 1,
    notas: '',
  });
  const [productoBusqueda, setProductoBusqueda] = useState('');
  const [productoSeleccionado, setProductoSeleccionado] = useState<ProductoDto | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: [...queryKeys.movimientos, pagina, filtroTipo, fechaDesde, fechaHasta],
    queryFn: () =>
      movimientoService.obtenerTodos({
        pagina,
        tamanoPagina: 15,
        tipoMovimiento: filtroTipo || undefined,
        fechaDesde: fechaDesde || undefined,
        fechaHasta: fechaHasta || undefined,
      }),
  });

  const { data: productosData } = useQuery({
    queryKey: ['productos-busqueda', productoBusqueda],
    queryFn: () => productoService.obtenerTodos({ tamanoPagina: 10 }),
    enabled: modalAbierto,
  });

  const entradaMutation = useMutation({
    mutationFn: (dto: MovimientoEntradaDto) => movimientoService.registrarEntrada(dto),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.movimientos });
      await queryClient.invalidateQueries({ queryKey: queryKeys.productos });
      notificar.exito('Entrada registrada exitosamente');
      cerrarModal();
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const salidaMutation = useMutation({
    mutationFn: (dto: MovimientoSalidaDto) => movimientoService.registrarSalida(dto),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.movimientos });
      await queryClient.invalidateQueries({ queryKey: queryKeys.productos });
      notificar.exito('Salida registrada exitosamente');
      cerrarModal();
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const ajusteMutation = useMutation({
    mutationFn: (dto: MovimientoAjusteDto) => movimientoService.registrarAjuste(dto),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.movimientos });
      await queryClient.invalidateQueries({ queryKey: queryKeys.productos });
      notificar.exito('Ajuste registrado exitosamente');
      cerrarModal();
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const isPending = entradaMutation.isPending || salidaMutation.isPending || ajusteMutation.isPending;
  const mutationError = entradaMutation.error || salidaMutation.error || ajusteMutation.error;

  const abrirModal = (tipo: TipoMovimiento) => {
    setTipoMovimiento(tipo);
    setFormData({
      cantidad: 1,
      notas: '',
      nuevoStock: tipo === 'Ajuste' ? 0 : undefined,
      motivo: tipo === 'Ajuste' ? '' : undefined,
    });
    setProductoSeleccionado(null);
    setProductoBusqueda('');
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setProductoSeleccionado(null);
    setFormData({ cantidad: 1, notas: '' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productoSeleccionado) return;

    if (tipoMovimiento === 'Entrada') {
      entradaMutation.mutate({
        productoId: productoSeleccionado.id,
        cantidad: formData.cantidad,
        costoUnitario: formData.costoUnitario,
        referencia: formData.referencia,
        notas: formData.notas,
      });
    } else if (tipoMovimiento === 'Salida') {
      salidaMutation.mutate({
        productoId: productoSeleccionado.id,
        cantidad: formData.cantidad,
        referencia: formData.referencia,
        notas: formData.notas,
      });
    } else if (tipoMovimiento === 'Ajuste') {
      ajusteMutation.mutate({
        productoId: productoSeleccionado.id,
        nuevoStock: formData.nuevoStock || 0,
        motivo: formData.motivo || '',
        notas: formData.notas,
      });
    }
  };

  const seleccionarProducto = (producto: ProductoDto) => {
    setProductoSeleccionado(producto);
    setProductoBusqueda(producto.nombre);
  };

  const getTipoConfig = (tipo: string) => {
    return TIPOS_MOVIMIENTO.find((t) => t.valor === tipo) || TIPOS_MOVIMIENTO[0];
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const productosFiltrados = productosData?.items.filter(
    (p) =>
      p.nombre.toLowerCase().includes(productoBusqueda.toLowerCase()) ||
      p.codigo.toLowerCase().includes(productoBusqueda.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Botones de accion */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => abrirModal('Entrada')}
          className="inline-flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
        >
          <ArrowUpCircle size={20} />
          Entrada
        </button>
        <button
          onClick={() => abrirModal('Salida')}
          className="inline-flex items-center gap-2 bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors"
        >
          <LogOut size={20} />
          Salida
        </button>
        <button
          onClick={() => abrirModal('Ajuste')}
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <RefreshCw size={20} />
          Ajuste
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Busqueda */}
          <div className="flex-1 flex items-center gap-2">
            <Search size={20} className="text-gray-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por producto..."
              className="flex-1 border-none outline-none text-sm"
            />
          </div>

          {/* Filtro por tipo */}
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-gray-400" />
            <select
              value={filtroTipo}
              onChange={(e) => {
                setFiltroTipo(e.target.value);
                setPagina(1);
              }}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Todos los tipos</option>
              <option value="Entrada">Entradas</option>
              <option value="Salida">Salidas</option>
              <option value="Ajuste">Ajustes</option>
            </select>
          </div>

          {/* Filtro por fechas */}
          <div className="flex items-center gap-2">
            <Calendar size={18} className="text-gray-400" />
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => {
                setFechaDesde(e.target.value);
                setPagina(1);
              }}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <span className="text-gray-400">-</span>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => {
                setFechaHasta(e.target.value);
                setPagina(1);
              }}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
          </div>
        ) : data?.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <Package size={48} className="mb-4 opacity-50" />
            <p>No hay movimientos registrados</p>
            <button
              onClick={() => abrirModal('Entrada')}
              className="text-blue-600 hover:underline mt-2"
            >
              Registrar primer movimiento
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Fecha
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Tipo
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Producto
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-gray-600">
                      Cantidad
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-gray-600">
                      Stock
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Notas
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Usuario
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data?.items.map((mov) => {
                    const tipoConfig = getTipoConfig(mov.tipoMovimiento);
                    const TipoIcono = tipoConfig.icono;
                    return (
                      <tr key={mov.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {formatDate(mov.fechaMovimiento)}
                        </td>
                        <td className="px-4 py-3">
                          <div className={`inline-flex items-center gap-1.5 ${tipoConfig.color}`}>
                            <TipoIcono size={18} />
                            <span className="text-sm font-medium">{mov.tipoMovimiento}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium text-gray-900">{mov.productoNombre}</p>
                            <p className="text-sm text-gray-500">{mov.productoCodigo}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`font-medium ${
                              mov.tipoMovimiento === 'Entrada'
                                ? 'text-green-600'
                                : mov.tipoMovimiento === 'Salida'
                                ? 'text-orange-600'
                                : 'text-blue-600'
                            }`}
                          >
                            {mov.tipoMovimiento === 'Entrada' ? '+' : mov.tipoMovimiento === 'Salida' ? '-' : ''}
                            {mov.cantidad}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="text-sm">
                            <span className="text-gray-400">{mov.stockAnterior}</span>
                            <span className="mx-1">→</span>
                            <span className="font-medium text-gray-900">{mov.stockNuevo}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">
                          {mov.notas || mov.referencia || '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{mov.usuarioNombre || '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data && data.totalPaginas > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  Mostrando {(pagina - 1) * 15 + 1} -{' '}
                  {Math.min(pagina * 15, data.totalItems)} de {data.totalItems}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPagina((p) => Math.max(1, p - 1))}
                    disabled={pagina === 1}
                    className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <span className="text-sm text-gray-600">
                    Pagina {pagina} de {data.totalPaginas}
                  </span>
                  <button
                    onClick={() => setPagina((p) => Math.min(data.totalPaginas, p + 1))}
                    disabled={pagina === data.totalPaginas}
                    className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal Registrar Movimiento */}
      {modalAbierto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Registrar {tipoMovimiento} de Stock
              </h3>
              <button
                onClick={cerrarModal}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Buscar producto */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Producto *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={productoBusqueda}
                    onChange={(e) => {
                      setProductoBusqueda(e.target.value);
                      if (productoSeleccionado) setProductoSeleccionado(null);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Buscar producto por nombre o codigo..."
                  />
                  {productoBusqueda && !productoSeleccionado && productosFiltrados && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-auto">
                      {productosFiltrados.length === 0 ? (
                        <p className="p-3 text-sm text-gray-500">No se encontraron productos</p>
                      ) : (
                        productosFiltrados.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => seleccionarProducto(p)}
                            className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center justify-between"
                          >
                            <div>
                              <p className="font-medium text-gray-900">{p.nombre}</p>
                              <p className="text-sm text-gray-500">{p.codigo}</p>
                            </div>
                            <span className="text-sm text-gray-600">Stock: {p.stockActual}</span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
                {productoSeleccionado && (
                  <div className="mt-2 p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">
                          {productoSeleccionado.nombre}
                        </p>
                        <p className="text-sm text-gray-600">
                          Stock actual: {productoSeleccionado.stockActual}{' '}
                          {productoSeleccionado.unidadMedida}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProductoSeleccionado(null);
                          setProductoBusqueda('');
                        }}
                        className="p-1 text-gray-400 hover:text-gray-600"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Cantidad (para Entrada y Salida) */}
              {(tipoMovimiento === 'Entrada' || tipoMovimiento === 'Salida') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cantidad *
                  </label>
                  <input
                    type="number"
                    value={formData.cantidad}
                    onChange={(e) =>
                      setFormData({ ...formData, cantidad: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    min={0.01}
                    step="0.01"
                    required
                  />
                  {productoSeleccionado && tipoMovimiento === 'Salida' && (
                    <p className="mt-1 text-sm text-gray-500">
                      Stock disponible: {productoSeleccionado.stockActual}
                    </p>
                  )}
                </div>
              )}

              {/* Nuevo Stock (para Ajuste) */}
              {tipoMovimiento === 'Ajuste' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nuevo Stock *
                  </label>
                  <input
                    type="number"
                    value={formData.nuevoStock ?? 0}
                    onChange={(e) =>
                      setFormData({ ...formData, nuevoStock: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    min={0}
                    step="0.01"
                    required
                  />
                  {productoSeleccionado && (
                    <p className="mt-1 text-sm text-gray-500">
                      Stock actual: {productoSeleccionado.stockActual} → Nuevo: {formData.nuevoStock ?? 0}
                    </p>
                  )}
                </div>
              )}

              {/* Costo Unitario (solo para Entrada) */}
              {tipoMovimiento === 'Entrada' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Costo Unitario
                  </label>
                  <input
                    type="number"
                    value={formData.costoUnitario ?? ''}
                    onChange={(e) =>
                      setFormData({ ...formData, costoUnitario: e.target.value ? parseFloat(e.target.value) : undefined })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    min={0}
                    step="0.01"
                    placeholder="Opcional"
                  />
                </div>
              )}

              {/* Motivo (requerido para Ajuste) */}
              {tipoMovimiento === 'Ajuste' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Motivo del Ajuste *
                  </label>
                  <input
                    type="text"
                    value={formData.motivo ?? ''}
                    onChange={(e) => setFormData({ ...formData, motivo: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ej: Inventario fisico, Correccion de error..."
                    required
                  />
                </div>
              )}

              {/* Referencia */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Referencia
                </label>
                <input
                  type="text"
                  value={formData.referencia ?? ''}
                  onChange={(e) => setFormData({ ...formData, referencia: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Ej: Factura #123, Orden de compra..."
                />
              </div>

              {/* Notas */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notas
                </label>
                <textarea
                  value={formData.notas ?? ''}
                  onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Observaciones adicionales..."
                  rows={2}
                />
              </div>

              {mutationError && (
                <p className="text-red-600 text-sm">
                  {getErrorMessage(mutationError)}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={cerrarModal}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending || !productoSeleccionado}
                  className={`px-4 py-2 text-white rounded-lg transition-colors disabled:opacity-50 ${
                    tipoMovimiento === 'Entrada'
                      ? 'bg-green-600 hover:bg-green-700'
                      : tipoMovimiento === 'Salida'
                      ? 'bg-orange-600 hover:bg-orange-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {isPending ? 'Registrando...' : 'Registrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
