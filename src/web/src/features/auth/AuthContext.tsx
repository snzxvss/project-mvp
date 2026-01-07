import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '@/services/authService';
import { UsuarioAutenticado, LoginDto, RegistroDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

interface AuthContextType {
  usuario: UsuarioAutenticado | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (dto: LoginDto) => Promise<void>;
  registro: (dto: RegistroDto) => Promise<void>;
  logout: () => Promise<void>;
  refrescarUsuario: () => Promise<void>;
  error: string | null;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioAutenticado | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Verificar autenticacion al cargar
  useEffect(() => {
    const verificarAuth = async () => {
      try {
        // Usar validarORefrescarToken que intenta refresh si el token expiro
        const usuarioValidado = await authService.validarORefrescarToken();
        setUsuario(usuarioValidado);
      } catch {
        // Si falla completamente, limpiar sesion
        authService.limpiarSesion();
        setUsuario(null);
      } finally {
        setIsLoading(false);
      }
    };

    verificarAuth();
  }, []);

  // Sincronizar sesion entre pestañas
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'token') {
        if (e.newValue === null) {
          // Token eliminado en otra pestaña -> cerrar sesion aqui tambien
          setUsuario(null);
        } else if (e.newValue && !usuario) {
          // Token agregado en otra pestaña -> recargar usuario
          const usuarioGuardado = authService.getUsuarioGuardado();
          if (usuarioGuardado) {
            setUsuario(usuarioGuardado);
          }
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [usuario]);

  const login = async (dto: LoginDto) => {
    setError(null);
    setIsLoading(true);
    try {
      const result = await authService.login(dto);
      setUsuario(result.usuario);
      notificar.exito(`Bienvenido, ${result.usuario.nombre}`);
      navigate('/dashboard');
    } catch (err) {
      const mensaje = getErrorMessage(err);
      setError(mensaje);
      notificar.error(mensaje);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const registro = async (dto: RegistroDto) => {
    setError(null);
    setIsLoading(true);
    try {
      const result = await authService.registro(dto);
      // NO hacemos login automatico - el usuario debe verificar su email
      notificar.exito(result.mensaje);
      navigate(`/email-enviado?email=${encodeURIComponent(result.email)}`);
    } catch (err) {
      const mensaje = getErrorMessage(err);
      setError(mensaje);
      notificar.error(mensaje);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authService.logout();
      setUsuario(null);
      notificar.info('Sesion cerrada');
      navigate('/login');
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => setError(null);

  const refrescarUsuario = async () => {
    try {
      // Forzar refresh para obtener datos actualizados (plan, permisos, etc.)
      const usuarioActualizado = await authService.forzarRefresh();
      setUsuario(usuarioActualizado);
    } catch (err) {
      console.error('Error refrescando usuario:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        isAuthenticated: !!usuario,
        isLoading,
        login,
        registro,
        logout,
        refrescarUsuario,
        error,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
}
