import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Database,
  Settings,
  Bell,
  Server,
  Users,
  ActivitySquare,
  HelpCircle,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

interface SidebarProps {
  onOpenGuide?: () => void;
}

export const Sidebar = ({ onOpenGuide }: SidebarProps) => {
  const { user, logout } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <img src="/sw-isologo.webp" className="logo-collapsed" alt="Icon" />
        <img src="/sw-imagotipo.webp" className="logo-expanded" alt="Scraping Web Logo" />
      </div>
      <nav className="sidebar-nav">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
          <LayoutDashboard size={20} className="nav-icon" />
          <span className="nav-text">Dashboard</span>
        </NavLink>
        <NavLink to="/products" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
          <Database size={20} className="nav-icon" />
          <span className="nav-text">Términos & Objetivos</span>
        </NavLink>

        <div className="nav-group-title">
          <span className="nav-text">ADMINISTRACIÓN</span>
        </div>

        <NavLink to="/vendors" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
          <Server size={20} className="nav-icon" />
          <span className="nav-text">Proveedores</span>
        </NavLink>
        <NavLink to="/alerts" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
          <Bell size={20} className="nav-icon" />
          <span className="nav-text">Alertas & Reglas</span>
        </NavLink>
        <NavLink to="/metrics" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
          <ActivitySquare size={20} className="nav-icon" />
          <span className="nav-text">Rendimiento & Logs</span>
        </NavLink>

        <div style={{ flexGrow: 1 }}></div>

        {onOpenGuide && (
          <button
            type="button"
            onClick={onOpenGuide}
            className="nav-item"
            style={{
              background: 'transparent',
              border: 'none',
              width: '100%',
              cursor: 'pointer',
              color: 'var(--accent)',
              textAlign: 'left',
            }}
            title="Abrir Centro de Guía y Recomendaciones"
          >
            <HelpCircle size={20} className="nav-icon" color="var(--accent)" />
            <span className="nav-text">Guía & Ayuda</span>
          </button>
        )}

        <NavLink to="/settings" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
          <Settings size={20} className="nav-icon" />
          <span className="nav-text">
            {user?.role === 'ADMIN' ? 'Usuarios, Roles & Config' : 'Configuración & Rol'}
          </span>
        </NavLink>

        <div className="nav-user" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Users size={20} className="nav-icon" color={user?.role === 'ADMIN' ? 'var(--accent)' : '#ffb74d'} />
            <span className="nav-text">
              {user?.username || 'Invitado'} ({user?.role || 'N/A'})
            </span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="nav-text"
            title="Cerrar sesión"
            style={{ background: 'transparent', border: 'none', color: '#ff6666', cursor: 'pointer', display: 'flex' }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </nav>
    </aside>
  );
};
