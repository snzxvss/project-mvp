import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Users,
  Phone,
  Mail,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Building,
  User,
  Eye,
} from 'lucide-react';
import { clienteService } from '@/services/clienteService';
import { queryKeys } from '@/lib/queryClient';
import { ClienteDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

export function ClientesPage() {
  const queryClient = useQueryClient();
  const [pagina, setPagina] = useState(1);
  const [busqueda, setBusqueda] = useState('');
  const [clienteEliminar, setClienteEliminar] = useState<ClienteDto | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: [...queryKeys.clientes, pagina, busqueda],
    queryFn: () => clienteService.obtenerTodos({ pagina, tamanoPagina: 10, busqueda }),
  });

  const eliminarMutation = useMutation({
    mutationFn: (id: number) => clienteService.eliminar(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.clientes });
      notificar.exito('Cliente eliminado');
      setClienteEliminar(null);
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const handleEliminar = () => {
    if (clienteEliminar) {
      eliminarMutation.mutate(clienteEliminar.id);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
          <p className="text-gray-600">Gestiona tu base de clientes</p>
        </div>
        <Link
          to="/clientes/nuevo"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          Nuevo Cliente
        </Link>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex items-center gap-2">
          <Search size={20} className="text-gray-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, identificacion o email..."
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
            <Users size={48} className="mb-4 opacity-50" />
            <p>No hay clientes registrados</p>
            <Link to="/clientes/nuevo" className="text-blue-600 hover:underline mt-2">
              Registrar primer cliente
            </Link>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Cliente
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Contacto
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Ubicacion
                    </th>
                    <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">
                      Estado
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Registro
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-gray-600">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data?.items.map((cliente) => (
                    <tr key={cliente.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`h-10 w-10 rounded-full flex items-center justify-center ${
                              cliente.tipoCliente === 'empresa'
                                ? 'bg-purple-100 text-purple-600'
                                : 'bg-blue-100 text-blue-600'
                            }`}
                          >
                            {cliente.tipoCliente === 'empresa' ? (
                              <Building size={20} />
                            ) : (
                              <User size={20} />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{cliente.nombre}</p>
                            <p className="text-sm text-gray-500">
                              {cliente.documento ? `${cliente.tipoDocumento}: ${cliente.documento}` : 'Sin documento'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          {cliente.email && (
                            <div className="flex items-center gap-1.5 text-sm text-gray-600">
                              <Mail size={14} />
                              <span>{cliente.email}</span>
                            </div>
                          )}
                          {cliente.telefono && (
                            <div className="flex items-center gap-1.5 text-sm text-gray-600">
                              <Phone size={14} />
                              <span>{cliente.telefono}</span>
                            </div>
                          )}
                          {!cliente.email && !cliente.telefono && (
                            <span className="text-sm text-gray-400">Sin contacto</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {cliente.direccion ? (
                          <div className="flex items-center gap-1.5 text-sm text-gray-600">
                            <MapPin size={14} />
                            <span>{cliente.direccion}</span>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                            cliente.activo
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {cliente.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {formatDate(cliente.fechaCreacion)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/clientes/${cliente.id}/detalle`}
                            className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Ver detalle"
                          >
                            <Eye size={18} />
                          </Link>
                          <Link
                            to={`/clientes/${cliente.id}`}
                            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Editar"
                          >
                            <Edit size={18} />
                          </Link>
                          <button
                            onClick={() => setClienteEliminar(cliente)}
                            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Eliminar"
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
                  Mostrando {(pagina - 1) * 10 + 1} -{' '}
                  {Math.min(pagina * 10, data.totalItems)} de {data.totalItems}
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
      {clienteEliminar && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Eliminar cliente</h3>
            <p className="text-gray-600 mb-4">
              Estas seguro de eliminar el cliente "{clienteEliminar.nombre}"? Esta accion no
              se puede deshacer.
            </p>
            {eliminarMutation.isError && (
              <p className="text-red-600 text-sm mb-4">
                {getErrorMessage(eliminarMutation.error)}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setClienteEliminar(null)}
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
