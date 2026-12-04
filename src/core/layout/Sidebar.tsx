import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Database, Server, CircleDollarSign, FileSpreadsheet, ShoppingCart, Bell, Sun, Moon, HelpCircle } from 'lucide-react';
import { useTheme } from '../theme/ThemeContext';

interface SidebarProps {
  onOpenGuide?: () => void;
}

export const Sidebar = ({ onOpenGuide }: SidebarProps) => {
  const { theme, toggleTheme } = useTheme();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium transition-colors h-10 ${
      isActive
        ? 'bg-zinc-100 text-zinc-950 font-semibold dark:bg-zinc-800 dark:text-zinc-50'
        : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:text-zinc-50 dark:hover:bg-zinc-900'
    }`;

  return (
    <aside className="hidden md:flex flex-col w-60 fixed inset-y-0 left-0 bg-zinc-50 dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 z-30">
      {/* Brand Header with Logo */}
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
        <img 
          src="/sw-isotipo.webp" 
          alt="SpiderWeb Logo" 
          className="w-8 h-8 object-contain shrink-0" 
        />
        <div className="min-w-0 flex-1">
          <h1 className="text-sm font-bold tracking-tight text-zinc-950 dark:text-zinc-50 truncate">
            SpiderWeb
          </h1>
          <span className="text-[10px] uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400 block truncate font-mono">
            Voyant / Cirion Tech
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        <NavLink to="/" className={navLinkClass}>
          <LayoutDashboard size={18} className="shrink-0" />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/products" className={navLinkClass}>
          <Database size={18} className="shrink-0" />
          <span>Términos & Objetivos</span>
        </NavLink>

        <NavLink to="/quotes" className={navLinkClass}>
          <ShoppingCart size={18} className="shrink-0" />
          <span>Canasta & Cotizaciones</span>
        </NavLink>

        <NavLink to="/alerts" className={navLinkClass}>
          <Bell size={18} className="shrink-0" />
          <span>Alertas</span>
        </NavLink>

        <NavLink to="/vendors" className={navLinkClass}>
          <Server size={18} className="shrink-0" />
          <span>Proveedores</span>
        </NavLink>

        <NavLink to="/currencies" className={navLinkClass}>
          <CircleDollarSign size={18} className="shrink-0" />
          <span>Divisas & FX</span>
        </NavLink>

        <NavLink to="/b2b" className={navLinkClass}>
          <FileSpreadsheet size={18} className="shrink-0" />
          <span>Ingesta B2B</span>
        </NavLink>
      </nav>

      {/* Footer / Controls */}
      <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 space-y-1">
        {onOpenGuide && (
          <button
            type="button"
            onClick={onOpenGuide}
            className="flex items-center gap-3 w-full px-3 py-2 rounded text-sm text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-50 dark:hover:bg-zinc-800 transition-colors h-10"
          >
            <HelpCircle size={18} className="shrink-0" />
            <span>Guía Operativa</span>
          </button>
        )}

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          className="flex items-center justify-between w-full px-3 py-2 rounded text-sm text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-50 dark:hover:bg-zinc-800 transition-colors h-10"
          aria-label="Cambiar tema"
        >
          <span className="flex items-center gap-3">
            {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
            <span>{theme === 'dark' ? 'Modo Oscuro' : 'Modo Claro'}</span>
          </span>
          <span className="text-xs px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 font-mono">
            {theme === 'dark' ? 'DARK' : 'LIGHT'}
          </span>
        </button>

        <div className="px-3 pt-2 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate">
          Cazador Autónomo IT
        </div>
      </div>
    </aside>
  );
};
