import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Edit,
  UserX,
  Users,
  Shield,
  ShieldCheck,
  Clock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { usuarioService } from '@/services/usuarioService';
import { queryKeys } from '@/lib/queryClient';
import { UsuarioDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';
import { UsuarioFormModal } from './UsuarioFormModal';

const ROLES: Record<string, { nombre: string; color: string; icono: typeof Shield }> = {
  superadmin: { nombre: 'Super Admin', color: 'bg-purple-100 text-purple-700', icono: ShieldCheck },
  admin: { nombre: 'Administrador', color: 'bg-blue-100 text-blue-700', icono: ShieldCheck },
  vendedor: { nombre: 'Vendedor', color: 'bg-green-100 text-green-700', icono: Shield },
};

export function UsuariosPage() {
  const queryClient = useQueryClient();
  const [pagina, setPagina] = useState(1);
  const [busqueda, setBusqueda] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState<UsuarioDto | null>(null);
  const [confirmandoDesactivar, setConfirmandoDesactivar] = useState<UsuarioDto | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: [...queryKeys.usuarios, pagina, busqueda],
    queryFn: () => usuarioService.obtenerTodos({ pagina, tamanoPagina: 10, busqueda }),
  });

  const desactivarMutation = useMutation({
    mutationFn: (id: number) => usuarioService.desactivar(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.usuarios });
      notificar.exito('Usuario desactivado');
      setConfirmandoDesactivar(null);
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return 'Nunca';
    return new Date(dateStr).toLocaleString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const abrirModalCrear = () => {
    setUsuarioEditando(null);
    setModalAbierto(true);
  };

  const abrirModalEditar = (usuario: UsuarioDto) => {
    setUsuarioEditando(usuario);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setUsuarioEditando(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usuarios</h1>
          <p className="text-gray-600">Gestiona los usuarios de tu empresa</p>
        </div>
        <button
          onClick={abrirModalCrear}
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          Nuevo Usuario
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex items-center gap-2">
          <Search size={20} className="text-gray-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o email..."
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
            <p>No hay usuarios registrados</p>
            <button onClick={abrirModalCrear} className="text-blue-600 hover:underline mt-2">
              Crear primer usuario
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Usuario
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Rol
                    </th>
                    <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">
                      Estado
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                      Ultimo acceso
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-gray-600">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data?.items.map((usuario) => {
                    const rol = ROLES[usuario.rol] || ROLES.vendedor;
                    const RolIcono = rol.icono;
                    return (
                      <tr key={usuario.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-medium">
                              {usuario.nombre.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{usuario.nombre}</p>
                              <p className="text-sm text-gray-500">{usuario.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${rol.color}`}>
                            <RolIcono size={12} />
                            {rol.nombre}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                              usuario.estado === 'activo'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {usuario.estado}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 text-sm text-gray-600">
                            <Clock size={14} className="text-gray-400" />
                            {formatDateTime(usuario.ultimoAcceso)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => abrirModalEditar(usuario)}
                              className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Editar"
                            >
                              <Edit size={18} />
                            </button>
                            {usuario.rol !== 'superadmin' && usuario.estado === 'activo' && (
                              <button
                                onClick={() => setConfirmandoDesactivar(usuario)}
                                className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Desactivar"
                              >
                                <UserX size={18} />
                              </button>
                            )}
                          </div>
                        </td>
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

      {/* Modal Crear/Editar */}
      {modalAbierto && (
        <UsuarioFormModal
          usuario={usuarioEditando}
          onClose={cerrarModal}
          onSuccess={() => {
            cerrarModal();
            queryClient.invalidateQueries({ queryKey: queryKeys.usuarios });
          }}
        />
      )}

      {/* Modal Confirmar Desactivar */}
      {confirmandoDesactivar && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Desactivar usuario</h3>
            <p className="text-gray-600 mb-4">
              Estas seguro de desactivar a "{confirmandoDesactivar.nombre}"? El usuario no podra
              acceder al sistema.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmandoDesactivar(null)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => desactivarMutation.mutate(confirmandoDesactivar.id)}
                disabled={desactivarMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {desactivarMutation.isPending ? 'Desactivando...' : 'Desactivar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
