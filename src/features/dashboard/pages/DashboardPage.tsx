import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardService } from '../services/dashboardService';
import { vendorService } from '../../vendors/services/vendorService';
import { currencyService } from '../../currencies/services/currencyService';
import { quoteService } from '../../quotes/services/quoteService';
import type { Product, Deal } from '../types';
import type { Vendor } from '../../vendors/types';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Activity, Play, ExternalLink, RefreshCw,
  Server, Database, Search, ArrowUpRight, DollarSign, Image as ImageIcon,
  X, ZoomIn, ShoppingCart, Check
} from 'lucide-react';

export const DashboardPage = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEngineOnline, setIsEngineOnline] = useState<boolean>(true);
  const [triggerStatus, setTriggerStatus] = useState<string>('');
  const [searchDeal, setSearchDeal] = useState<string>('');
  const [vendorFilter, setVendorFilter] = useState<string>('all');
  const [exchangeRate, setExchangeRate] = useState<number>(() => {
    const saved = localStorage.getItem('pairazaman_usd_exchange_rate');
    return saved ? parseFloat(saved) : 3.75;
  });
  const [displayMode, setDisplayMode] = useState<'both' | 'usd' | 'original'>('both');
  const [previewDeal, setPreviewDeal] = useState<Deal | null>(null);
  const [addingToCartId, setAddingToCartId] = useState<number | null>(null);
  const [addedToCartId, setAddedToCartId] = useState<number | null>(null);
  const [basketToast, setBasketToast] = useState<string | null>(null);
  const [activeBasketCount, setActiveBasketCount] = useState<number>(0);

  const loadData = async () => {
    try {
      setLoading(true);
      const [prodData, dealData, vendorData, rateData, activeProj] = await Promise.all([
        dashboardService.getProducts(),
        dashboardService.getDeals(),
        vendorService.getVendors().catch(() => []),
        currencyService.getLatestRates().catch(() => []),
        quoteService.getActiveProject().catch(() => null)
      ]);
      setProducts(prodData);
      setDeals(dealData);
      setVendors(vendorData);
      if (activeProj && activeProj.items) {
        setActiveBasketCount(activeProj.items.length);
      }
      const pen = rateData.find(r => r.currency_code === 'PEN');
      if (pen && pen.rate_from_usd > 0) {
        setExchangeRate(pen.rate_from_usd);
      }
      setIsEngineOnline(true);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      setIsEngineOnline(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddToBasket = async (deal: Deal, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      setAddingToCartId(deal.log_id);
      const active = await quoteService.getActiveProject();
      const costUSD = deal.currency_code === 'USD' ? deal.price_original : (deal.price_original / exchangeRate);
      const updated = await quoteService.addItem(active.project_id, {
        log_id: deal.log_id,
        product_name: deal.product_name || 'Hardware IT',
        offer_title: deal.offer_title || undefined,
        vendor_name: deal.vendor_name || undefined,
        product_url: deal.product_url || undefined,
        image_url: deal.image_url || undefined,
        quantity: 1,
        unit_cost_usd: Number(costUSD.toFixed(2)),
        shipping_usd: 0.0,
        margin_percentage: 15.0
      });
      setActiveBasketCount(updated.items?.length || 0);
      setAddedToCartId(deal.log_id);
      setBasketToast(`Añadido a cotización: ${deal.offer_title?.slice(0, 45) || 'Producto'}`);
      setTimeout(() => setAddedToCartId(null), 2500);
      setTimeout(() => setBasketToast(null), 4000);
    } catch (err) {
      console.error("Error al añadir a canasta:", err);
      setBasketToast('Error al agregar a la cotización');
      setTimeout(() => setBasketToast(null), 3000);
    } finally {
      setAddingToCartId(null);
    }
  };

  const handleTrigger = async () => {
    setTriggerStatus('INICIANDO MOTOR...');
    try {
      await dashboardService.triggerScraper();
      setTriggerStatus('RASTREANDO...');
      setTimeout(async () => {
        await loadData();
        setTriggerStatus('OFERTAS ACTUALIZADAS');
        setTimeout(() => setTriggerStatus(''), 4000);
      }, 3500);
    } catch {
      setTriggerStatus('ERROR DE CONEXIÓN');
      setTimeout(() => setTriggerStatus(''), 4000);
    }
  };

  const handleExchangeRateChange = (rate: number) => {
    setExchangeRate(rate);
    localStorage.setItem('pairazaman_usd_exchange_rate', rate.toString());
  };

  // Filtrado de ofertas
  const filteredDeals = deals.filter(deal => {
    const query = searchDeal.toLowerCase();
    const matchesSearch = 
      (deal.product_name || '').toLowerCase().includes(query) ||
      (deal.offer_title || '').toLowerCase().includes(query) ||
      (deal.vendor_name || '').toLowerCase().includes(query);
      
    const matchesVendor = vendorFilter === 'all' || deal.vendor_name === vendorFilter;
    return matchesSearch && matchesVendor;
  });

  const activeVendorsCount = vendors.filter(v => v.is_active).length;

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      transition={{ duration: 0.2 }}
      className="max-w-7xl mx-auto p-4 md:p-8 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400 font-mono">
              PANEL DE CONTROL
            </span>
            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono ${
              isEngineOnline 
                ? 'text-emerald-500 bg-emerald-500/10 border border-emerald-500/20' 
                : 'text-red-500 bg-red-500/10 border border-red-500/20'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isEngineOnline ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
              {isEngineOnline ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-0.5">
            SpiderWeb — Monitoreo de Adquisiciones IT
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Scraper Voyant / Cirion Tech — Cazador autónomo de hardware y componentes.
          </p>
        </div>

        {/* Top Actions */}
        <div className="flex items-center gap-2">
          <Link
            to="/quotes"
            className="h-10 px-3.5 inline-flex items-center gap-2 text-xs font-semibold rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 transition-colors"
            title="Ir a Cotizaciones y Canasta"
          >
            <ShoppingCart size={14} />
            <span className="hidden sm:inline">Canasta</span>
            {activeBasketCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-zinc-950 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-950">
                {activeBasketCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={loadData}
            className="h-10 px-3.5 inline-flex items-center gap-2 text-xs font-semibold rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 transition-colors"
            title="Refrescar datos"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refrescar</span>
          </button>

          <button
            type="button"
            onClick={handleTrigger}
            disabled={triggerStatus !== ''}
            className="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold rounded bg-zinc-950 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
          >
            <Play size={14} className={triggerStatus ? "animate-pulse" : ""} />
            <span>{triggerStatus || 'Ejecutar Scraping'}</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <Database size={14} /> Objetivos
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-950 dark:text-zinc-50 mt-2">
            {products.length}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            Hardware bajo seguimiento
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <Activity size={14} /> Ofertas Activas
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-950 dark:text-zinc-50 mt-2">
            {deals.length}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            Top cotizaciones detectadas
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <Server size={14} /> Tiendas Activas
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-950 dark:text-zinc-50 mt-2">
            {activeVendorsCount} <span className="text-sm font-normal text-zinc-500">/ {vendors.length}</span>
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            Fuentes de extracción
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <span className="flex items-center gap-1.5"><DollarSign size={14} /> T.C. USD/PEN</span>
            <Link 
              to="/currencies" 
              className="text-[10px] font-mono text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors underline"
            >
              PANEL FX →
            </Link>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs font-mono text-zinc-400">S/.</span>
            <input 
              type="number" 
              step="0.001" 
              value={exchangeRate} 
              onChange={e => handleExchangeRateChange(parseFloat(e.target.value) || 3.75)}
              className="w-24 h-8 px-2 text-sm font-mono tabular-nums bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 focus:outline-none"
            />
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 flex items-center justify-between">
            <span>Sincronizado SUNAT</span>
            <Link to="/currencies" className="hover:underline text-[10px] font-mono">
              Simulador
            </Link>
          </div>
        </div>
      </div>

      {/* Control & Filter Strip */}
      <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-4 flex flex-col sm:flex-row gap-3 justify-between items-center">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Buscar por producto, título o tienda..." 
            value={searchDeal}
            onChange={e => setSearchDeal(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-400 dark:focus:ring-zinc-600 font-mono"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select 
            value={vendorFilter}
            onChange={e => setVendorFilter(e.target.value)}
            className="h-10 px-3 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 focus:outline-none font-mono flex-1 sm:flex-initial"
          >
            <option value="all">Todas las tiendas</option>
            {vendors.map(v => (
              <option key={v.vendor_id} value={v.vendor_name}>{v.vendor_name}</option>
            ))}
          </select>

          <div className="flex border border-zinc-200 dark:border-zinc-800 rounded overflow-hidden h-10">
            <button
              type="button"
              onClick={() => setDisplayMode('both')}
              className={`px-3 text-xs font-mono transition-colors ${
                displayMode === 'both' 
                  ? 'bg-zinc-200 text-zinc-950 dark:bg-zinc-800 dark:text-zinc-50 font-bold' 
                  : 'text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-50'
              }`}
            >
              AMBAS
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('usd')}
              className={`px-3 text-xs font-mono transition-colors ${
                displayMode === 'usd' 
                  ? 'bg-zinc-200 text-zinc-950 dark:bg-zinc-800 dark:text-zinc-50 font-bold' 
                  : 'text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-50'
              }`}
            >
              USD
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('original')}
              className={`px-3 text-xs font-mono transition-colors ${
                displayMode === 'original' 
                  ? 'bg-zinc-200 text-zinc-950 dark:bg-zinc-800 dark:text-zinc-50 font-bold' 
                  : 'text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-50'
              }`}
            >
              ORIGINAL
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-semibold">
              <th className="py-2.5 px-4">Objetivo</th>
              <th className="py-2.5 px-4">Publicación Detectada</th>
              <th className="py-2.5 px-4">Tienda</th>
              <th className="py-2.5 px-4 text-right">Precio Normalizado</th>
              <th className="py-2.5 px-4">Stock</th>
              <th className="py-2.5 px-4 text-right">Captura</th>
              <th className="py-2.5 px-4 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-zinc-400">
                  Cargando cotizaciones...
                </td>
              </tr>
            ) : filteredDeals.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-zinc-400">
                  No se encontraron cotizaciones con los filtros actuales.
                </td>
              </tr>
            ) : (
              filteredDeals.map(deal => {
                const isUSD = deal.currency_code === 'USD';
                const calculatedUSD = isUSD ? deal.price_original : (deal.price_original / exchangeRate);
                const calculatedPEN = !isUSD ? deal.price_original : (deal.price_original * exchangeRate);

                return (
                  <tr key={deal.log_id} className="hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 transition-colors">
                    <td className="py-2.5 px-4 font-semibold text-zinc-950 dark:text-zinc-50">
                      {deal.product_name || 'Sin asignar'}
                    </td>
                    <td className="py-2.5 px-4 max-w-sm text-zinc-700 dark:text-zinc-300">
                      <div className="flex items-center gap-3">
                        <div 
                          onClick={() => setPreviewDeal(deal)}
                          className="relative w-9 h-9 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex items-center justify-center shrink-0 overflow-hidden p-0.5 cursor-pointer hover:border-zinc-400 dark:hover:border-zinc-600 transition-all hover:scale-105 active:scale-95 group"
                          title="Clic para previsualizar ampliado"
                        >
                          {deal.image_url ? (
                            <img 
                              src={deal.image_url} 
                              alt={deal.offer_title || 'Producto'} 
                              className="w-full h-full object-contain"
                              loading="lazy"
                              onError={(e) => {
                                (e.currentTarget as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <ImageIcon size={15} className="text-zinc-400" />
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <ZoomIn size={12} className="text-white" />
                          </div>
                        </div>
                        <div className="min-w-0 flex-1 truncate" title={deal.offer_title || ''}>
                          <span className="truncate block font-medium text-zinc-950 dark:text-zinc-50">
                            {deal.offer_title || 'Publicación sin título'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300">
                        {deal.vendor_name || 'Desconocido'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {displayMode === 'usd' && (
                        <div className="font-bold text-zinc-950 dark:text-zinc-50">${calculatedUSD.toFixed(2)}</div>
                      )}
                      {displayMode === 'original' && (
                        <div className="font-bold text-zinc-950 dark:text-zinc-50">
                          {deal.currency_symbol} {deal.price_original.toFixed(2)}
                        </div>
                      )}
                      {displayMode === 'both' && (
                        <div>
                          <div className="font-bold text-zinc-950 dark:text-zinc-50">${calculatedUSD.toFixed(2)}</div>
                          <div className="text-[11px] text-zinc-400">S/. {calculatedPEN.toFixed(2)}</div>
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-mono border ${
                        deal.stock_status === 'IN_STOCK'
                          ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
                          : deal.stock_status === 'OUT_OF_STOCK'
                          ? 'text-red-500 bg-red-500/10 border-red-500/20'
                          : 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20'
                      }`}>
                        {deal.stock_status === 'IN_STOCK' ? 'DISPONIBLE' : deal.stock_status === 'OUT_OF_STOCK' ? 'AGOTADO' : 'CONSULTAR'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-zinc-400 text-[11px]">
                      {new Date(deal.scraped_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <button
                          type="button"
                          onClick={(e) => handleAddToBasket(deal, e)}
                          disabled={addingToCartId === deal.log_id}
                          title="Añadir a cotización activa"
                          className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded text-xs font-semibold border transition-all ${
                            addedToCartId === deal.log_id
                              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                              : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-50 border-zinc-200 dark:border-zinc-700'
                          }`}
                        >
                          {addedToCartId === deal.log_id ? (
                            <>
                              <Check size={12} className="text-emerald-500" />
                              <span className="hidden lg:inline text-emerald-500">Agregado</span>
                            </>
                          ) : (
                            <>
                              <ShoppingCart size={12} />
                              <span className="hidden lg:inline">+ Canasta</span>
                            </>
                          )}
                        </button>
                        {deal.product_url ? (
                          <a
                            href={deal.product_url}
                            target="_blank"
                            rel="noreferrer"
                            className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded text-xs font-semibold bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700 transition-colors"
                          >
                            <span>Ver</span>
                            <ExternalLink size={12} />
                          </a>
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards (< md) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="p-8 text-center text-xs text-zinc-400">Cargando cotizaciones...</div>
        ) : filteredDeals.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-400">No hay ofertas que mostrar.</div>
        ) : (
          filteredDeals.map(deal => {
            const isUSD = deal.currency_code === 'USD';
            const calculatedUSD = isUSD ? deal.price_original : (deal.price_original / exchangeRate);
            const calculatedPEN = !isUSD ? deal.price_original : (deal.price_original * exchangeRate);

            return (
              <div 
                key={deal.log_id}
                className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div 
                    onClick={() => setPreviewDeal(deal)}
                    className="w-12 h-12 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex items-center justify-center shrink-0 overflow-hidden p-1 cursor-pointer active:scale-95 transition-transform"
                    title="Toca para ampliar y ver detalle"
                  >
                    {deal.image_url ? (
                      <img 
                        src={deal.image_url} 
                        alt={deal.offer_title || 'Producto'} 
                        className="w-full h-full object-contain"
                        loading="lazy"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <ImageIcon size={18} className="text-zinc-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono uppercase text-zinc-400 block truncate">
                        {deal.product_name || 'Sin asignar'}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                        {deal.vendor_name}
                      </span>
                    </div>
                    <h3 className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 line-clamp-2 mt-0.5">
                      {deal.offer_title || 'Publicación sin título'}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <div className="font-mono tabular-nums">
                    <div className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                      ${calculatedUSD.toFixed(2)}
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      S/. {calculatedPEN.toFixed(2)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddToBasket(deal)}
                      disabled={addingToCartId === deal.log_id}
                      className={`h-10 px-3 inline-flex items-center justify-center gap-1.5 rounded text-xs font-semibold border transition-colors ${
                        addedToCartId === deal.log_id
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border-zinc-200 dark:border-zinc-700'
                      }`}
                    >
                      {addedToCartId === deal.log_id ? <Check size={14} /> : <ShoppingCart size={14} />}
                      <span>{addedToCartId === deal.log_id ? 'Agregado' : '+ Canasta'}</span>
                    </button>

                    {deal.product_url && (
                      <a
                        href={deal.product_url}
                        target="_blank"
                        rel="noreferrer"
                        className="h-10 px-3.5 inline-flex items-center gap-1.5 rounded text-xs font-semibold bg-zinc-950 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-950"
                      >
                        <span>Tienda</span>
                        <ArrowUpRight size={14} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal de Previsualización Ampliada de Oferta */}
      <AnimatePresence>
        {previewDeal && (() => {
          const isUSD = previewDeal.currency_code === 'USD';
          const calculatedUSD = isUSD ? previewDeal.price_original : (previewDeal.price_original / exchangeRate);
          const calculatedPEN = !isUSD ? previewDeal.price_original : (previewDeal.price_original * exchangeRate);

          return (
            <div 
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
              onClick={() => setPreviewDeal(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ duration: 0.15 }}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg max-w-lg w-full p-5 space-y-4 shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header modal */}
                <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300">
                      {previewDeal.vendor_name || 'Tienda'}
                    </span>
                    <span className="text-xs text-zinc-400 font-mono">
                      Log #{previewDeal.log_id}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewDeal(null)}
                    className="h-8 w-8 inline-flex items-center justify-center rounded text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Imagen Ampliada */}
                <div className="w-full h-64 bg-white dark:bg-zinc-950 rounded border border-zinc-200 dark:border-zinc-800 flex items-center justify-center p-4 overflow-hidden relative">
                  {previewDeal.image_url ? (
                    <img 
                      src={previewDeal.image_url} 
                      alt={previewDeal.offer_title || 'Producto'} 
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <div className="text-center text-zinc-400">
                      <ImageIcon size={36} className="mx-auto mb-2 opacity-50" />
                      <span className="text-xs font-mono">Sin imagen disponible</span>
                    </div>
                  )}
                </div>

                {/* Info & Detalle */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono text-zinc-400 uppercase">
                    Objetivo: <span className="text-zinc-950 dark:text-zinc-100 font-semibold">{previewDeal.product_name || 'Sin asignar'}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 leading-snug">
                    {previewDeal.offer_title || 'Publicación sin título'}
                  </h3>
                </div>

                {/* Precios y Stock */}
                <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded p-3 flex items-center justify-between">
                  <div className="font-mono tabular-nums">
                    <div className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                      ${calculatedUSD.toFixed(2)} USD
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      S/. {calculatedPEN.toFixed(2)} PEN (T.C. {exchangeRate.toFixed(2)})
                    </div>
                  </div>

                  <span className={`inline-flex px-2.5 py-1 rounded text-xs font-mono font-semibold border ${
                    previewDeal.stock_status === 'IN_STOCK'
                      ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
                      : previewDeal.stock_status === 'OUT_OF_STOCK'
                      ? 'text-red-500 bg-red-500/10 border-red-500/20'
                      : 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20'
                  }`}>
                    {previewDeal.stock_status === 'IN_STOCK' ? 'EN STOCK' : previewDeal.stock_status === 'OUT_OF_STOCK' ? 'AGOTADO' : 'CONSULTAR'}
                  </span>
                </div>

                {/* Actions Footer */}
                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-zinc-400">
                    Capturado: {new Date(previewDeal.scraped_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddToBasket(previewDeal)}
                      disabled={addingToCartId === previewDeal.log_id}
                      className={`h-10 px-3.5 inline-flex items-center justify-center gap-1.5 rounded text-xs font-semibold border transition-colors ${
                        addedToCartId === previewDeal.log_id
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                          : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-50 border-zinc-200 dark:border-zinc-700'
                      }`}
                    >
                      {addedToCartId === previewDeal.log_id ? <Check size={14} className="text-emerald-500" /> : <ShoppingCart size={14} />}
                      <span>{addedToCartId === previewDeal.log_id ? 'En Canasta' : 'Añadir a Cotización'}</span>
                    </button>

                    {previewDeal.product_url && (
                      <a
                        href={previewDeal.product_url}
                        target="_blank"
                        rel="noreferrer"
                        className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded text-xs font-semibold bg-zinc-950 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
                      >
                        <span>Abrir en {previewDeal.vendor_name}</span>
                        <ArrowUpRight size={14} />
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* Toast Notification flotante de Canasta */}
      <AnimatePresence>
        {basketToast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg bg-zinc-950 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-950 shadow-2xl border border-zinc-800 dark:border-zinc-200 text-xs"
          >
            <ShoppingCart size={16} className="shrink-0 text-emerald-400 dark:text-emerald-600" />
            <span className="font-medium max-w-xs truncate">{basketToast}</span>
            <Link
              to="/quotes"
              className="ml-2 font-mono font-bold underline underline-offset-2 hover:opacity-80 shrink-0"
            >
              Ver Canasta →
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
