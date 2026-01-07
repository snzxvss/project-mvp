import { useNavigate } from 'react-router-dom';
import { LogOut, User } from 'lucide-react';
import { useSuperAdminAuth } from '../../context/SuperAdminAuthContext';

export function SuperAdminHeader() {
  const { user, logout } = useSuperAdminAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/super-admin/login');
  };

  return (
    <header className="h-16 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-6">
      <div>
        <h1 className="text-lg font-semibold text-white">Panel de Administracion</h1>
      </div>

      <div className="flex items-center gap-4">
        {/* User info */}
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-purple-600 flex items-center justify-center">
            <User size={18} className="text-white" />
          </div>
          <div className="text-sm">
            <p className="text-white font-medium">{user?.nombre}</p>
            <p className="text-gray-400 text-xs">{user?.email}</p>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          title="Cerrar sesion"
        >
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );
}
