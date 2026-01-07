import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, User, Building } from 'lucide-react';
import { clienteService } from '@/services/clienteService';
import { queryKeys } from '@/lib/queryClient';
import { ClienteCrearDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

const TIPOS_CLIENTE = [
  { valor: 'persona', nombre: 'Persona Natural', icono: User },
  { valor: 'empresa', nombre: 'Empresa', icono: Building },
];

const TIPOS_DOCUMENTO = [
  { valor: 'CC', nombre: 'Cedula de Ciudadania' },
  { valor: 'NIT', nombre: 'NIT' },
  { valor: 'CE', nombre: 'Cedula de Extranjeria' },
  { valor: 'PAS', nombre: 'Pasaporte' },
];

export function ClienteFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const esEdicion = Boolean(id);

  const [formData, setFormData] = useState<ClienteCrearDto>({
    tipoCliente: 'persona',
    tipoDocumento: 'CC',
    documento: '',
    nombre: '',
    email: '',
    telefono: '',
    whatsapp: '',
    direccion: '',
  });

  const { data: cliente, isLoading: cargandoCliente } = useQuery({
    queryKey: queryKeys.cliente(Number(id)),
    queryFn: () => clienteService.obtenerPorId(Number(id)),
    enabled: esEdicion,
  });

  useEffect(() => {
    if (cliente) {
      setFormData({
        tipoCliente: cliente.tipoCliente || 'persona',
        tipoDocumento: cliente.tipoDocumento || 'CC',
        documento: cliente.documento || '',
        nombre: cliente.nombre,
        email: cliente.email || '',
        telefono: cliente.telefono || '',
        whatsapp: cliente.whatsapp || '',
        direccion: cliente.direccion || '',
      });
    }
  }, [cliente]);

  const crearMutation = useMutation({
    mutationFn: (dto: ClienteCrearDto) => clienteService.crear(dto),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.clientes });
      notificar.exito('Cliente creado exitosamente');
      navigate('/clientes');
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const actualizarMutation = useMutation({
    mutationFn: (dto: ClienteCrearDto) => clienteService.actualizar(Number(id), dto),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.clientes });
      await queryClient.invalidateQueries({ queryKey: queryKeys.cliente(Number(id)) });
      notificar.exito('Cliente actualizado exitosamente');
      navigate('/clientes');
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (esEdicion) {
      actualizarMutation.mutate(formData);
    } else {
      crearMutation.mutate(formData);
    }
  };

  const isPending = crearMutation.isPending || actualizarMutation.isPending;
  const error = crearMutation.error || actualizarMutation.error;

  if (esEdicion && cargandoCliente) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/clientes"
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {esEdicion ? 'Editar Cliente' : 'Nuevo Cliente'}
          </h1>
          <p className="text-gray-600">
            {esEdicion
              ? 'Modifica los datos del cliente'
              : 'Registra un nuevo cliente en el sistema'}
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
        {/* Tipo de cliente */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Tipo de Cliente
          </label>
          <div className="grid grid-cols-2 gap-3">
            {TIPOS_CLIENTE.map((tipo) => {
              const Icono = tipo.icono;
              return (
                <button
                  key={tipo.valor}
                  type="button"
                  onClick={() => setFormData({ ...formData, tipoCliente: tipo.valor })}
                  className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${
                    formData.tipoCliente === tipo.valor
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Icono
                    size={24}
                    className={formData.tipoCliente === tipo.valor ? 'text-blue-600' : 'text-gray-400'}
                  />
                  <span
                    className={`font-medium ${
                      formData.tipoCliente === tipo.valor ? 'text-blue-600' : 'text-gray-600'
                    }`}
                  >
                    {tipo.nombre}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Datos basicos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {formData.tipoCliente === 'empresa' ? 'Razon Social' : 'Nombre Completo'} *
            </label>
            <input
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder={
                formData.tipoCliente === 'empresa'
                  ? 'Ej: Ferreteria El Constructor S.A.S.'
                  : 'Ej: Juan Carlos Perez'
              }
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tipo de Documento
            </label>
            <select
              value={formData.tipoDocumento}
              onChange={(e) => setFormData({ ...formData, tipoDocumento: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {TIPOS_DOCUMENTO.map((tipo) => (
                <option key={tipo.valor} value={tipo.valor}>
                  {tipo.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Numero de Documento
            </label>
            <input
              type="text"
              value={formData.documento}
              onChange={(e) => setFormData({ ...formData, documento: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder={formData.tipoCliente === 'empresa' ? 'Ej: 900123456-1' : 'Ej: 1234567890'}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Telefono
            </label>
            <input
              type="tel"
              value={formData.telefono}
              onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Ej: 3001234567"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              WhatsApp
            </label>
            <input
              type="tel"
              value={formData.whatsapp}
              onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Ej: 3001234567"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Ej: cliente@email.com"
            />
          </div>
        </div>

        {/* Ubicacion */}
        <div className="border-t border-gray-200 pt-6">
          <h3 className="text-sm font-medium text-gray-700 mb-4">Ubicacion</h3>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Direccion
              </label>
              <input
                type="text"
                value={formData.direccion}
                onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Ej: Calle 123 # 45-67, Bogota"
              />
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">{getErrorMessage(error)}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <Link
            to="/clientes"
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            <Save size={18} />
            {isPending ? 'Guardando...' : esEdicion ? 'Actualizar' : 'Crear Cliente'}
          </button>
        </div>
      </form>
    </div>
  );
}
