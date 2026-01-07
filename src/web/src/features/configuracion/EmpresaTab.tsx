import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Building, Upload, Save, X } from 'lucide-react';
import { configuracionService, EmpresaActualizarDto } from '@/services/configuracionService';
import { queryKeys } from '@/lib/queryClient';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

export function EmpresaTab() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: empresa, isLoading } = useQuery({
    queryKey: queryKeys.empresa,
    queryFn: configuracionService.obtenerEmpresa,
  });

  const [formData, setFormData] = useState<EmpresaActualizarDto>({
    nombre: '',
    nit: '',
    telefono: '',
    email: '',
    direccion: '',
  });

  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  // Inicializar formulario cuando cargan datos
  useState(() => {
    if (empresa) {
      setFormData({
        nombre: empresa.nombre,
        nit: empresa.nit || '',
        telefono: empresa.telefono || '',
        email: empresa.email || '',
        direccion: empresa.direccion || '',
      });
    }
  });

  const actualizarMutation = useMutation({
    mutationFn: (dto: EmpresaActualizarDto) => configuracionService.actualizarEmpresa(dto),
    onSuccess: async () => {
      notificar.exito('Datos de empresa actualizados');
      await queryClient.invalidateQueries({ queryKey: queryKeys.empresa });
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const subirLogoMutation = useMutation({
    mutationFn: (file: File) => configuracionService.subirLogo(file),
    onSuccess: async () => {
      notificar.exito('Logo actualizado');
      setLogoFile(null);
      setLogoPreview(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.empresa });
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar tipo
    if (!file.type.startsWith('image/')) {
      notificar.error('Solo se permiten imagenes');
      return;
    }

    // Validar tamano (2MB)
    if (file.size > 2 * 1024 * 1024) {
      notificar.error('El archivo no puede superar 2MB');
      return;
    }

    setLogoFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setLogoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    actualizarMutation.mutate({
      nombre: formData.nombre || empresa?.nombre || '',
      nit: formData.nit || undefined,
      telefono: formData.telefono || undefined,
      email: formData.email || undefined,
      direccion: formData.direccion || undefined,
    });
  };

  const handleSubirLogo = () => {
    if (logoFile) {
      subirLogoMutation.mutate(logoFile);
    }
  };

  const cancelarLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Logo */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-4">Logo de la empresa</h3>
        <div className="flex items-start gap-6">
          <div className="w-32 h-32 bg-gray-100 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
            {logoPreview || empresa?.logo ? (
              <img
                src={logoPreview || empresa?.logo}
                alt="Logo"
                className="w-full h-full object-contain"
              />
            ) : (
              <Building size={48} className="text-gray-400" />
            )}
          </div>

          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {!logoFile ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <Upload size={18} />
                Subir logo
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSubirLogo}
                  disabled={subirLogoMutation.isPending}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  <Save size={18} />
                  {subirLogoMutation.isPending ? 'Subiendo...' : 'Guardar logo'}
                </button>
                <button
                  type="button"
                  onClick={cancelarLogo}
                  className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            )}

            <p className="text-xs text-gray-500">
              Formatos: JPG, PNG, GIF, WebP. Maximo 2MB.
            </p>
          </div>
        </div>
      </div>

      {/* Datos de la empresa */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <h3 className="text-sm font-medium text-gray-900 mb-4">Datos de la empresa</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre de la empresa *
            </label>
            <input
              type="text"
              value={formData.nombre || empresa?.nombre || ''}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              NIT / Identificacion fiscal
            </label>
            <input
              type="text"
              value={formData.nit || empresa?.nit || ''}
              onChange={(e) => setFormData({ ...formData, nit: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="900123456-7"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Telefono
            </label>
            <input
              type="text"
              value={formData.telefono || empresa?.telefono || ''}
              onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="(601) 1234567"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email de contacto
            </label>
            <input
              type="email"
              value={formData.email || empresa?.email || ''}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="contacto@empresa.com"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Direccion
            </label>
            <input
              type="text"
              value={formData.direccion || empresa?.direccion || ''}
              onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Calle 100 #15-20, Bogota"
            />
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

      {/* Info adicional */}
      <div className="bg-gray-50 rounded-lg p-4">
        <p className="text-sm text-gray-600">
          <span className="font-medium">Codigo de empresa:</span> {empresa?.codigo}
        </p>
      </div>
    </div>
  );
}
