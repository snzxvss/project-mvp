import { useEffect, useState } from 'react';
import {
  Package,
  Check,
  X,
  Users,
  Box,
  Warehouse,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { superAdminPlanesApi } from '../services/superAdminApi';
import type { PlanListDto } from '../types';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  }).format(value);
}

export function PlanesPage() {
  const [planes, setPlanes] = useState<PlanListDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await superAdminPlanesApi.obtenerTodos();
      setPlanes(data);
    } catch {
      setError('Error al cargar planes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 flex items-center gap-3 text-red-400">
        <AlertCircle size={20} />
        <span>{error}</span>
        <button onClick={loadData} className="ml-auto hover:text-red-300">
          <RefreshCw size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Planes</h1>
          <p className="text-gray-400">Configuracion de planes y precios</p>
        </div>
        <button
          onClick={loadData}
          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          title="Actualizar"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {planes.map((plan) => (
          <div
            key={plan.id}
            className={`bg-gray-800 rounded-xl border ${
              plan.activo ? 'border-purple-600' : 'border-gray-700'
            } overflow-hidden`}
          >
            {/* Header */}
            <div className={`p-6 ${plan.activo ? 'bg-purple-600/10' : 'bg-gray-700/30'}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-purple-600/20 rounded-lg">
                  <Package size={24} className="text-purple-400" />
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    plan.activo
                      ? 'bg-green-900/30 text-green-400 border border-green-700'
                      : 'bg-gray-700 text-gray-400'
                  }`}
                >
                  {plan.activo ? 'Activo' : 'Inactivo'}
                </span>
              </div>
              <h3 className="text-xl font-bold text-white">{plan.nombre}</h3>
              {plan.descripcion && (
                <p className="text-gray-400 text-sm mt-1">{plan.descripcion}</p>
              )}
            </div>

            {/* Pricing */}
            <div className="p-6 border-b border-gray-700">
              <div className="text-center">
                <span className="text-3xl font-bold text-white">
                  {formatCurrency(plan.precioMensual)}
                </span>
                <span className="text-gray-400">/mes</span>
              </div>
              {plan.precioAnual && (
                <p className="text-center text-sm text-gray-500 mt-1">
                  {formatCurrency(plan.precioAnual)}/anio
                </p>
              )}
            </div>

            {/* Limits */}
            <div className="p-6 space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <Users size={16} className="text-blue-400" />
                <span className="text-gray-400">Usuarios:</span>
                <span className="text-white ml-auto">
                  {plan.limiteUsuarios || 'Ilimitados'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Box size={16} className="text-green-400" />
                <span className="text-gray-400">Productos:</span>
                <span className="text-white ml-auto">
                  {plan.limiteProductos || 'Ilimitados'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Warehouse size={16} className="text-orange-400" />
                <span className="text-gray-400">Bodegas:</span>
                <span className="text-white ml-auto">
                  {plan.limiteBodegas || 'Ilimitadas'}
                </span>
              </div>
            </div>

            {/* Modules */}
            <div className="p-6 border-t border-gray-700">
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Modulos</p>
              <div className="space-y-2">
                {['inventario', 'pedidos', 'chat_ia', 'whatsapp', 'reportes'].map((modulo) => (
                  <div key={modulo} className="flex items-center gap-2 text-sm">
                    {plan.modulos.includes(modulo) ? (
                      <Check size={16} className="text-green-400" />
                    ) : (
                      <X size={16} className="text-gray-600" />
                    )}
                    <span className={plan.modulos.includes(modulo) ? 'text-white' : 'text-gray-600'}>
                      {modulo.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats */}
            <div className="px-6 py-4 bg-gray-900/50">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">Suscriptores activos</span>
                <span className="text-white font-medium">{plan.totalSuscriptores}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
