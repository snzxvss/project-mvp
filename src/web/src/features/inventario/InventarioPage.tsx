import { useState } from 'react';
import { Package, ArrowUpDown, Warehouse } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { StockTab } from './tabs/StockTab';
import { MovimientosTab } from './tabs/MovimientosTab';
import { BodegasTab } from './tabs/BodegasTab';

type TabId = 'stock' | 'movimientos' | 'bodegas';

interface Tab {
  id: TabId;
  nombre: string;
  icono: typeof Package;
  requierePlanPro: boolean;
}

const TABS: Tab[] = [
  { id: 'stock', nombre: 'Stock', icono: Package, requierePlanPro: false },
  { id: 'movimientos', nombre: 'Movimientos', icono: ArrowUpDown, requierePlanPro: false },
  { id: 'bodegas', nombre: 'Bodegas', icono: Warehouse, requierePlanPro: true },
];

export function InventarioPage() {
  const { usuario } = useAuth();
  const [tabActual, setTabActual] = useState<TabId>('stock');

  // Determinar si el usuario tiene acceso a bodegas (Pro o Enterprise)
  const planUsuario = usuario?.tenantPlan?.toLowerCase() || 'basico';
  const tienePlanPro = planUsuario === 'pro' || planUsuario === 'enterprise';

  // Filtrar tabs segun el plan
  const tabsDisponibles = TABS.filter((tab) => !tab.requierePlanPro || tienePlanPro);

  const renderTab = () => {
    switch (tabActual) {
      case 'stock':
        return <StockTab />;
      case 'movimientos':
        return <MovimientosTab />;
      case 'bodegas':
        return tienePlanPro ? <BodegasTab /> : null;
      default:
        return <StockTab />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Inventario</h1>
        <p className="text-gray-600">Gestiona tu stock, movimientos y bodegas</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-4" aria-label="Tabs">
          {tabsDisponibles.map((tab) => {
            const Icono = tab.icono;
            const esActivo = tabActual === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setTabActual(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  esActivo
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icono size={18} />
                {tab.nombre}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Contenido del tab */}
      <div>{renderTab()}</div>
    </div>
  );
}
