import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from './AuthContext';
import type { UserRole } from './AuthContext';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', fontFamily: 'monospace', letterSpacing: '2px' }}>
        VERIFICANDO CREDENCIALES Y ROLES EN BASE DE DATOS...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="sharp-panel" style={{ maxWidth: '640px', margin: '4rem auto', borderColor: 'var(--alert-red)', textAlign: 'center', padding: '2.5rem' }}>
        <ShieldAlert size={48} color="var(--alert-red)" style={{ margin: '0 auto 1rem' }} />
        <h2 style={{ color: 'var(--alert-red)', letterSpacing: '2px', marginBottom: '0.75rem' }}>
          403 // ACCESO RESTRINGIDO POR ROL
        </h2>
        <p style={{ color: '#ccc', marginBottom: '1rem', fontSize: '0.9rem' }}>
          Tu cuenta <strong>{user.username}</strong> tiene el rol actual{' '}
          <span className="panel-chip warning">{user.role}</span>, el cual no tiene autorización para acceder a este módulo.
        </p>
        <p style={{ color: '#888', fontSize: '0.8rem', fontFamily: 'monospace' }}>
          Roles autorizados: {allowedRoles.join(' / ')}
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
