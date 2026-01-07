import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Package,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { productoService } from '@/services/productoService';
import { queryKeys } from '@/lib/queryClient';
import { ProductoDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

export function ProductosPage() {
  const queryClient = useQueryClient();
  const [pagina, setPagina] = useState(1);
  const [busqueda, setBusqueda] = useState('');
  const [productoEliminar, setProductoEliminar] = useState<ProductoDto | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: [...queryKeys.productos, pagina, busqueda],
    queryFn: () => productoService.obtenerTodos({ pagina, tamanoPagina: 10 }),
  });

  const eliminarMutation = useMutation({
    mutationFn: (id: number) => productoService.eliminar(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.productos });
      notificar.exito('Producto eliminado');
      setProductoEliminar(null);
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const handleEliminar = () => {
    if (productoEliminar) {
      eliminarMutation.mutate(productoEliminar.id);
    }
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(value);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Productos</h1>
          <p className="text-gray-600">Gestiona tu inventario de productos</p>
        </div>
        <Link
          to="/productos/nuevo"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          Nuevo Producto
        </Link>
      </div>

      {/* Search and filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex items-center gap-2">
          <Search size={20} className="text-gray-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o codigo..."
            className="flex-1 border-none outline-none text-sm"
          />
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
            <Package size={48} className="mb-4 opacity-50" />
            <p>No hay productos registrados</p>
            <Link to="/productos/nuevo" className="text-blue-600 hover:underline mt-2">
              Crear primer producto
            </Link>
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
                      Categoria
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-gray-600">
                      Stock
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-gray-600">
                      Precio
                    </th>
                    <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">
                      Estado
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-gray-600">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data?.items.map((producto) => (
                    <tr key={producto.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-gray-900">{producto.nombre}</p>
                          <p className="text-sm text-gray-500">{producto.codigo}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{producto.categoriaNombre}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {producto.stockActual <= producto.stockMinimo && (
                            <AlertTriangle size={16} className="text-yellow-500" />
                          )}
                          <span
                            className={
                              producto.stockActual <= producto.stockMinimo
                                ? 'text-red-600 font-medium'
                                : 'text-gray-900'
                            }
                          >
                            {producto.stockActual}
                          </span>
                          <span className="text-gray-500 text-sm">{producto.unidadMedida}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-gray-900">
                        {formatCurrency(producto.precioVenta)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                            producto.estado === 'activo'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {producto.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/productos/${producto.id}`}
                            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit size={18} />
                          </Link>
                          <button
                            onClick={() => setProductoEliminar(producto)}
                            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data && data.totalPaginas > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  Mostrando {(pagina - 1) * 10 + 1} - {Math.min(pagina * 10, data.totalItems)} de{' '}
                  {data.totalItems}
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

      {/* Delete confirmation modal */}
      {productoEliminar && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Eliminar producto</h3>
            <p className="text-gray-600 mb-4">
              Estas seguro de eliminar el producto "{productoEliminar.nombre}"? Esta accion no se
              puede deshacer.
            </p>
            {eliminarMutation.isError && (
              <p className="text-red-600 text-sm mb-4">
                {getErrorMessage(eliminarMutation.error)}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setProductoEliminar(null)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleEliminar}
                disabled={eliminarMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {eliminarMutation.isPending ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
