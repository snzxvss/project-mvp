import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  Globe,
  MessageCircle,
  FileText,
  Package,
  Shield,
} from 'lucide-react';

const navItems = [
  { to: '/super-admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/super-admin/tenants', icon: Building2, label: 'Tenants' },
  { to: '/super-admin/planes', icon: Package, label: 'Planes' },
  { to: '/super-admin/pagos', icon: CreditCard, label: 'Pagos' },
  { to: '/super-admin/brightdata', icon: Globe, label: 'Bright Data' },
  { to: '/super-admin/whatsapp', icon: MessageCircle, label: 'WhatsApp' },
  { to: '/super-admin/audit', icon: FileText, label: 'Auditoria' },
];

export function SuperAdminSidebar() {
  return (
    <aside className="w-64 bg-gray-800 border-r border-gray-700 flex flex-col">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-gray-700">
        <Shield className="h-8 w-8 text-purple-500" />
        <span className="ml-3 text-xl font-bold text-white">Super Admin</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4">
        <ul className="space-y-1 px-3">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`
                }
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-700">
        <p className="text-xs text-gray-500 text-center">
          MVP Super Admin Panel
        </p>
      </div>
    </aside>
  );
}
