import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

// Mapeo de rutas a nombres legibles
const ROUTE_NAMES: Record<string, string> = {
  dashboard: 'Dashboard',
  productos: 'Productos',
  nuevo: 'Nuevo',
  categorias: 'Categorias',
  clientes: 'Clientes',
  detalle: 'Detalle',
  pedidos: 'Pedidos',
  inventario: 'Inventario',
  chat: 'Chat IA',
  usuarios: 'Usuarios',
  configuracion: 'Configuracion',
  movimientos: 'Movimientos',
};

interface BreadcrumbItem {
  label: string;
  path: string;
  isLast: boolean;
}

export function Breadcrumb() {
  const location = useLocation();

  // Ignorar rutas de auth y landing
  if (
    location.pathname.startsWith('/login') ||
    location.pathname.startsWith('/registro') ||
    location.pathname.startsWith('/verificar') ||
    location.pathname.startsWith('/email-enviado') ||
    location.pathname === '/'
  ) {
    return null;
  }

  const pathParts = location.pathname.split('/').filter(Boolean);

  // No mostrar breadcrumb si solo hay una parte (ej: /dashboard)
  if (pathParts.length <= 1) {
    return null;
  }

  const breadcrumbs: BreadcrumbItem[] = pathParts.map((part, index) => {
    const path = '/' + pathParts.slice(0, index + 1).join('/');
    const isLast = index === pathParts.length - 1;

    // Si es un ID numerico, mostrar como "Detalle" o "Editar"
    const isNumericId = /^\d+$/.test(part);
    let label = isNumericId ? 'Detalle' : ROUTE_NAMES[part] || part;

    return { label, path, isLast };
  });

  if (breadcrumbs.length === 0) return null;

  return (
    <nav className="flex items-center gap-2 text-sm text-gray-600 mb-4">
      <Link
        to="/dashboard"
        className="flex items-center gap-1 hover:text-blue-600 transition-colors"
      >
        <Home size={16} />
        <span className="sr-only">Inicio</span>
      </Link>

      {breadcrumbs.map((crumb) => (
        <div key={crumb.path} className="flex items-center gap-2">
          <ChevronRight size={16} className="text-gray-400" />
          {crumb.isLast ? (
            <span className="font-medium text-gray-900">{crumb.label}</span>
          ) : (
            <Link to={crumb.path} className="hover:text-blue-600 transition-colors">
              {crumb.label}
            </Link>
          )}
        </div>
      ))}
    </nav>
  );
}
