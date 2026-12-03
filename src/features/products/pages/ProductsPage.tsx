import React, { useState, useEffect } from 'react';
import { dashboardService } from '../../dashboard/services/dashboardService';
import { productService } from '../services/productService';
import type { Product, Brand, Category } from '../../dashboard/types';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Database, Plus, Trash2, Edit2, X, Search, Check, AlertCircle, RefreshCw 
} from 'lucide-react';

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    product_name: '',
    model_number: '',
    part_number: '',
    description: '',
    brand_id: 1,
    category_id: 1
  });

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: async () => {}
  });

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [prods, brs, cats] = await Promise.all([
        dashboardService.getProducts(),
        productService.getBrands(),
        productService.getCategories()
      ]);
      setProducts(prods);
      setBrands(brs);
      setCategories(cats);

      if (brs.length > 0 && cats.length > 0 && !editingId) {
        setFormData(prev => ({
          ...prev,
          brand_id: brs[0].brand_id,
          category_id: cats[0].category_id
        }));
      }
    } catch (err) {
      console.error(err);
      showToast("Error al cargar datos del servidor.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setFormData({
      product_name: '',
      model_number: '',
      part_number: '',
      description: '',
      brand_id: brands[0]?.brand_id || 1,
      category_id: categories[0]?.category_id || 1
    });
    setEditingId(null);
    setIsFormOpen(false);
  };

  const handleEditClick = (prod: Product) => {
    setEditingId(prod.product_id);
    setFormData({
      product_name: prod.product_name,
      model_number: prod.model_number || '',
      part_number: prod.part_number || '',
      description: prod.description || '',
      brand_id: prod.brand?.brand_id || brands[0]?.brand_id || 1,
      category_id: prod.category?.category_id || categories[0]?.category_id || 1
    });
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.product_name.trim()) {
      showToast("El nombre del producto es obligatorio.", "error");
      return;
    }

    try {
      if (editingId) {
        await productService.updateProduct(editingId, formData);
        showToast("Objetivo actualizado correctamente.", "success");
      } else {
        await productService.createProduct(formData);
        showToast("Objetivo añadido al sistema.", "success");
      }
      resetForm();
      const updatedProds = await dashboardService.getProducts();
      setProducts(updatedProds);
    } catch {
      showToast("Error guardando el objetivo.", "error");
    }
  };

  const handleDeleteProduct = (id: number, name: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'ELIMINAR OBJETIVO',
      message: `¿Estás seguro de que deseas eliminar '${name}'? Dejará de ser rastreado en las tiendas.`,
      onConfirm: async () => {
        try {
          await productService.deleteProduct(id);
          if (editingId === id) resetForm();
          const updatedProds = await dashboardService.getProducts();
          setProducts(updatedProds);
          showToast("Objetivo eliminado correctamente.", "success");
        } catch {
          showToast("Error eliminando el objetivo.", "error");
        }
      }
    });
  };

  const filteredProducts = products.filter(prod => {
    const term = searchTerm.toLowerCase();
    return (
      prod.product_name.toLowerCase().includes(term) ||
      (prod.model_number && prod.model_number.toLowerCase().includes(term)) ||
      (prod.part_number && prod.part_number.toLowerCase().includes(term)) ||
      (prod.brand?.brand_name && prod.brand.brand_name.toLowerCase().includes(term))
    );
  });

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      transition={{ duration: 0.2 }}
      className="max-w-7xl mx-auto p-4 md:p-8 space-y-6"
    >
      {/* Toast Notification Container */}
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
          <span className="text-[11px] uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400 font-mono">
            CATÁLOGO DE MONITOREO
          </span>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 flex items-center gap-2 mt-0.5">
            <Database size={22} className="text-zinc-700 dark:text-zinc-300" />
            Términos & Objetivos
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Hardware IT y especificaciones que el bot debe rastrear de forma estricta.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button 
            type="button"
            onClick={loadData}
            className="h-10 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 transition-colors"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refrescar</span>
          </button>

          <button 
            type="button"
            onClick={() => { resetForm(); setIsFormOpen(true); }}
            className="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold rounded bg-zinc-950 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
          >
            <Plus size={15} />
            <span>Nuevo Objetivo</span>
          </button>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-4 flex flex-col sm:flex-row gap-3 justify-between items-center">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Buscar por nombre, modelo, P/N o marca..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-400 dark:focus:ring-zinc-600 font-mono"
          />
        </div>
        <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
          Mostrando {filteredProducts.length} de {products.length} objetivos
        </div>
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-semibold">
              <th className="py-2.5 px-4">ID</th>
              <th className="py-2.5 px-4">Nombre de Producto</th>
              <th className="py-2.5 px-4">Marca</th>
              <th className="py-2.5 px-4">Categoría</th>
              <th className="py-2.5 px-4">Modelo</th>
              <th className="py-2.5 px-4">Part Number (P/N)</th>
              <th className="py-2.5 px-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-zinc-400">
                  Cargando objetivos de monitoreo...
                </td>
              </tr>
            ) : filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-zinc-400">
                  No se encontraron productos registrados.
                </td>
              </tr>
            ) : (
              filteredProducts.map(prod => (
                <tr key={prod.product_id} className="hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 transition-colors">
                  <td className="py-2.5 px-4 font-mono text-zinc-400">#{prod.product_id}</td>
                  <td className="py-2.5 px-4 font-semibold text-zinc-950 dark:text-zinc-50">
                    {prod.product_name}
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="font-mono text-xs px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                      {prod.brand?.brand_name || 'Sin Marca'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-zinc-600 dark:text-zinc-400">
                    {prod.category?.category_name || 'Sin Categoría'}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                    {prod.model_number || '—'}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-zinc-950 dark:text-zinc-50">
                    {prod.part_number || '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEditClick(prod)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
                        title="Editar"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(prod.product_id, prod.product_name)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded text-red-500 hover:bg-red-500/10 transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards (< md) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="p-8 text-center text-xs text-zinc-400">Cargando objetivos...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-400">No hay objetivos registrados.</div>
        ) : (
          filteredProducts.map(prod => (
            <div 
              key={prod.product_id}
              className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono text-zinc-400 uppercase">
                    #{prod.product_id} • {prod.brand?.brand_name || 'Sin Marca'}
                  </span>
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                    {prod.product_name}
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
                <div>
                  <span className="text-[10px] text-zinc-400 uppercase block">Modelo</span>
                  <span>{prod.model_number || '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 uppercase block">Part Number</span>
                  <span className="font-semibold">{prod.part_number || '—'}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                <span className="text-[11px] text-zinc-500">
                  {prod.category?.category_name || 'Sin Categoría'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleEditClick(prod)}
                    className="h-11 px-3 inline-flex items-center gap-1.5 rounded text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-zinc-50"
                  >
                    <Edit2 size={13} />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(prod.product_id, prod.product_name)}
                    className="h-11 px-3 inline-flex items-center gap-1.5 rounded text-xs font-medium border border-red-500/20 text-red-500 bg-red-500/5"
                  >
                    <Trash2 size={13} />
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Crear / Editar Producto */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg w-full max-w-lg p-6 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                  {editingId ? 'Editar Objetivo de Monitoreo' : 'Registrar Nuevo Objetivo'}
                </h2>
                <button 
                  type="button" 
                  onClick={resetForm}
                  className="h-8 w-8 inline-flex items-center justify-center text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                    Nombre Descriptivo *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.product_name}
                    onChange={e => setFormData({ ...formData, product_name: e.target.value })}
                    placeholder="Ej. Switch Catalyst 48 Puertos PoE+"
                    className="w-full h-10 px-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 focus:outline-none font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                      Marca
                    </label>
                    <select
                      value={formData.brand_id}
                      onChange={e => setFormData({ ...formData, brand_id: Number(e.target.value) })}
                      className="w-full h-10 px-2.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 font-mono"
                    >
                      {brands.map(b => (
                        <option key={b.brand_id} value={b.brand_id}>{b.brand_name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                      Categoría
                    </label>
                    <select
                      value={formData.category_id}
                      onChange={e => setFormData({ ...formData, category_id: Number(e.target.value) })}
                      className="w-full h-10 px-2.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 font-mono"
                    >
                      {categories.map(c => (
                        <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                      Modelo
                    </label>
                    <input
                      type="text"
                      value={formData.model_number}
                      onChange={e => setFormData({ ...formData, model_number: e.target.value })}
                      placeholder="Ej. C9200-48P"
                      className="w-full h-10 px-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                      Part Number (P/N)
                    </label>
                    <input
                      type="text"
                      value={formData.part_number}
                      onChange={e => setFormData({ ...formData, part_number: e.target.value })}
                      placeholder="Ej. C9200L-48P-4X-E"
                      className="w-full h-10 px-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 font-mono font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                    Descripción / Especificaciones
                  </label>
                  <textarea
                    rows={2}
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Detalles para referencia interna..."
                    className="w-full p-2.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 font-mono resize-none"
                  />
                </div>

                <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="h-10 px-4 text-xs font-medium rounded border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="h-10 px-4 text-xs font-semibold rounded bg-zinc-950 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
                  >
                    {editingId ? 'Guardar Cambios' : 'Registrar Objetivo'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Confirmación de Eliminación */}
      <AnimatePresence>
        {confirmModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg w-full max-w-sm p-5 space-y-4 shadow-xl"
            >
              <div>
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  {confirmModal.title}
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2">
                  {confirmModal.message}
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  className="h-10 px-3.5 text-xs font-medium rounded border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await confirmModal.onConfirm();
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                  }}
                  className="h-10 px-4 text-xs font-semibold rounded bg-red-600 text-white hover:bg-red-700"
                >
                  Confirmar Eliminación
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
