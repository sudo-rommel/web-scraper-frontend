import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileSpreadsheet, Plus, Trash2, ExternalLink, RefreshCw, 
  ShoppingCart, Check, AlertCircle, Image as ImageIcon,
  Calculator, Layers, X
} from 'lucide-react';
import { quoteService } from '../services/quoteService';
import type { QuoteProject, QuoteItem } from '../types';

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export const QuotesPage: React.FC = () => {
  const [projects, setProjects] = useState<QuoteProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [currentProject, setCurrentProject] = useState<QuoteProject | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [exporting, setExporting] = useState<boolean>(false);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [newProjectForm, setNewProjectForm] = useState({
    project_name: '',
    client_name: 'Cirion Technologies / Interno',
    notes: ''
  });

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  const loadData = useCallback(async (selectId?: number) => {
    try {
      setLoading(true);
      const [allProjects, activeProj] = await Promise.all([
        quoteService.getProjects(),
        quoteService.getActiveProject()
      ]);
      setProjects(allProjects);

      const targetId = selectId || selectedProjectId || activeProj.project_id;
      setSelectedProjectId(targetId);

      const detail = allProjects.find(p => p.project_id === targetId) || activeProj;
      setCurrentProject(detail);
    } catch (err) {
      console.error(err);
      showToast('Error cargando proyectos de cotización.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectProject = async (id: number) => {
    setSelectedProjectId(id);
    try {
      const proj = await quoteService.getProject(id);
      setCurrentProject(proj);
    } catch {
      showToast('Error al cargar proyecto seleccionado.', 'error');
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectForm.project_name.trim()) return;

    try {
      const created = await quoteService.createProject(newProjectForm);
      showToast(`Proyecto '${created.project_name}' creado.`, 'success');
      setIsNewProjectModalOpen(false);
      setNewProjectForm({ project_name: '', client_name: 'Cirion Technologies / Interno', notes: '' });
      await loadData(created.project_id);
    } catch {
      showToast('Error al crear proyecto.', 'error');
    }
  };

  const handleUpdateItem = async (itemId: number, data: Partial<QuoteItem>) => {
    if (!currentProject) return;
    try {
      const updated = await quoteService.updateItem(currentProject.project_id, itemId, data);
      setCurrentProject(updated);
      setProjects(prev => prev.map(p => p.project_id === updated.project_id ? updated : p));
    } catch {
      showToast('Error actualizando ítem.', 'error');
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    if (!currentProject) return;
    try {
      const updated = await quoteService.deleteItem(currentProject.project_id, itemId);
      setCurrentProject(updated);
      setProjects(prev => prev.map(p => p.project_id === updated.project_id ? updated : p));
      showToast('Ítem retirado de la cotización.', 'info');
    } catch {
      showToast('Error eliminando ítem.', 'error');
    }
  };

  const handleExportExcel = async () => {
    if (!currentProject) return;
    try {
      setExporting(true);
      const safeName = currentProject.project_name.replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `Cotizacion_COT_${currentProject.project_id.toString().padStart(4, '0')}_${safeName}.xlsx`;
      await quoteService.exportExcel(currentProject.project_id, filename);
      showToast('Excel formal generado y descargado con éxito.', 'success');
    } catch {
      showToast('Error al exportar archivo Excel.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      transition={{ duration: 0.2 }}
      className="max-w-7xl mx-auto p-4 md:p-8 space-y-6"
    >
      {/* Toast Notifications */}
      <div className="fixed top-4 right-4 z-50 space-y-2 pointer-events-none">
        {toasts.map(t => (
          <div 
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded text-xs font-medium border shadow-lg flex items-center gap-2 ${
              t.type === 'success'
                ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
                : t.type === 'error'
                ? 'text-red-500 bg-red-500/10 border-red-500/20'
                : 'text-zinc-950 bg-white dark:bg-zinc-900 dark:text-zinc-50 border-zinc-200 dark:border-zinc-800'
            }`}
          >
            {t.type === 'success' ? <Check size={14} /> : <AlertCircle size={14} />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400 font-mono">
              GESTIÓN DE COMPRAS Y ADQUISICIONES
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300">
              SPRINT 2 / CANASTA
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 flex items-center gap-2 mt-0.5">
            <ShoppingCart size={22} className="text-zinc-700 dark:text-zinc-300" />
            Canasta & Proyectos de Cotización
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Modulador comercial de precios, flete, márgenes y generador de Excel formal con fórmulas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadData()}
            className="h-10 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 transition-colors"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refrescar</span>
          </button>

          <button
            type="button"
            onClick={() => setIsNewProjectModalOpen(true)}
            className="h-10 px-3.5 inline-flex items-center gap-2 text-xs font-semibold rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 transition-colors"
          >
            <Plus size={15} />
            <span>Nuevo Proyecto</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exporting || !currentProject || currentProject.items.length === 0}
            className="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold rounded bg-zinc-950 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200 disabled:opacity-40 transition-colors"
          >
            <FileSpreadsheet size={15} />
            <span>{exporting ? 'Generando...' : 'Exportar Excel (.xlsx)'}</span>
          </button>
        </div>
      </div>

      {/* Project Selector Bar */}
      <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <Layers size={18} className="text-zinc-400 shrink-0" />
          <div className="min-w-0 flex-1">
            <span className="text-[10px] uppercase font-mono text-zinc-400 block">
              Proyecto Seleccionado:
            </span>
            <select
              value={selectedProjectId || ''}
              onChange={e => handleSelectProject(Number(e.target.value))}
              className="h-9 px-2.5 text-xs font-semibold bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 focus:outline-none w-full sm:w-80"
            >
              {projects.map(p => (
                <option key={p.project_id} value={p.project_id}>
                  COT-{p.project_id.toString().padStart(4, '0')} • {p.project_name} ({p.items.length} ítems)
                </option>
              ))}
            </select>
          </div>
        </div>

        {currentProject && (
          <div className="flex flex-wrap gap-4 text-xs font-mono text-zinc-500 dark:text-zinc-400">
            <div>
              <span className="text-[10px] uppercase text-zinc-400 block">Cliente / Sede</span>
              <span className="font-semibold text-zinc-950 dark:text-zinc-50">{currentProject.client_name}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-zinc-400 block">Estado</span>
              <span className="px-2 py-0.5 rounded text-[11px] font-bold border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300">
                {currentProject.status}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-zinc-400 block">Ítems</span>
              <span className="font-semibold text-zinc-950 dark:text-zinc-50">{currentProject.items.length} registrados</span>
            </div>
          </div>
        )}
      </div>

      {/* Main Items Table (Desktop) */}
      <div className="hidden md:block bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-semibold">
              <th className="py-2.5 px-4">Ítem</th>
              <th className="py-2.5 px-4">Hardware / Descripción</th>
              <th className="py-2.5 px-4">Tienda Fuente</th>
              <th className="py-2.5 px-3 text-center">Cant.</th>
              <th className="py-2.5 px-3 text-right">Costo Unit.</th>
              <th className="py-2.5 px-3 text-right">Flete ($)</th>
              <th className="py-2.5 px-3 text-center">Margen %</th>
              <th className="py-2.5 px-3 text-right">P. Unit. Venta</th>
              <th className="py-2.5 px-4 text-right">Subtotal</th>
              <th className="py-2.5 px-3 text-center">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {!currentProject || currentProject.items.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-12 text-center text-zinc-400">
                  <ShoppingCart size={32} className="mx-auto mb-2 opacity-40" />
                  <p className="font-medium text-zinc-950 dark:text-zinc-100">La canasta de esta cotización está vacía</p>
                  <p className="text-xs text-zinc-400 mt-1">
                    Ve al <strong>Dashboard</strong> y haz clic en <strong>"+ Canasta"</strong> en cualquier oferta para añadirla aquí.
                  </p>
                </td>
              </tr>
            ) : (
              currentProject.items.map((item, index) => (
                <tr key={item.item_id} className="hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 transition-colors">
                  <td className="py-2.5 px-4 font-mono text-zinc-400">#{index + 1}</td>
                  <td className="py-2.5 px-4 max-w-sm">
                    <div className="flex items-center gap-2.5">
                      <div 
                        onClick={() => item.image_url && setPreviewImage({ url: item.image_url, title: item.product_name })}
                        className="w-8 h-8 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex items-center justify-center shrink-0 overflow-hidden p-0.5 cursor-pointer"
                        title="Ver imagen"
                      >
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.product_name} className="w-full h-full object-contain" />
                        ) : (
                          <ImageIcon size={14} className="text-zinc-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-zinc-950 dark:text-zinc-50 block truncate">
                          {item.product_name}
                        </span>
                        {item.offer_title && item.offer_title !== item.product_name && (
                          <span className="text-[11px] text-zinc-500 truncate block">
                            {item.offer_title}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="font-mono text-xs px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                      {item.vendor_name || 'Desconocido'}
                    </span>
                    {item.product_url && (
                      <a href={item.product_url} target="_blank" rel="noreferrer" className="ml-1 text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 inline-block align-middle">
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <input 
                      type="number" 
                      min="1"
                      value={item.quantity}
                      onChange={e => handleUpdateItem(item.item_id, { quantity: parseInt(e.target.value) || 1 })}
                      className="w-14 h-8 px-1.5 text-center font-mono tabular-nums text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded"
                    />
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    ${item.unit_cost_usd.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <input 
                      type="number" 
                      step="0.5"
                      min="0"
                      value={item.shipping_usd}
                      onChange={e => handleUpdateItem(item.item_id, { shipping_usd: parseFloat(e.target.value) || 0 })}
                      className="w-16 h-8 px-1 text-right font-mono tabular-nums text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded"
                    />
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <div className="inline-flex items-center gap-1">
                      <input 
                        type="number" 
                        step="1"
                        min="0"
                        value={item.margin_percentage}
                        onChange={e => handleUpdateItem(item.item_id, { margin_percentage: parseFloat(e.target.value) || 0 })}
                        className="w-14 h-8 px-1 text-center font-mono tabular-nums text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded"
                      />
                      <span className="text-zinc-400 text-xs font-mono">%</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-zinc-950 dark:text-zinc-50">
                    ${item.unit_price_usd.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-zinc-950 dark:text-zinc-50">
                    ${item.subtotal_usd.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.item_id)}
                      className="h-8 w-8 inline-flex items-center justify-center rounded text-red-500 hover:bg-red-500/10 transition-colors"
                      title="Eliminar de la cotización"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Items Cards (< md) */}
      <div className="md:hidden space-y-3">
        {!currentProject || currentProject.items.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-400 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded">
            No hay ítems en la canasta de esta cotización.
          </div>
        ) : (
          currentProject.items.map((item, index) => (
            <div 
              key={item.item_id}
              className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-4 space-y-3"
            >
              <div className="flex items-start gap-3">
                <div 
                  onClick={() => item.image_url && setPreviewImage({ url: item.image_url, title: item.product_name })}
                  className="w-12 h-12 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex items-center justify-center shrink-0 overflow-hidden p-1"
                >
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.product_name} className="w-full h-full object-contain" />
                  ) : (
                    <ImageIcon size={18} className="text-zinc-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-zinc-400">Ítem #{index + 1} • {item.vendor_name}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.item_id)}
                      className="text-red-500 p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <h3 className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">
                    {item.product_name}
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-zinc-400 block uppercase">Cant.</span>
                  <input 
                    type="number" 
                    min="1"
                    value={item.quantity}
                    onChange={e => handleUpdateItem(item.item_id, { quantity: parseInt(e.target.value) || 1 })}
                    className="w-full h-9 px-1 text-center bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 block uppercase">Margen %</span>
                  <input 
                    type="number" 
                    value={item.margin_percentage}
                    onChange={e => handleUpdateItem(item.item_id, { margin_percentage: parseFloat(e.target.value) || 0 })}
                    className="w-full h-9 px-1 text-center bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 block uppercase">Subtotal</span>
                  <div className="h-9 flex items-center justify-end font-bold text-zinc-950 dark:text-zinc-50">
                    ${item.subtotal_usd.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Financial Breakdown Card (Resumen de Totales) */}
      {currentProject && currentProject.items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded space-y-3">
            <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-50 uppercase tracking-wider flex items-center gap-2">
              <Calculator size={15} /> Fórmulas y Memoria de Cálculo Comercial
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              El precio unitario de venta se calcula de forma automática mediante la fórmula:<br />
              <code className="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-mono text-[11px] text-zinc-950 dark:text-zinc-100">
                Precio Venta = (Costo Unitario + Flete) × (1 + Margen% / 100)
              </code>
            </p>
            <div className="pt-2 flex flex-wrap gap-4 text-xs font-mono">
              <div className="p-2.5 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 block uppercase">Costo Base Acumulado</span>
                <span className="font-bold text-sm">${currentProject.total_cost_usd.toFixed(2)}</span>
              </div>
              <div className="p-2.5 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 block uppercase">Flete Total</span>
                <span className="font-bold text-sm">${currentProject.total_shipping_usd.toFixed(2)}</span>
              </div>
              <div className="p-2.5 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 block uppercase">Margen Bruto Proyectado</span>
                <span className="font-bold text-sm text-emerald-500">
                  +${(currentProject.subtotal_usd - currentProject.total_cost_usd - currentProject.total_shipping_usd).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Liquidación Final */}
          <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded flex flex-col justify-between space-y-3">
            <div>
              <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-50 uppercase tracking-wider mb-3">
                Liquidación de Cotización
              </h3>
              <div className="space-y-2 text-xs font-mono">
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Subtotal Venta:</span>
                  <span className="font-semibold text-zinc-950 dark:text-zinc-50">${currentProject.subtotal_usd.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>IGV (18%):</span>
                  <span className="font-semibold text-zinc-950 dark:text-zinc-50">${currentProject.tax_usd.toFixed(2)}</span>
                </div>
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex justify-between items-baseline">
                  <span className="font-bold text-sm text-zinc-950 dark:text-zinc-50">TOTAL FINAL:</span>
                  <div className="text-right">
                    <div className="text-xl font-bold font-mono text-zinc-950 dark:text-zinc-50">
                      ${currentProject.total_usd.toFixed(2)} <span className="text-xs font-normal text-zinc-400">USD</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exporting}
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded text-xs font-semibold bg-zinc-950 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
            >
              <FileSpreadsheet size={16} />
              <span>{exporting ? 'Generando Excel...' : 'Descargar Expediente Excel'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal Nuevo Proyecto */}
      <AnimatePresence>
        {isNewProjectModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg w-full max-w-md p-6 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  Crear Nuevo Proyecto de Cotización
                </h2>
                <button type="button" onClick={() => setIsNewProjectModalOpen(false)} className="text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50">
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleCreateProject} className="space-y-3.5">
                <div>
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                    Nombre del Proyecto *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Renovación Core Switches Datacenter Lurín"
                    value={newProjectForm.project_name}
                    onChange={e => setNewProjectForm({ ...newProjectForm, project_name: e.target.value })}
                    className="w-full h-10 px-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                    Cliente / Sede
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Cirion Technologies"
                    value={newProjectForm.client_name}
                    onChange={e => setNewProjectForm({ ...newProjectForm, client_name: e.target.value })}
                    className="w-full h-10 px-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                    Notas u Observaciones
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Detalles de requerimiento..."
                    value={newProjectForm.notes}
                    onChange={e => setNewProjectForm({ ...newProjectForm, notes: e.target.value })}
                    className="w-full p-2.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 focus:outline-none font-mono resize-none"
                  />
                </div>

                <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNewProjectModalOpen(false)}
                    className="h-10 px-4 text-xs font-medium rounded border border-zinc-200 dark:border-zinc-800"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="h-10 px-4 text-xs font-semibold rounded bg-zinc-950 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
                  >
                    Crear Proyecto
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Preview Imagen */}
      <AnimatePresence>
        {previewImage && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
            onClick={() => setPreviewImage(null)}
          >
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg max-w-md w-full p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 truncate">{previewImage.title}</span>
                <button type="button" onClick={() => setPreviewImage(null)} className="text-zinc-400">
                  <X size={16} />
                </button>
              </div>
              <div className="h-64 flex items-center justify-center bg-white dark:bg-zinc-950 rounded p-2">
                <img src={previewImage.url} alt={previewImage.title} className="max-h-full max-w-full object-contain" />
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

