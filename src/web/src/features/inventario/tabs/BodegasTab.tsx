import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Warehouse,
  Star,
  Edit2,
  Trash2,
  X,
  MapPin,
  Phone,
  User,
  Package,
} from 'lucide-react';
import { bodegaService } from '@/services/bodegaService';
import { queryKeys } from '@/lib/queryClient';
import { BodegaDto, BodegaCrearDto, BodegaActualizarDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

interface FormData {
  codigo: string;
  nombre: string;
  direccion: string;
  telefono: string;
  responsable: string;
  esPrincipal: boolean;
  activa: boolean;
}

const formVacio: FormData = {
  codigo: '',
  nombre: '',
  direccion: '',
  telefono: '',
  responsable: '',
  esPrincipal: false,
  activa: true,
};

export function BodegasTab() {
  const queryClient = useQueryClient();
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [bodegaEditando, setBodegaEditando] = useState<BodegaDto | null>(null);
  const [formData, setFormData] = useState<FormData>(formVacio);
  const [confirmandoEliminar, setConfirmandoEliminar] = useState<number | null>(null);

  const { data: bodegas = [], isLoading } = useQuery({
    queryKey: queryKeys.bodegas,
    queryFn: bodegaService.obtenerTodas,
  });

  const crearMutation = useMutation({
    mutationFn: (dto: BodegaCrearDto) => bodegaService.crear(dto),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.bodegas });
      notificar.exito('Bodega creada exitosamente');
      cerrarModal();
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const actualizarMutation = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: BodegaActualizarDto }) =>
      bodegaService.actualizar(id, dto),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.bodegas });
      notificar.exito('Bodega actualizada exitosamente');
      cerrarModal();
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const eliminarMutation = useMutation({
    mutationFn: (id: number) => bodegaService.eliminar(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.bodegas });
      notificar.exito('Bodega eliminada exitosamente');
      setConfirmandoEliminar(null);
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
      setConfirmandoEliminar(null);
    },
  });

  const abrirModalCrear = () => {
    setModoEdicion(false);
    setBodegaEditando(null);
    setFormData(formVacio);
    setModalAbierto(true);
  };

  const abrirModalEditar = (bodega: BodegaDto) => {
    setModoEdicion(true);
    setBodegaEditando(bodega);
    setFormData({
      codigo: bodega.codigo,
      nombre: bodega.nombre,
      direccion: bodega.direccion || '',
      telefono: bodega.telefono || '',
      responsable: bodega.responsable || '',
      esPrincipal: bodega.esPrincipal,
      activa: bodega.activa,
    });
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setBodegaEditando(null);
    setFormData(formVacio);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (modoEdicion && bodegaEditando) {
      actualizarMutation.mutate({
        id: bodegaEditando.id,
        dto: {
          codigo: formData.codigo,
          nombre: formData.nombre,
          direccion: formData.direccion || undefined,
          telefono: formData.telefono || undefined,
          responsable: formData.responsable || undefined,
          esPrincipal: formData.esPrincipal,
          activa: formData.activa,
        },
      });
    } else {
      crearMutation.mutate({
        codigo: formData.codigo,
        nombre: formData.nombre,
        direccion: formData.direccion || undefined,
        telefono: formData.telefono || undefined,
        responsable: formData.responsable || undefined,
        esPrincipal: formData.esPrincipal,
      });
    }
  };

  const isPending = crearMutation.isPending || actualizarMutation.isPending;
  const mutationError = crearMutation.error || actualizarMutation.error;

  return (
    <div className="space-y-6">
      {/* Boton agregar */}
      <div className="flex justify-end">
        <button
          onClick={abrirModalCrear}
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          Nueva Bodega
        </button>
      </div>

      {/* Grid de bodegas */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
        </div>
      ) : bodegas.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-gray-500 bg-white rounded-xl border border-gray-200">
          <Warehouse size={48} className="mb-4 opacity-50" />
          <p>No hay bodegas registradas</p>
          <button onClick={abrirModalCrear} className="text-blue-600 hover:underline mt-2">
            Crear primera bodega
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bodegas.map((bodega) => (
            <div
              key={bodega.id}
              className={`bg-white rounded-xl border p-5 relative ${
                bodega.activa ? 'border-gray-200' : 'border-gray-200 opacity-60'
              }`}
            >
              {/* Badge principal */}
              {bodega.esPrincipal && (
                <div className="absolute top-3 right-3">
                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">
                    <Star size={12} fill="currentColor" />
                    Principal
                  </span>
                </div>
              )}

              {/* Contenido */}
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Warehouse size={24} className="text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{bodega.nombre}</h3>
                  <p className="text-sm text-gray-500">{bodega.codigo}</p>
                </div>
              </div>

              {/* Detalles */}
              <div className="mt-4 space-y-2">
                {bodega.direccion && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin size={14} className="text-gray-400 flex-shrink-0" />
                    <span className="truncate">{bodega.direccion}</span>
                  </div>
                )}
                {bodega.telefono && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone size={14} className="text-gray-400 flex-shrink-0" />
                    <span>{bodega.telefono}</span>
                  </div>
                )}
                {bodega.responsable && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <User size={14} className="text-gray-400 flex-shrink-0" />
                    <span>{bodega.responsable}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Package size={14} className="text-gray-400 flex-shrink-0" />
                  <span>{bodega.cantidadProductos} productos</span>
                </div>
              </div>

              {/* Estado y acciones */}
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                <span
                  className={`text-xs font-medium px-2 py-1 rounded-full ${
                    bodega.activa
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {bodega.activa ? 'Activa' : 'Inactiva'}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => abrirModalEditar(bodega)}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Editar"
                  >
                    <Edit2 size={16} />
                  </button>
                  {!bodega.esPrincipal && (
                    <button
                      onClick={() => setConfirmandoEliminar(bodega.id)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear/Editar */}
      {modalAbierto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {modoEdicion ? 'Editar Bodega' : 'Nueva Bodega'}
              </h3>
              <button
                onClick={cerrarModal}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Codigo *
                  </label>
                  <input
                    type="text"
                    value={formData.codigo}
                    onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="BOD-001"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre *
                  </label>
                  <input
                    type="text"
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Bodega Principal"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Direccion
                </label>
                <input
                  type="text"
                  value={formData.direccion}
                  onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Calle 50 #10-20"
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
                    Responsable
                  </label>
                  <input
                    type="text"
                    value={formData.responsable}
                    onChange={(e) => setFormData({ ...formData, responsable: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Juan Perez"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.esPrincipal}
                    onChange={(e) => setFormData({ ...formData, esPrincipal: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">Bodega principal</span>
                </label>

                {modoEdicion && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.activa}
                      onChange={(e) => setFormData({ ...formData, activa: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">Activa</span>
                  </label>
                )}
              </div>

              {mutationError && (
                <p className="text-red-600 text-sm">{getErrorMessage(mutationError)}</p>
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
                  disabled={isPending}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {isPending ? 'Guardando...' : modoEdicion ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminar */}
      {confirmandoEliminar && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Eliminar Bodega</h3>
            <p className="text-gray-600 mb-4">
              Esta seguro de que desea eliminar esta bodega? Esta accion no se puede deshacer.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmandoEliminar(null)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => eliminarMutation.mutate(confirmandoEliminar)}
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
