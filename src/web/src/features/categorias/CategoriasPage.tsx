import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  FolderOpen,
  X,
  Package,
} from 'lucide-react';
import { categoriaService } from '@/services/categoriaService';
import { queryKeys } from '@/lib/queryClient';
import { CategoriaDto, CategoriaCrearDto, CategoriaActualizarDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

export function CategoriasPage() {
  const queryClient = useQueryClient();
  const [busqueda, setBusqueda] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [categoriaEditar, setCategoriaEditar] = useState<CategoriaDto | null>(null);
  const [categoriaEliminar, setCategoriaEliminar] = useState<CategoriaDto | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    codigo: '',
    nombre: '',
    descripcion: '',
    orden: 0,
    activa: true,
  });

  const { data: categorias = [], isLoading } = useQuery({
    queryKey: queryKeys.categorias,
    queryFn: () => categoriaService.obtenerTodas(),
  });

  const crearMutation = useMutation({
    mutationFn: (dto: CategoriaCrearDto) => categoriaService.crear(dto),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.categorias });
      notificar.exito('Categoria creada exitosamente');
      cerrarModal();
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const actualizarMutation = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: CategoriaActualizarDto }) =>
      categoriaService.actualizar(id, dto),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.categorias });
      notificar.exito('Categoria actualizada exitosamente');
      cerrarModal();
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const eliminarMutation = useMutation({
    mutationFn: (id: number) => categoriaService.eliminar(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.categorias });
      notificar.exito('Categoria eliminada');
      setCategoriaEliminar(null);
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const abrirModalCrear = () => {
    setFormData({ codigo: '', nombre: '', descripcion: '', orden: 0, activa: true });
    setCategoriaEditar(null);
    setModalAbierto(true);
  };

  const abrirModalEditar = (categoria: CategoriaDto) => {
    setFormData({
      codigo: categoria.codigo,
      nombre: categoria.nombre,
      descripcion: categoria.descripcion || '',
      orden: categoria.orden,
      activa: categoria.activa,
    });
    setCategoriaEditar(categoria);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setCategoriaEditar(null);
    setFormData({ codigo: '', nombre: '', descripcion: '', orden: 0, activa: true });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (categoriaEditar) {
      const dto: CategoriaActualizarDto = {
        codigo: formData.codigo,
        nombre: formData.nombre,
        descripcion: formData.descripcion || undefined,
        orden: formData.orden,
        activa: formData.activa,
      };
      actualizarMutation.mutate({ id: categoriaEditar.id, dto });
    } else {
      const dto: CategoriaCrearDto = {
        codigo: formData.codigo,
        nombre: formData.nombre,
        descripcion: formData.descripcion || undefined,
        orden: formData.orden,
      };
      crearMutation.mutate(dto);
    }
  };

  const handleEliminar = () => {
    if (categoriaEliminar) {
      eliminarMutation.mutate(categoriaEliminar.id);
    }
  };

  const categoriasFiltradas = categorias.filter(
    (c) =>
      c.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      c.codigo.toLowerCase().includes(busqueda.toLowerCase()) ||
      c.descripcion?.toLowerCase().includes(busqueda.toLowerCase())
  );

  const isPending = crearMutation.isPending || actualizarMutation.isPending;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Categorias</h1>
          <p className="text-gray-600">Organiza tus productos por categorias</p>
        </div>
        <button
          onClick={abrirModalCrear}
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          Nueva Categoria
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
            placeholder="Buscar categoria..."
            className="flex-1 border-none outline-none text-sm"
          />
        </div>
      </div>

      {/* Grid de categorias */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 animate-pulse"
            >
              <div className="h-10 w-10 bg-gray-200 rounded-lg mb-3"></div>
              <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))
        ) : categoriasFiltradas.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center h-64 text-gray-500">
            <FolderOpen size={48} className="mb-4 opacity-50" />
            <p>No hay categorias registradas</p>
            <button
              onClick={abrirModalCrear}
              className="text-blue-600 hover:underline mt-2"
            >
              Crear primera categoria
            </button>
          </div>
        ) : (
          categoriasFiltradas.map((categoria) => (
            <div
              key={categoria.id}
              className={`bg-white rounded-xl shadow-sm border p-4 hover:shadow-md transition-shadow ${
                !categoria.activa ? 'border-gray-300 opacity-60' : 'border-gray-200'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="h-10 w-10 rounded-lg flex items-center justify-center bg-blue-500">
                  <FolderOpen size={20} className="text-white" />
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => abrirModalEditar(categoria)}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => setCategoriaEliminar(categoria)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <p className="text-xs text-gray-400 font-mono mb-1">{categoria.codigo}</p>
              <h3 className="font-semibold text-gray-900 mb-1">{categoria.nombre}</h3>
              {categoria.descripcion && (
                <p className="text-sm text-gray-500 mb-2 line-clamp-2">
                  {categoria.descripcion}
                </p>
              )}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-sm text-gray-500">
                  <Package size={14} />
                  <span>{categoria.cantidadProductos} productos</span>
                </div>
                {!categoria.activa && (
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                    Inactiva
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Crear/Editar */}
      {modalAbierto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {categoriaEditar ? 'Editar Categoria' : 'Nueva Categoria'}
              </h3>
              <button
                onClick={cerrarModal}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Codigo *
                </label>
                <input
                  type="text"
                  value={formData.codigo}
                  onChange={(e) => setFormData({ ...formData, codigo: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                  placeholder="Ej: CAT001"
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
                  placeholder="Ej: Herramientas electricas"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descripcion
                </label>
                <textarea
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Descripcion de la categoria..."
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Orden
                </label>
                <input
                  type="number"
                  value={formData.orden}
                  onChange={(e) =>
                    setFormData({ ...formData, orden: parseInt(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min={0}
                />
              </div>

              {categoriaEditar && (
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="activa"
                    checked={formData.activa}
                    onChange={(e) => setFormData({ ...formData, activa: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="activa" className="text-sm text-gray-700">
                    Categoria activa
                  </label>
                </div>
              )}

              {(crearMutation.isError || actualizarMutation.isError) && (
                <p className="text-red-600 text-sm">
                  {getErrorMessage(crearMutation.error || actualizarMutation.error)}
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
                  disabled={isPending}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {isPending ? 'Guardando...' : categoriaEditar ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Eliminar */}
      {categoriaEliminar && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Eliminar categoria
            </h3>
            <p className="text-gray-600 mb-4">
              Estas seguro de eliminar la categoria "{categoriaEliminar.nombre}"?
              {categoriaEliminar.cantidadProductos > 0 && (
                <span className="block mt-2 text-yellow-600">
                  Esta categoria tiene {categoriaEliminar.cantidadProductos} productos asociados.
                </span>
              )}
            </p>
            {eliminarMutation.isError && (
              <p className="text-red-600 text-sm mb-4">
                {getErrorMessage(eliminarMutation.error)}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setCategoriaEliminar(null)}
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
