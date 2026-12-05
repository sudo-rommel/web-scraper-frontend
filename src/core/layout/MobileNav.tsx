import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Database, Server, CircleDollarSign, FileSpreadsheet, ShoppingCart, Sun, Moon } from 'lucide-react';
import { useTheme } from '../theme/ThemeContext';

export const MobileNav = () => {
  const { theme, toggleTheme } = useTheme();

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center flex-1 h-12 text-[11px] font-medium transition-colors ${
      isActive
        ? 'text-zinc-950 dark:text-zinc-50 font-semibold'
        : 'text-zinc-600 dark:text-zinc-400'
    }`;

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 bg-zinc-50 dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 z-40 px-2 flex items-center justify-around h-14">
      <NavLink to="/" className={mobileLinkClass}>
        <LayoutDashboard size={20} />
        <span className="mt-0.5">Inicio</span>
      </NavLink>

      <NavLink to="/products" className={mobileLinkClass}>
        <Database size={20} />
        <span className="mt-0.5">Objetivos</span>
      </NavLink>

      <NavLink to="/quotes" className={mobileLinkClass}>
        <ShoppingCart size={20} />
        <span className="mt-0.5">Canasta</span>
      </NavLink>

      <NavLink to="/vendors" className={mobileLinkClass}>
        <Server size={20} />
        <span className="mt-0.5">Tiendas</span>
      </NavLink>

      <NavLink to="/currencies" className={mobileLinkClass}>
        <CircleDollarSign size={20} />
        <span className="mt-0.5">Divisas</span>
      </NavLink>

      <NavLink to="/b2b" className={mobileLinkClass}>
        <FileSpreadsheet size={20} />
        <span className="mt-0.5">B2B</span>
      </NavLink>

      <button
        type="button"
        onClick={toggleTheme}
        className="flex flex-col items-center justify-center flex-1 h-12 text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
        title="Cambiar tema"
      >
        {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
        <span className="mt-0.5">{theme === 'dark' ? 'Oscuro' : 'Claro'}</span>
      </button>
    </nav>
  );
};
