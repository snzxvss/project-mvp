// Componente de bienvenida con sugerencias

import { Sparkles, Package, ShoppingCart, TrendingUp, Users } from 'lucide-react';

interface Props {
  onSuggestionClick: (text: string) => void;
}

const sugerencias = [
  {
    icon: Package,
    text: 'Que productos tienen bajo stock?',
    color: 'text-orange-500',
  },
  {
    icon: ShoppingCart,
    text: 'Cuales son los pedidos pendientes de hoy?',
    color: 'text-blue-500',
  },
  {
    icon: TrendingUp,
    text: 'Cuales son los productos mas vendidos este mes?',
    color: 'text-green-500',
  },
  {
    icon: Users,
    text: 'Que clientes no han comprado en 30 dias?',
    color: 'text-purple-500',
  },
];

export function ChatWelcome({ onSuggestionClick }: Props) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8">
      <div className="bg-blue-600 p-4 rounded-full mb-6">
        <Sparkles className="h-10 w-10 text-white" />
      </div>

      <h2 className="text-2xl font-bold text-gray-900 mb-2">Hola, soy tu Asistente IA</h2>
      <p className="text-gray-600 mb-8 max-w-md">
        Puedo ayudarte a consultar informacion de tu inventario, crear pedidos,
        analizar ventas y mucho mas. En que te puedo ayudar?
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
        {sugerencias.map((sug, i) => (
          <button
            key={i}
            onClick={() => onSuggestionClick(sug.text)}
            className="flex items-center gap-3 p-4 bg-white rounded-xl border border-gray-200 hover:border-blue-400 hover:shadow-md transition-all text-left"
          >
            <sug.icon className={`h-5 w-5 flex-shrink-0 ${sug.color}`} />
            <span className="text-sm text-gray-700">{sug.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
