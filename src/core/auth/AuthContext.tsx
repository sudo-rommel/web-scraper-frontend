import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import { apiClient, AUTH_TOKEN_KEY } from '../api/apiClient';

export type UserRole = 'ADMIN' | 'ANALYST' | 'VIEWER';

export interface AuthUser {
  user_id: number;
  username: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  is_active: boolean;
  telegram_chat_id: string | null;
  email_digest_mode: 'IMMEDIATE' | 'DAILY_DIGEST';
  last_login_at: string | null;
  created_at: string | null;
  permissions: string[];
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  roleNotice: string | null;
  clearRoleNotice: () => void;
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [roleNotice, setRoleNotice] = useState<string | null>(null);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const currentToken = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!currentToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get<AuthUser>('/auth/me');
      setUser((prev) => {
        if (prev && prev.role !== res.data.role) {
          setRoleNotice(`Tu nivel de acceso cambió en tiempo real: ${prev.role} → ${res.data.role}`);
        }
        return res.data;
      });
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Sincronización de rol en tiempo real cada 8s y al enfocar la pestaña
  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      refreshUser();
    }, 8000);
    const onFocus = () => refreshUser();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [token, refreshUser]);

  useEffect(() => {
    const handleExpired = () => logout();
    const handleDenied = (e: Event) => {
      const custom = e as CustomEvent<string>;
      setRoleNotice(custom.detail || 'Acceso denegado por política de roles.');
    };
    window.addEventListener('cirion-auth-expired', handleExpired);
    window.addEventListener('cirion-permission-denied', handleDenied);
    return () => {
      window.removeEventListener('cirion-auth-expired', handleExpired);
      window.removeEventListener('cirion-permission-denied', handleDenied);
    };
  }, [logout]);

  const login = async (username: string, password: string): Promise<AuthUser> => {
    const res = await apiClient.post<{ access_token: string; user: AuthUser }>('/auth/login', {
      username,
      password,
    });
    localStorage.setItem(AUTH_TOKEN_KEY, res.data.access_token);
    setToken(res.data.access_token);
    setUser(res.data.user);
    return res.data.user;
  };

  const hasRole = (...roles: UserRole[]) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  const hasPermission = (permission: string) => {
    if (!user) return false;
    return user.permissions.includes(permission);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        roleNotice,
        clearRoleNotice: () => setRoleNotice(null),
        login,
        logout,
        refreshUser,
        hasRole,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return ctx;
};
