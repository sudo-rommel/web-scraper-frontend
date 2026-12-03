import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Server, 
  CheckCircle2, 
  XCircle, 
  Search, 
  RefreshCw, 
  ExternalLink,
  Cpu,
  Database,
  Power
} from 'lucide-react';
import { vendorService } from '../services/vendorService';
import type { Vendor } from '../types';

export const VendorsPage = () => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({
    key: 'id',
    direction: 'asc'
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const vendorsData = await vendorService.getVendors();
      setVendors(vendorsData);
    } catch (err: unknown) {
      console.error('Error al cargar proveedores:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const handleToggleStatus = async (vendorId: number) => {
    try {
      setTogglingId(vendorId);
      const updated = await vendorService.toggleVendorStatus(vendorId);
      setVendors(prev => prev.map(v => v.vendor_id === vendorId ? { ...v, is_active: updated.is_active } : v));
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Error al cambiar estado del proveedor.');
    } finally {
      setTogglingId(null);
    }
  };

  const filteredVendors = vendors.filter(v => {
    const matchesSearch = 
      v.vendor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.country_code.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = 
      statusFilter === 'all' ? true :
      statusFilter === 'active' ? v.is_active :
      !v.is_active;

    return matchesSearch && matchesStatus;
  });

  const sortedVendors = [...filteredVendors].sort((a, b) => {
    let aVal: string | number = '';
    let bVal: string | number = '';

    switch (sortConfig.key) {
      case 'id':
        aVal = a.vendor_id;
        bVal = b.vendor_id;
        break;
      case 'name':
        aVal = a.vendor_name.toLowerCase();
        bVal = b.vendor_name.toLowerCase();
        break;
      case 'country':
        aVal = a.country_code.toLowerCase();
        bVal = b.country_code.toLowerCase();
        break;
      case 'catalogs':
        aVal = a.total_catalogs || 0;
        bVal = b.total_catalogs || 0;
        break;
      case 'status':
        aVal = a.is_active ? 1 : 0;
        bVal = b.is_active ? 1 : 0;
        break;
      default:
        aVal = a.vendor_id;
        bVal = b.vendor_id;
    }

    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const totalVendors = vendors.length;
  const activeVendors = vendors.filter(v => v.is_active).length;
  const pausedVendors = totalVendors - activeVendors;
  const totalCatalogs = vendors.reduce((acc, curr) => acc + (curr.total_catalogs || 0), 0);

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
          <span className="text-[11px] uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400 font-mono">
            INFRAESTRUCTURA Y FUENTES
          </span>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 flex items-center gap-2 mt-0.5">
            <Server size={22} className="text-zinc-700 dark:text-zinc-300" />
            Proveedores & Plataformas
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Control de fuentes activas para el ciclo autónomo de scraping.
          </p>
        </div>
        <div>
          <button 
            type="button"
            onClick={loadData} 
            className="h-10 md:h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 transition-colors"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span>Refrescar</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <Server size={14} /> Total Fuentes
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-950 dark:text-zinc-50 mt-2">
            {totalVendors}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            Plataformas conectadas
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <Power size={14} /> Estado Activo
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-950 dark:text-zinc-50 mt-2 flex items-center gap-2">
            <span className={`inline-block w-2.5 h-2.5 rounded-full ${activeVendors > 0 ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
            {activeVendors} <span className="text-sm font-normal text-zinc-500">/ {totalVendors}</span>
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            {pausedVendors > 0 ? `${pausedVendors} pausadas por el operador` : 'Todas activas'}
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <Database size={14} /> Catálogos
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-950 dark:text-zinc-50 mt-2">
            {totalCatalogs}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            Productos registrados en catálogos
          </div>
        </div>
      </div>

      {/* Control & Search Bar */}
      <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-4 flex flex-col sm:flex-row gap-3 justify-between items-center">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Buscar por nombre o país..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full h-10 md:h-10 pl-9 pr-3 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-400 dark:focus:ring-zinc-600 font-mono"
          />
        </div>

        <select 
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
          className="w-full sm:w-auto h-10 md:h-10 px-3 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-950 dark:text-zinc-50 focus:outline-none font-mono"
        >
          <option value="all">Todos los estados</option>
          <option value="active">Solo Activas</option>
          <option value="inactive">Solo Pausadas</option>
        </select>
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-semibold">
              <th onClick={() => handleSort('id')} className="py-2.5 px-4 cursor-pointer select-none">
                ID {sortConfig.key === 'id' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
              </th>
              <th onClick={() => handleSort('name')} className="py-2.5 px-4 cursor-pointer select-none">
                Plataforma {sortConfig.key === 'name' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
              </th>
              <th className="py-2.5 px-4">Driver / Módulo</th>
              <th onClick={() => handleSort('country')} className="py-2.5 px-4 cursor-pointer select-none">
                País {sortConfig.key === 'country' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
              </th>
              <th className="py-2.5 px-4">Moneda</th>
              <th onClick={() => handleSort('catalogs')} className="py-2.5 px-4 cursor-pointer select-none">
                Catálogos {sortConfig.key === 'catalogs' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
              </th>
              <th onClick={() => handleSort('status')} className="py-2.5 px-4 cursor-pointer select-none text-right">
                Estado
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-zinc-400">
                  Cargando proveedores...
                </td>
              </tr>
            ) : sortedVendors.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-zinc-400">
                  No se encontraron plataformas que coincidan con la búsqueda.
                </td>
              </tr>
            ) : (
              sortedVendors.map(vendor => (
                <tr key={vendor.vendor_id} className="hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 transition-colors">
                  <td className="py-2.5 px-4 font-mono text-zinc-400">#{vendor.vendor_id}</td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-zinc-950 dark:text-zinc-50">{vendor.vendor_name}</span>
                      {vendor.website && (
                        <a 
                          href={vendor.website} 
                          target="_blank" 
                          rel="noreferrer" 
                          title={`Abrir ${vendor.website}`}
                          className="text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400">
                      <Cpu size={12} /> {vendor.vendor_name.toLowerCase().replace(/\s+/g, '_')}.py
                    </span>
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800">
                      {vendor.country_code}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono">
                    <span className="font-medium text-zinc-950 dark:text-zinc-50">
                      {vendor.currency?.currency_code || 'USD'}
                    </span>
                    <span className="text-zinc-400 text-[11px] ml-1">
                      ({vendor.currency?.symbol || '$'})
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums">
                    {vendor.total_catalogs || 0}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(vendor.vendor_id)}
                      disabled={togglingId === vendor.vendor_id}
                      className={`h-8 px-3 inline-flex items-center gap-1.5 rounded text-xs font-semibold border transition-colors ${
                        vendor.is_active
                          ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20'
                          : 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20 hover:bg-zinc-500/20'
                      }`}
                    >
                      {vendor.is_active ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                      <span>{vendor.is_active ? 'Activa' : 'Pausada'}</span>
                    </button>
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
          <div className="p-8 text-center text-xs text-zinc-400">Cargando proveedores...</div>
        ) : sortedVendors.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-400">No se encontraron plataformas.</div>
        ) : (
          sortedVendors.map(vendor => (
            <div 
              key={vendor.vendor_id}
              className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-zinc-950 dark:text-zinc-50">{vendor.vendor_name}</span>
                  {vendor.website && (
                    <a href={vendor.website} target="_blank" rel="noreferrer" className="text-zinc-400">
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
                <span className="font-mono text-xs text-zinc-400">#{vendor.vendor_id}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div>
                  <span className="text-zinc-400 text-[10px] block uppercase">País / Moneda</span>
                  <span>{vendor.country_code} ({vendor.currency?.currency_code || 'USD'})</span>
                </div>
                <div>
                  <span className="text-zinc-400 text-[10px] block uppercase">Catálogos</span>
                  <span>{vendor.total_catalogs || 0} ítems</span>
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                <span className="text-[11px] font-mono text-zinc-500">
                  <Cpu size={12} className="inline mr-1" /> {vendor.vendor_name.toLowerCase()}.py
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(vendor.vendor_id)}
                  disabled={togglingId === vendor.vendor_id}
                  className={`h-11 px-4 inline-flex items-center gap-2 rounded text-xs font-semibold border ${
                    vendor.is_active
                      ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
                      : 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20'
                  }`}
                >
                  {vendor.is_active ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                  <span>{vendor.is_active ? 'Activa' : 'Pausada'}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </motion.div>
  );
};
