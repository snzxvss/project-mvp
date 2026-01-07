import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { usuarioService, UsuarioActualizarDto } from '@/services/usuarioService';
import { UsuarioDto, UsuarioCrearDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

interface Props {
  usuario: UsuarioDto | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormData {
  nombre: string;
  email: string;
  telefono: string;
  rol: string;
  password: string;
  activo: boolean;
}

export function UsuarioFormModal({ usuario, onClose, onSuccess }: Props) {
  const modoEdicion = Boolean(usuario);

  const [formData, setFormData] = useState<FormData>({
    nombre: usuario?.nombre || '',
    email: usuario?.email || '',
    telefono: usuario?.telefono || '',
    rol: usuario?.rol || 'vendedor',
    password: '',
    activo: usuario ? usuario.estado === 'activo' : true,
  });

  const crearMutation = useMutation({
    mutationFn: (dto: UsuarioCrearDto) => usuarioService.crear(dto),
    onSuccess: () => {
      notificar.exito('Usuario creado exitosamente');
      onSuccess();
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const actualizarMutation = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UsuarioActualizarDto }) =>
      usuarioService.actualizar(id, dto),
    onSuccess: () => {
      notificar.exito('Usuario actualizado exitosamente');
      onSuccess();
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (modoEdicion && usuario) {
      actualizarMutation.mutate({
        id: usuario.id,
        dto: {
          nombre: formData.nombre,
          email: formData.email,
          telefono: formData.telefono || undefined,
          rol: formData.rol,
          activo: formData.activo,
        },
      });
    } else {
      if (!formData.password || formData.password.length < 6) {
        notificar.error('La contraseña debe tener al menos 6 caracteres');
        return;
      }
      crearMutation.mutate({
        nombre: formData.nombre,
        email: formData.email,
        password: formData.password,
        telefono: formData.telefono || undefined,
        rol: formData.rol,
      });
    }
  };

  const isPending = crearMutation.isPending || actualizarMutation.isPending;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 max-w-lg w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {modoEdicion ? 'Editar Usuario' : 'Nuevo Usuario'}
          </h3>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre completo *
            </label>
            <input
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Juan Perez"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email *
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="juan@empresa.com"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Telefono
              </label>
              <input
                type="text"
                value={formData.telefono}
                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="3001234567"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Rol *
              </label>
              <select
                value={formData.rol}
                onChange={(e) => setFormData({ ...formData, rol: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="vendedor">Vendedor</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
          </div>

          {!modoEdicion && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contraseña temporal *
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Minimo 6 caracteres"
                minLength={6}
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                Comunica esta clave al usuario para su primer acceso
              </p>
            </div>
          )}

          {modoEdicion && (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="activo"
                checked={formData.activo}
                onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
              />
              <label htmlFor="activo" className="text-sm text-gray-700">
                Usuario activo
              </label>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {isPending ? 'Guardando...' : modoEdicion ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
