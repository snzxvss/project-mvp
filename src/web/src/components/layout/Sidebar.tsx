import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Users,
  ShoppingCart,
  Warehouse,
  MessageSquare,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '@/features/auth';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const menuItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/productos', icon: Package, label: 'Productos' },
  { to: '/categorias', icon: FolderTree, label: 'Categorias' },
  { to: '/clientes', icon: Users, label: 'Clientes' },
  { to: '/pedidos', icon: ShoppingCart, label: 'Pedidos' },
  { to: '/inventario', icon: Warehouse, label: 'Inventario' },
  { to: '/chat', icon: MessageSquare, label: 'Chat IA' },
];

const adminItems = [
  { to: '/usuarios', icon: Users, label: 'Usuarios', roles: ['admin', 'superadmin'] },
  { to: '/configuracion', icon: Settings, label: 'Configuracion', roles: ['admin', 'superadmin'] },
];

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { usuario, logout } = useAuth();

  const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${
      isActive
        ? 'bg-blue-50 text-blue-700 font-medium'
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`;

  return (
    <>
      {/* Overlay mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-white border-r border-gray-200 z-50 transform transition-transform duration-200 lg:translate-x-0 flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-200">
          <h1 className="text-xl font-bold text-gray-900">MVP</h1>
          <button
            onClick={onClose}
            className="lg:hidden p-2 text-gray-500 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tenant info */}
        <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
          <p className="text-xs text-gray-500">Empresa</p>
          <p className="font-medium text-gray-900 truncate">{usuario?.tenantNombre}</p>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Menu
          </p>
          {menuItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={navLinkClasses}
              onClick={onClose}
            >
              <item.icon size={20} />
              {item.label}
            </NavLink>
          ))}

          {/* Admin items */}
          {usuario && ['admin', 'superadmin'].includes(usuario.rol) && (
            <>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mt-6 mb-3">
                Administracion
              </p>
              {adminItems
                .filter((item) => item.roles.includes(usuario.rol))
                .map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={navLinkClasses}
                    onClick={onClose}
                  >
                    <item.icon size={20} />
                    {item.label}
                  </NavLink>
                ))}
            </>
          )}
        </nav>

        {/* User section */}
        <div className="mt-auto p-4 border-t border-gray-200 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold">
              {usuario?.nombre?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 truncate">{usuario?.nombre}</p>
              <p className="text-sm text-gray-500 truncate">{usuario?.rol}</p>
            </div>
            <button
              onClick={logout}
              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Cerrar sesión"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
