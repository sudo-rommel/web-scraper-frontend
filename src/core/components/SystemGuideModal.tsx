import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  BookOpen, 
  Target, 
  ShieldCheck, 
  DollarSign, 
  ExternalLink, 
  CheckCircle2, 
  Layers, 
  Tag
} from 'lucide-react';

interface SystemGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SystemGuideModal: React.FC<SystemGuideModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'search' | 'condition' | 'currency' | 'workflow'>('search');

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 md:p-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
            <div className="flex items-center gap-2.5">
              <BookOpen size={20} className="text-zinc-950 dark:text-zinc-50" />
              <div>
                <h2 className="text-sm md:text-base font-bold text-zinc-950 dark:text-zinc-50 uppercase tracking-wide">
                  Guía Operativa & Estándares
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Criterios de búsqueda, calidad y normalización de precios.
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="h-8 w-8 inline-flex items-center justify-center rounded text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 overflow-x-auto text-xs font-medium">
            <button
              onClick={() => setActiveTab('search')}
              className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'search'
                  ? 'border-zinc-950 dark:border-zinc-50 text-zinc-950 dark:text-zinc-50 font-bold bg-white dark:bg-zinc-900'
                  : 'border-transparent text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-50'
              }`}
            >
              <Target size={14} /> 1. Búsqueda y Campos
            </button>
            <button
              onClick={() => setActiveTab('condition')}
              className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'condition'
                  ? 'border-zinc-950 dark:border-zinc-50 text-zinc-950 dark:text-zinc-50 font-bold bg-white dark:bg-zinc-900'
                  : 'border-transparent text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-50'
              }`}
            >
              <ShieldCheck size={14} /> 2. Productos Nuevos
            </button>
            <button
              onClick={() => setActiveTab('currency')}
              className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'currency'
                  ? 'border-zinc-950 dark:border-zinc-50 text-zinc-950 dark:text-zinc-50 font-bold bg-white dark:bg-zinc-900'
                  : 'border-transparent text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-50'
              }`}
            >
              <DollarSign size={14} /> 3. Monedas & T.C.
            </button>
            <button
              onClick={() => setActiveTab('workflow')}
              className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'workflow'
                  ? 'border-zinc-950 dark:border-zinc-50 text-zinc-950 dark:text-zinc-50 font-bold bg-white dark:bg-zinc-900'
                  : 'border-transparent text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-50'
              }`}
            >
              <ExternalLink size={14} /> 4. Ofertas Directas
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-5 md:p-6 overflow-y-auto space-y-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            {activeTab === 'search' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  ¿Cómo configurar los campos para una búsqueda precisa?
                </h3>
                <p>
                  Para evitar falsos positivos o que el bot capture cables, adaptadores o modelos incorrectos, cada campo cumple un rol clave:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3.5 rounded space-y-1.5">
                    <div className="font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-1.5">
                      <Tag size={14} /> 1. Nombre / Término
                    </div>
                    <p className="text-zinc-500 text-[11px]">Tipo de equipo y atributos clave.</p>
                    <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-mono text-[11px]">
                      Ejemplo: Switch Catalyst 48 Puertos PoE+ 1U
                    </div>
                  </div>

                  <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3.5 rounded space-y-1.5">
                    <div className="font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-1.5">
                      <Layers size={14} /> 2. Modelo
                    </div>
                    <p className="text-zinc-500 text-[11px]">Familia o serie del fabricante.</p>
                    <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-mono text-[11px]">
                      Ejemplo: C9200-48P / RB750Gr3
                    </div>
                  </div>

                  <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3.5 rounded space-y-1.5">
                    <div className="font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-1.5">
                      <ShieldCheck size={14} /> 3. Part Number (P/N)
                    </div>
                    <p className="text-zinc-500 text-[11px]">Código unívoco de fabricante.</p>
                    <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-mono text-[11px] font-bold">
                      Ejemplo: C9200L-48P-4X-E
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'condition' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  Filtro Anti-Ruido: Solo Productos Nuevos
                </h3>
                <p>
                  El motor descarta de forma autónoma cualquier publicación que contenga términos de segunda mano o reacondicionados:
                </p>
                <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 rounded space-y-2">
                  <div className="text-[11px] font-mono text-red-500 flex items-center gap-1.5 font-semibold">
                    ✕ Palabras bloqueadas en títulos y descripciones:
                  </div>
                  <div className="font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                    usado, reacondicionado, refurbished, renewed, open box, segunda mano, pre-owned, remanufacturado, reparado.
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'currency' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  Normalización de Monedas y Tasa de Cambio
                </h3>
                <p>
                  Las cotizaciones capturadas en Soles (PEN) se normalizan a USD utilizando el tipo de cambio oficial o el simulador interactivo para comparar de forma equitativa entre proveedores nacionales e internacionales.
                </p>
                <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono text-xs">
                  Modos de visualización: USD, Original (PEN/USD) o Dual (ambas divisas en simultáneo).
                </div>
              </div>
            )}

            {activeTab === 'workflow' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  Vínculo Directo y Validación de Ofertas
                </h3>
                <p>
                  Cada cotización capturada guarda la URL real de la publicación del proveedor para que el operador de adquisiciones pueda pulsar <strong>"Ver"</strong> e inspeccionar la oferta en la tienda oficial en un solo clic.
                </p>
                <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                  <span>Los enlaces se auditan en cada ciclo para verificar que la publicación siga activa y en stock.</span>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
