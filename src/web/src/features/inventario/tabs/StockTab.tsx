import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Package,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { inventarioService } from '@/services/inventarioService';
import { queryKeys } from '@/lib/queryClient';

type EstadoStock = 'todos' | 'ok' | 'bajo' | 'agotado';

export function StockTab() {
  const [pagina, setPagina] = useState(1);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<EstadoStock>('todos');
  const tamanoPagina = 15;

  // Query unico con filtros server-side y contadores incluidos
  const { data, isLoading } = useQuery({
    queryKey: [...queryKeys.stock, pagina, busqueda, filtroEstado],
    queryFn: () =>
      inventarioService.obtenerStock({
        pagina,
        tamanoPagina,
        busqueda: busqueda || undefined,
        estadoStock: filtroEstado === 'todos' ? undefined : filtroEstado,
      }),
  });

  const items = data?.items || [];
  const totalCount = data?.totalCount || 0;
  const totalPaginas = data?.totalPages || 1;
  const contadores = data?.contadores || {
    totalProductos: 0,
    productosOk: 0,
    productosBajo: 0,
    productosAgotados: 0,
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(value);

  const handleBusqueda = (valor: string) => {
    setBusqueda(valor);
    setPagina(1);
  };

  const handleFiltroEstado = (estado: EstadoStock) => {
    setFiltroEstado(estado);
    setPagina(1);
  };

  return (
    <div className="space-y-6">
      {/* Cards de resumen */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => handleFiltroEstado('todos')}
          className={`p-4 rounded-xl border transition-colors ${
            filtroEstado === 'todos'
              ? 'bg-blue-50 border-blue-200'
              : 'bg-white border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Package size={20} className="text-blue-600" />
            </div>
            <div className="text-left">
              <p className="text-2xl font-bold text-gray-900">{contadores.totalProductos}</p>
              <p className="text-sm text-gray-600">Total productos</p>
            </div>
          </div>
        </button>

        <button
          onClick={() => handleFiltroEstado('ok')}
          className={`p-4 rounded-xl border transition-colors ${
            filtroEstado === 'ok'
              ? 'bg-green-50 border-green-200'
              : 'bg-white border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle size={20} className="text-green-600" />
            </div>
            <div className="text-left">
              <p className="text-2xl font-bold text-gray-900">{contadores.productosOk}</p>
              <p className="text-sm text-gray-600">Stock OK</p>
            </div>
          </div>
        </button>

        <button
          onClick={() => handleFiltroEstado('bajo')}
          className={`p-4 rounded-xl border transition-colors ${
            filtroEstado === 'bajo'
              ? 'bg-yellow-50 border-yellow-200'
              : 'bg-white border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <AlertTriangle size={20} className="text-yellow-600" />
            </div>
            <div className="text-left">
              <p className="text-2xl font-bold text-gray-900">{contadores.productosBajo}</p>
              <p className="text-sm text-gray-600">Stock bajo</p>
            </div>
          </div>
        </button>

        <button
          onClick={() => handleFiltroEstado('agotado')}
          className={`p-4 rounded-xl border transition-colors ${
            filtroEstado === 'agotado'
              ? 'bg-red-50 border-red-200'
              : 'bg-white border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <XCircle size={20} className="text-red-600" />
            </div>
            <div className="text-left">
              <p className="text-2xl font-bold text-gray-900">{contadores.productosAgotados}</p>
              <p className="text-sm text-gray-600">Agotados</p>
            </div>
          </div>
        </button>
      </div>

      {/* Buscador */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex items-center gap-2">
          <Search size={20} className="text-gray-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => handleBusqueda(e.target.value)}
            placeholder="Buscar por nombre o codigo..."
            className="flex-1 border-none outline-none text-sm"
          />
        </div>
      </div>

      {/* Tabla de productos */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <Package size={48} className="mb-4 opacity-50" />
            <p>No se encontraron productos</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Producto
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Codigo
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Categoria
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-gray-600">
                      Stock
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-gray-600">
                      Minimo
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-gray-600">
                      Costo
                    </th>
                    <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">
                      Estado
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {items.map((producto) => (
                    <tr key={producto.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {producto.imagenUrl ? (
                            <img
                              src={producto.imagenUrl}
                              alt={producto.nombre}
                              className="w-10 h-10 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                              <Package size={20} className="text-gray-400" />
                            </div>
                          )}
                          <span className="font-medium text-gray-900">{producto.nombre}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{producto.codigo}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{producto.categoriaNombre}</td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`font-medium ${
                            producto.estadoStock === 'agotado'
                              ? 'text-red-600'
                              : producto.estadoStock === 'bajo'
                              ? 'text-yellow-600'
                              : 'text-gray-900'
                          }`}
                        >
                          {producto.stockActual}
                        </span>
                        <span className="text-gray-500 text-sm ml-1">{producto.unidadMedida}</span>
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-600">
                        {producto.stockMinimo}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-600">
                        {formatCurrency(producto.precioCosto)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {producto.estadoStock === 'ok' && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                            <CheckCircle size={14} />
                            OK
                          </span>
                        )}
                        {producto.estadoStock === 'bajo' && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">
                            <AlertTriangle size={14} />
                            Bajo
                          </span>
                        )}
                        {producto.estadoStock === 'agotado' && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                            <XCircle size={14} />
                            Agotado
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginacion */}
            {totalPaginas > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  Mostrando {(pagina - 1) * tamanoPagina + 1} -{' '}
                  {Math.min(pagina * tamanoPagina, totalCount)} de {totalCount}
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
                    Pagina {pagina} de {totalPaginas}
                  </span>
                  <button
                    onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                    disabled={pagina === totalPaginas}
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
    </div>
  );
}
