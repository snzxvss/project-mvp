import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { configuracionService, PreferenciasDto } from '@/services/configuracionService';
import { queryKeys } from '@/lib/queryClient';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

const MONEDAS = [
  { valor: 'COP', nombre: 'Peso Colombiano (COP)' },
  { valor: 'USD', nombre: 'Dolar Estadounidense (USD)' },
  { valor: 'EUR', nombre: 'Euro (EUR)' },
];

const FORMATOS_FECHA = [
  { valor: 'dd/MM/yyyy', nombre: 'DD/MM/AAAA (31/12/2024)' },
  { valor: 'MM/dd/yyyy', nombre: 'MM/DD/AAAA (12/31/2024)' },
  { valor: 'yyyy-MM-dd', nombre: 'AAAA-MM-DD (2024-12-31)' },
];

const ZONAS_HORARIAS = [
  { valor: 'America/Bogota', nombre: 'Bogota (UTC-5)' },
  { valor: 'America/Mexico_City', nombre: 'Ciudad de Mexico (UTC-6)' },
  { valor: 'America/Lima', nombre: 'Lima (UTC-5)' },
  { valor: 'America/Buenos_Aires', nombre: 'Buenos Aires (UTC-3)' },
  { valor: 'America/Santiago', nombre: 'Santiago (UTC-4)' },
];

export function PreferenciasTab() {
  const queryClient = useQueryClient();

  const { data: preferencias, isLoading } = useQuery({
    queryKey: queryKeys.preferencias,
    queryFn: configuracionService.obtenerPreferencias,
  });

  const [formData, setFormData] = useState<PreferenciasDto>({
    moneda: 'COP',
    formatoFecha: 'dd/MM/yyyy',
    zonaHoraria: 'America/Bogota',
    diasVencimientoPedido: 30,
    notificacionesEmail: true,
    alertasStockBajo: true,
  });

  // Inicializar formulario cuando cargan datos
  useState(() => {
    if (preferencias) {
      setFormData(preferencias);
    }
  });

  const actualizarMutation = useMutation({
    mutationFn: (dto: PreferenciasDto) => configuracionService.actualizarPreferencias(dto),
    onSuccess: async () => {
      notificar.exito('Preferencias actualizadas');
      await queryClient.invalidateQueries({ queryKey: queryKeys.preferencias });
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    actualizarMutation.mutate({
      moneda: formData.moneda || preferencias?.moneda || 'COP',
      formatoFecha: formData.formatoFecha || preferencias?.formatoFecha || 'dd/MM/yyyy',
      zonaHoraria: formData.zonaHoraria || preferencias?.zonaHoraria || 'America/Bogota',
      diasVencimientoPedido: formData.diasVencimientoPedido || preferencias?.diasVencimientoPedido || 30,
      notificacionesEmail: formData.notificacionesEmail ?? preferencias?.notificacionesEmail ?? true,
      alertasStockBajo: formData.alertasStockBajo ?? preferencias?.alertasStockBajo ?? true,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Configuracion regional */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-4">Configuracion regional</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Moneda
            </label>
            <select
              value={formData.moneda || preferencias?.moneda || 'COP'}
              onChange={(e) => setFormData({ ...formData, moneda: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {MONEDAS.map((m) => (
                <option key={m.valor} value={m.valor}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Formato de fecha
            </label>
            <select
              value={formData.formatoFecha || preferencias?.formatoFecha || 'dd/MM/yyyy'}
              onChange={(e) => setFormData({ ...formData, formatoFecha: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {FORMATOS_FECHA.map((f) => (
                <option key={f.valor} value={f.valor}>
                  {f.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Zona horaria
            </label>
            <select
              value={formData.zonaHoraria || preferencias?.zonaHoraria || 'America/Bogota'}
              onChange={(e) => setFormData({ ...formData, zonaHoraria: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {ZONAS_HORARIAS.map((z) => (
                <option key={z.valor} value={z.valor}>
                  {z.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Configuracion de pedidos */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-4">Configuracion de pedidos</h3>
        <div className="max-w-xs">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Dias para vencimiento de pedido
          </label>
          <input
            type="number"
            min="1"
            max="365"
            value={formData.diasVencimientoPedido || preferencias?.diasVencimientoPedido || 30}
            onChange={(e) => setFormData({ ...formData, diasVencimientoPedido: parseInt(e.target.value) || 30 })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          <p className="text-xs text-gray-500 mt-1">
            Pedidos pendientes se marcaran como vencidos despues de estos dias
          </p>
        </div>
      </div>

      {/* Notificaciones */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-4">Notificaciones</h3>
        <div className="space-y-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.notificacionesEmail ?? preferencias?.notificacionesEmail ?? true}
              onChange={(e) => setFormData({ ...formData, notificacionesEmail: e.target.checked })}
              className="mt-1 w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
            />
            <div>
              <span className="text-sm font-medium text-gray-700">Notificaciones por email</span>
              <p className="text-xs text-gray-500">
                Recibir notificaciones importantes por correo electronico
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.alertasStockBajo ?? preferencias?.alertasStockBajo ?? true}
              onChange={(e) => setFormData({ ...formData, alertasStockBajo: e.target.checked })}
              className="mt-1 w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
            />
            <div>
              <span className="text-sm font-medium text-gray-700">Alertas de stock bajo</span>
              <p className="text-xs text-gray-500">
                Mostrar alertas cuando productos tengan stock bajo o agotado
              </p>
            </div>
          </label>
        </div>
      </div>

      <div className="flex justify-end pt-4 border-t border-gray-200">
        <button
          type="submit"
          disabled={actualizarMutation.isPending}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          <Save size={18} />
          {actualizarMutation.isPending ? 'Guardando...' : 'Guardar preferencias'}
        </button>
      </div>
    </form>
  );
}
