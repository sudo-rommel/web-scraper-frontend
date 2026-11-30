import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Shield, LogOut, AlertTriangle } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { SystemGuideModal } from '../components/SystemGuideModal';
import { NotificationBell } from '../components/NotificationBell';
import { useAuth } from '../auth/AuthContext';

export const MainLayout = () => {
  const { user, logout, roleNotice, clearRoleNotice } = useAuth();
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  useEffect(() => {
    const handleOpen = () => setIsGuideOpen(true);
    window.addEventListener('open-system-guide', handleOpen);
    return () => window.removeEventListener('open-system-guide', handleOpen);
  }, []);

  const roleColor =
    user?.role === 'ADMIN' ? 'var(--accent)' : user?.role === 'ANALYST' ? '#ffb74d' : '#aaaaaa';

  return (
    <div className="app-layout">
      <Sidebar onOpenGuide={() => setIsGuideOpen(true)} />
      <main className="main-content" style={{ paddingTop: '1.25rem' }}>
        {/* Barra superior transversal: Campana de Alertas SSE + Identidad/Rol en tiempo real */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '1.25rem',
            paddingBottom: '0.75rem',
            borderBottom: '1px solid #1a1a1a',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.75rem', color: '#888', fontFamily: 'monospace' }}>
            <span className="status-indicator online-pulse"></span>
            <span>CIRION INTELLIGENCE PLATFORM // SESIÓN ACTIVA</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <NotificationBell />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: '#0d0d0d',
                border: `1px solid ${roleColor}`,
                padding: '0.35rem 0.75rem',
                fontSize: '0.76rem',
              }}
              title="Rol validado en tiempo real desde tabla users"
            >
              <Shield size={14} color={roleColor} />
              <span style={{ color: '#fff', fontWeight: 700 }}>{user?.username}</span>
              <span
                style={{
                  color: roleColor,
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  borderLeft: '1px solid #333',
                  paddingLeft: '0.5rem',
                }}
              >
                {user?.role}
              </span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="sharp-btn danger"
              style={{ padding: '0.4rem 0.7rem', fontSize: '0.72rem', borderColor: '#444', color: '#ccc', boxShadow: 'none' }}
              title="Cerrar sesión"
            >
              <LogOut size={14} /> Salir
            </button>
          </div>
        </div>

        {/* Aviso en tiempo real si cambió el rol o se bloqueó una acción 403 */}
        {roleNotice && (
          <div
            style={{
              background: 'rgba(255, 183, 77, 0.1)',
              border: '1px solid #ffb74d',
              color: '#ffb74d',
              padding: '0.75rem 1rem',
              marginBottom: '1.25rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.82rem',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle size={16} /> {roleNotice}
            </span>
            <button onClick={clearRoleNotice} style={{ background: 'transparent', border: 'none', color: '#ffb74d', cursor: 'pointer' }}>✕</button>
          </div>
        )}

        <Outlet />
      </main>
      <SystemGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </div>
  );
};
