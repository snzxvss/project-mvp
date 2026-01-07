import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Mail, Phone, Shield, Lock, Save } from 'lucide-react';
import { usuarioService, UsuarioActualizarDto } from '@/services/usuarioService';
import { queryKeys } from '@/lib/queryClient';
import { CambiarPasswordDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

export function PerfilPage() {
  const queryClient = useQueryClient();

  const { data: usuario, isLoading } = useQuery({
    queryKey: queryKeys.usuarioPerfil,
    queryFn: usuarioService.obtenerPerfil,
  });

  const [datosForm, setDatosForm] = useState({
    nombre: '',
    telefono: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    passwordActual: '',
    passwordNuevo: '',
    confirmarPassword: '',
  });

  // Inicializar form cuando cargan datos
  useState(() => {
    if (usuario) {
      setDatosForm({
        nombre: usuario.nombre,
        telefono: usuario.telefono || '',
      });
    }
  });

  const actualizarMutation = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UsuarioActualizarDto }) =>
      usuarioService.actualizar(id, dto),
    onSuccess: async () => {
      notificar.exito('Perfil actualizado');
      await queryClient.invalidateQueries({ queryKey: queryKeys.usuarioPerfil });
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const cambiarPasswordMutation = useMutation({
    mutationFn: (dto: CambiarPasswordDto) => usuarioService.cambiarPassword(dto),
    onSuccess: () => {
      notificar.exito('Contrasena actualizada');
      setPasswordForm({
        passwordActual: '',
        passwordNuevo: '',
        confirmarPassword: '',
      });
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const handleGuardarDatos = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuario) return;

    actualizarMutation.mutate({
      id: usuario.id,
      dto: {
        nombre: datosForm.nombre || usuario.nombre,
        email: usuario.email,
        telefono: datosForm.telefono || undefined,
        rol: usuario.rol,
        activo: true,
      },
    });
  };

  const handleCambiarPassword = (e: React.FormEvent) => {
    e.preventDefault();

    if (passwordForm.passwordNuevo !== passwordForm.confirmarPassword) {
      notificar.error('Las contrasenas no coinciden');
      return;
    }

    if (passwordForm.passwordNuevo.length < 6) {
      notificar.error('La contrasena debe tener al menos 6 caracteres');
      return;
    }

    cambiarPasswordMutation.mutate({
      passwordActual: passwordForm.passwordActual,
      passwordNuevo: passwordForm.passwordNuevo,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!usuario) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <User size={48} className="mb-4 opacity-50" />
        <p>No se pudo cargar el perfil</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mi Perfil</h1>
        <p className="text-gray-600">Administra tu informacion personal</p>
      </div>

      {/* Datos personales */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-blue-100 rounded-lg">
            <User size={24} className="text-blue-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Datos Personales</h2>
            <p className="text-sm text-gray-600">Actualiza tu informacion de contacto</p>
          </div>
        </div>

        <form onSubmit={handleGuardarDatos} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre completo
              </label>
              <input
                type="text"
                value={datosForm.nombre || usuario.nombre}
                onChange={(e) => setDatosForm({ ...datosForm, nombre: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600">
                <Mail size={18} />
                <span>{usuario.email}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Telefono
              </label>
              <div className="relative">
                <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={datosForm.telefono || usuario.telefono || ''}
                  onChange={(e) => setDatosForm({ ...datosForm, telefono: e.target.value })}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="3001234567"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Rol
              </label>
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600">
                <Shield size={18} />
                <span className="capitalize">{usuario.rol}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={actualizarMutation.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <Save size={18} />
              {actualizarMutation.isPending ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>

      {/* Cambiar contraseña */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-yellow-100 rounded-lg">
            <Lock size={24} className="text-yellow-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Cambiar Contrasena</h2>
            <p className="text-sm text-gray-600">Actualiza tu contrasena de acceso</p>
          </div>
        </div>

        <form onSubmit={handleCambiarPassword} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contrasena actual
            </label>
            <input
              type="password"
              value={passwordForm.passwordActual}
              onChange={(e) => setPasswordForm({ ...passwordForm, passwordActual: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nueva contrasena
              </label>
              <input
                type="password"
                value={passwordForm.passwordNuevo}
                onChange={(e) => setPasswordForm({ ...passwordForm, passwordNuevo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                minLength={6}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirmar contrasena
              </label>
              <input
                type="password"
                value={passwordForm.confirmarPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmarPassword: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                minLength={6}
                required
              />
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={cambiarPasswordMutation.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors disabled:opacity-50"
            >
              <Lock size={18} />
              {cambiarPasswordMutation.isPending ? 'Cambiando...' : 'Cambiar contrasena'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
