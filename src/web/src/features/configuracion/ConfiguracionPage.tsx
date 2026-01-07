import { useState } from 'react';
import { Building, Settings, Crown } from 'lucide-react';
import { EmpresaTab } from './EmpresaTab';
import { PreferenciasTab } from './PreferenciasTab';
import { SuscripcionTab } from './SuscripcionTab';

type Tab = 'empresa' | 'preferencias' | 'suscripcion';

export function ConfiguracionPage() {
  const [tabActivo, setTabActivo] = useState<Tab>('empresa');

  const tabs = [
    { id: 'empresa' as Tab, nombre: 'Empresa', icono: Building },
    { id: 'preferencias' as Tab, nombre: 'Preferencias', icono: Settings },
    { id: 'suscripcion' as Tab, nombre: 'Suscripcion', icono: Crown },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configuracion</h1>
        <p className="text-gray-600">Administra los datos y preferencias de tu empresa</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            {tabs.map((tab) => {
              const Icono = tab.icono;
              const activo = tabActivo === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setTabActivo(tab.id)}
                  className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                    activo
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

        <div className="p-6">
          {tabActivo === 'empresa' && <EmpresaTab />}
          {tabActivo === 'preferencias' && <PreferenciasTab />}
          {tabActivo === 'suscripcion' && <SuscripcionTab />}
        </div>
      </div>
    </div>
  );
}
