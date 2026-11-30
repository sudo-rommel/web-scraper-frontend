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
  Power,
  Zap,
  Clock,
  Loader2,
} from 'lucide-react';
import { vendorService } from '../services/vendorService';
import { dashboardService } from '../../dashboard/services/dashboardService';
import type { Vendor } from '../types';
import { useAuth } from '../../../core/auth/AuthContext';

export const VendorsPage = () => {
  const { hasPermission } = useAuth();
  const canManageVendors = hasPermission('vendors:manage');
  const canRunScraper = hasPermission('scraper:run');

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [scanningId, setScanningId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({
    key: 'id',
    direction: 'asc',
  });

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const vendorsData = await vendorService.getVendors();
      setVendors(vendorsData);
    } catch (err: any) {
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
      setVendors((prev) =>
        prev.map((v) =>
          v.vendor_id === vendorId
            ? { ...v, is_active: updated.is_active, next_run_at: updated.next_run_at }
            : v
        )
      );
      showToast(updated.is_active ? 'Proveedor activado y programado en APScheduler.' : 'Proveedor pausado en APScheduler.');
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error al cambiar estado del proveedor.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleScheduleChange = async (vendorId: number, hours: number) => {
    try {
      const updated = await vendorService.updateVendorSchedule(vendorId, hours);
      setVendors((prev) =>
        prev.map((v) =>
          v.vendor_id === vendorId
            ? { ...v, scraping_interval_hours: updated.scraping_interval_hours, next_run_at: updated.next_run_at }
            : v
        )
      );
      showToast(`Frecuencia actualizada a cada ${hours}h.`);
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Solo ADMIN puede modificar frecuencias.', 'error');
    }
  };

  const handleManualVendorScan = async (vendor: Vendor) => {
    try {
      setScanningId(vendor.vendor_id);
      const res = await dashboardService.triggerVendorScrape(vendor.vendor_id);
      showToast(`${res.message} (${res.job_id})`);
      setTimeout(() => {
        loadData();
        setScanningId(null);
      }, 3500);
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error al iniciar escaneo manual.', 'error');
      setScanningId(null);
    }
  };

  const filteredVendors = vendors.filter((v) => {
    const matchesSearch =
      v.vendor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.country_code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ? true : statusFilter === 'active' ? v.is_active : !v.is_active;
    return matchesSearch && matchesStatus;
  });

  const sortedVendors = [...filteredVendors].sort((a, b) => {
    let aVal: any = '';
    let bVal: any = '';
    switch (sortConfig.key) {
      case 'id': aVal = a.vendor_id; bVal = b.vendor_id; break;
      case 'name': aVal = a.vendor_name.toLowerCase(); bVal = b.vendor_name.toLowerCase(); break;
      case 'country': aVal = a.country_code.toLowerCase(); bVal = b.country_code.toLowerCase(); break;
      case 'catalogs': aVal = a.total_catalogs || 0; bVal = b.total_catalogs || 0; break;
      case 'status': aVal = a.is_active ? 1 : 0; bVal = b.is_active ? 1 : 0; break;
      default: aVal = a.vendor_id; bVal = b.vendor_id;
    }
    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const totalVendors = vendors.length;
  const activeVendors = vendors.filter((v) => v.is_active).length;
  const pausedVendors = totalVendors - activeVendors;
  const totalCatalogs = vendors.reduce((acc, curr) => acc + (curr.total_catalogs || 0), 0);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: 3000,
            padding: '0.9rem 1.3rem',
            background: toast.type === 'success' ? 'rgba(0,255,102,0.12)' : 'rgba(255,51,51,0.12)',
            border: `1px solid ${toast.type === 'success' ? '#00ff66' : '#ff3333'}`,
            color: toast.type === 'success' ? '#00ff66' : '#ff6666',
            fontFamily: 'monospace',
          }}
        >
          {toast.message}
        </div>
      )}

      <header className="sharp-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1><Server size={28} color="var(--accent)" /> PROVEEDORES & PROGRAMACIÓN</h1>
          <p className="system-status" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            SPRINT 1 [SCRAP-01 / SCRAP-05] // CONTROL DE INTERVALOS APSCHEDULER Y ESCANEO BAJO DEMANDA
          </p>
        </div>
        <button onClick={loadData} className="sharp-btn" style={{ padding: '0.6rem 1.2rem' }}>
          <RefreshCw size={16} /> Refrescar
        </button>
      </header>

      <div className="sharp-grid" style={{ marginBottom: '2.5rem' }}>
        <div className="sharp-panel">
          <div className="panel-title"><Server size={16} /> Fuentes Configuradas</div>
          <div className="panel-data">{totalVendors}</div>
          <div className="panel-meta"><span>PLATAFORMAS INTEGRADAS POR DESARROLLO</span></div>
        </div>

        <div className="sharp-panel">
          <div className="panel-title"><Power size={16} /> Estado en Scraper</div>
          <div className="panel-data" style={{ color: activeVendors > 0 ? '#00ff66' : '#ff3333' }}>
            <span className={`status-indicator ${activeVendors > 0 ? 'processing' : ''}`} style={{ background: activeVendors > 0 ? '#00ff66' : '#ff3333' }}></span> {activeVendors} / {totalVendors}
          </div>
          <div className="panel-meta">
            <span>{activeVendors === totalVendors ? '100% ACTIVAS EN BÚSQUEDA' : `${pausedVendors} PAUSADAS POR USUARIO`}</span>
          </div>
        </div>

        <div className="sharp-panel">
          <div className="panel-title"><Database size={16} /> Catálogos Monitoreados</div>
          <div className="panel-data">{totalCatalogs}</div>
          <div className="panel-meta"><span>OBJETIVOS VINCULADOS EN VENDOR_CATALOG</span></div>
        </div>
      </div>

      <div className="table-container" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', padding: '1.5rem 1.5rem 0.5rem 1.5rem' }}>
          <h2 className="section-title" style={{ margin: 0 }}>
            <Server size={18} /> Plataformas Disponibles ({sortedVendors.length})
          </h2>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', background: '#0a0a0a', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '0 0.8rem' }}>
              <Search size={16} color="var(--text-secondary)" />
              <input
                type="text"
                placeholder="Buscar plataforma o país..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ background: 'transparent', border: 'none', color: '#fff', padding: '0.6rem 0.8rem', fontFamily: 'monospace', outline: 'none', width: '220px' }}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              style={{ background: '#0a0a0a', border: '1px solid var(--border-color)', color: '#fff', padding: '0.6rem 1rem', borderRadius: '4px', fontFamily: 'monospace' }}
            >
              <option value="all">Todos los estados</option>
              <option value="active">Solo Activas</option>
              <option value="inactive">Solo Pausadas</option>
            </select>
          </div>
        </div>

        <table className="sharp-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('id')} style={{ cursor: 'pointer' }}>ID</th>
              <th onClick={() => handleSort('name')} style={{ cursor: 'pointer' }}>PLATAFORMA</th>
              <th>DRIVER</th>
              <th>FRECUENCIA [SCRAP-01]</th>
              <th>PRÓXIMO ESCANEO</th>
              <th style={{ textAlign: 'center' }}>ESTADO</th>
              <th style={{ textAlign: 'center' }}>ESCANEO MANUAL [SCRAP-05]</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>Cargando plataformas...</td></tr>
            ) : sortedVendors.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>No se encontraron plataformas.</td></tr>
            ) : (
              sortedVendors.map((vendor) => (
                <tr key={vendor.vendor_id}>
                  <td style={{ color: 'var(--text-secondary)' }}>#{vendor.vendor_id}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 'bold', color: '#fff' }}>{vendor.vendor_name}</span>
                      <span style={{ fontSize: '0.7rem', color: '#888' }}>({vendor.country_code})</span>
                      {vendor.website && (
                        <a href={vendor.website} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', opacity: 0.8 }}>
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className="panel-chip accent"><Cpu size={12} /> {vendor.vendor_name.toLowerCase().replace(/\s+/g, '_')}.py</span>
                  </td>
                  <td>
                    <select
                      disabled={!canManageVendors}
                      value={vendor.scraping_interval_hours || 12}
                      onChange={(e) => handleScheduleChange(vendor.vendor_id, Number(e.target.value))}
                      style={{
                        background: '#0a0a0a',
                        border: '1px solid #333',
                        color: canManageVendors ? '#fff' : '#666',
                        padding: '0.4rem 0.6rem',
                        fontFamily: 'monospace',
                        fontSize: '0.8rem',
                      }}
                      title={canManageVendors ? 'Configurar intervalo automático' : 'Solo ADMIN puede cambiar horarios'}
                    >
                      <option value={1}>Cada 1h</option>
                      <option value={3}>Cada 3h</option>
                      <option value={6}>Cada 6h</option>
                      <option value={12}>Cada 12h</option>
                      <option value={24}>Cada 24h</option>
                    </select>
                  </td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: '#aaa' }}>
                    {vendor.is_active && vendor.next_run_at ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Clock size={13} color="var(--accent)" />
                        {new Date(vendor.next_run_at).toLocaleString()}
                      </span>
                    ) : (
                      <span style={{ color: '#666' }}>Pausado</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      onClick={() => handleToggleStatus(vendor.vendor_id)}
                      disabled={togglingId === vendor.vendor_id || !canManageVendors}
                      style={{
                        background: vendor.is_active ? 'rgba(0, 255, 102, 0.12)' : 'rgba(255, 51, 51, 0.12)',
                        border: `1px solid ${vendor.is_active ? '#00ff66' : '#ff3333'}`,
                        color: vendor.is_active ? '#00ff66' : '#ff3333',
                        padding: '0.4rem 0.9rem',
                        fontSize: '0.75rem',
                        fontWeight: 'bold',
                        cursor: canManageVendors ? 'pointer' : 'not-allowed',
                        opacity: canManageVendors ? 1 : 0.6,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                      }}
                    >
                      {vendor.is_active ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                      {vendor.is_active ? 'ACTIVO' : 'PAUSADO'}
                    </button>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      type="button"
                      disabled={!canRunScraper || !vendor.is_active || scanningId === vendor.vendor_id}
                      onClick={() => handleManualVendorScan(vendor)}
                      className="sharp-btn"
                      style={{
                        padding: '0.4rem 0.8rem',
                        fontSize: '0.72rem',
                        margin: '0 auto',
                        opacity: !canRunScraper || !vendor.is_active ? 0.45 : 1,
                        cursor: !canRunScraper || !vendor.is_active ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {scanningId === vendor.vendor_id ? <Loader2 size={13} className="animate-spin" /> : <Zap size={13} />}
                      {scanningId === vendor.vendor_id ? 'ESCANEANDO...' : 'ESCANEAR AHORA'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};
