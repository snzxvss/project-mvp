import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { superAdminAuthApi } from '../services/superAdminApi';
import type { SuperAdminDto, SuperAdminLoginDto } from '../types';

interface SuperAdminAuthContextType {
  user: SuperAdminDto | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (dto: SuperAdminLoginDto) => Promise<void>;
  logout: () => Promise<void>;
  validarLicencia: (licencia: string) => Promise<boolean>;
}

const SuperAdminAuthContext = createContext<SuperAdminAuthContextType | null>(null);

export function SuperAdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SuperAdminDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('superadmin_token');
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      const userData = await superAdminAuthApi.me();
      setUser(userData);
    } catch {
      localStorage.removeItem('superadmin_token');
      localStorage.removeItem('superadmin_refresh_token');
      localStorage.removeItem('superadmin_user');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (dto: SuperAdminLoginDto) => {
    const response = await superAdminAuthApi.login(dto);
    localStorage.setItem('superadmin_token', response.token);
    localStorage.setItem('superadmin_refresh_token', response.refreshToken);
    localStorage.setItem('superadmin_user', JSON.stringify(response.usuario));
    setUser(response.usuario);
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('superadmin_refresh_token');
    if (refreshToken) {
      try {
        await superAdminAuthApi.logout(refreshToken);
      } catch {
        // Ignorar error de logout
      }
    }
    localStorage.removeItem('superadmin_token');
    localStorage.removeItem('superadmin_refresh_token');
    localStorage.removeItem('superadmin_user');
    setUser(null);
  };

  const validarLicencia = async (licencia: string): Promise<boolean> => {
    try {
      return await superAdminAuthApi.validarLicencia(licencia);
    } catch {
      return false;
    }
  };

  return (
    <SuperAdminAuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        validarLicencia,
      }}
    >
      {children}
    </SuperAdminAuthContext.Provider>
  );
}

export function useSuperAdminAuth() {
  const context = useContext(SuperAdminAuthContext);
  if (!context) {
    throw new Error('useSuperAdminAuth must be used within SuperAdminAuthProvider');
  }
  return context;
}
