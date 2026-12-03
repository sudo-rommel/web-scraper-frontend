import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { SystemGuideModal } from '../components/SystemGuideModal';

export const MainLayout = () => {
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  useEffect(() => {
    const handleOpen = () => setIsGuideOpen(true);
    window.addEventListener('open-system-guide', handleOpen);
    return () => window.removeEventListener('open-system-guide', handleOpen);
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 flex flex-col md:flex-row">
      {/* Mobile Top Header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <img src="/sw-isotipo.webp" alt="SpiderWeb" className="w-7 h-7 object-contain" />
          <div>
            <span className="font-bold text-xs tracking-tight text-zinc-950 dark:text-zinc-50 block leading-tight">
              SpiderWeb
            </span>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono block leading-tight">
              Voyant / Cirion Tech
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsGuideOpen(true)}
          className="text-xs px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 font-mono text-zinc-600 dark:text-zinc-400"
        >
          Guía
        </button>
      </header>

      {/* Sidebar Desktop */}
      <Sidebar onOpenGuide={() => setIsGuideOpen(true)} />

      {/* Main Content Area */}
      <main className="flex-1 md:pl-60 pb-20 md:pb-6 min-h-screen">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      <MobileNav />

      {/* Guía Modal */}
      <SystemGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </div>
  );
};
