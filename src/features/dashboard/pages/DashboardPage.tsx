import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardService } from '../services/dashboardService';
import { vendorService } from '../../vendors/services/vendorService';
import type { Product, Deal, ScrapeJob } from '../types';
import type { Vendor } from '../../vendors/types';
import { useAuth } from '../../../core/auth/AuthContext';
import { motion } from 'framer-motion';
import { 
  Activity, Target, Zap, Terminal, ExternalLink, BookOpen, 
  ShieldCheck, DollarSign, Layers, CheckCircle2, Building2, 
  Server, Radio, Cpu, Database, ArrowUpRight, Image as ImageIcon, Loader2, Lock
} from 'lucide-react';

export const DashboardPage = () => {
  const { hasPermission } = useAuth();
  const canRunScraper = hasPermission('scraper:run');
  const [products, setProducts] = useState<Product[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [activeJob, setActiveJob] = useState<ScrapeJob | null>(null);
  const [isTriggering, setIsTriggering] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEngineOnline, setIsEngineOnline] = useState<boolean>(true);
  const [triggerStatus, setTriggerStatus] = useState<string>('');
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);
  const [exchangeRate, setExchangeRate] = useState<number>(() => {
    const saved = localStorage.getItem('custom_usd_exchange_rate');
    return saved ? parseFloat(saved) : 3.75;
  });
  const [displayMode, setDisplayMode] = useState<'both' | 'usd' | 'original'>('both');
  const [showHelperBanner, setShowHelperBanner] = useState(true);

  const loadData = async () => {
    try {
      const [prodData, dealData, vendorData, jobsData] = await Promise.all([
        dashboardService.getProducts(),
        dashboardService.getDeals(),
        vendorService.getVendors().catch(() => []),
        dashboardService.getScrapeJobs(1).catch(() => [])
      ]);
      setProducts(prodData);
      setDeals(dealData);
      setVendors(vendorData);
      if (jobsData.length > 0) setActiveJob(jobsData[0]);
      setIsEngineOnline(true);
    } catch (error) {
      console.error("Error fetching data:", error);
      setIsEngineOnline(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTrigger = async () => {
    if (!canRunScraper || isTriggering) return;
    setIsTriggering(true);
    setTriggerStatus('ENCOLANDO MOTOR...');
    try {
      const res = await dashboardService.triggerScraper();
      setTriggerStatus(`JOB ${res.job_id} EN EJECUCIÓN...`);
      
      const pollJob = async (attemptsLeft: number) => {
        try {
          const jobState = await dashboardService.getScrapeJob(res.job_id);
          setActiveJob(jobState);
          if (jobState.status === 'COMPLETED' || jobState.status === 'FAILED' || attemptsLeft <= 0) {
            await loadData();
            setTriggerStatus(jobState.status === 'COMPLETED' ? '¡OFERTAS ACTUALIZADAS!' : 'FINALIZADO CON AVISOS');
            setIsTriggering(false);
            setTimeout(() => setTriggerStatus(''), 5000);
            return;
          }
          setTimeout(() => pollJob(attemptsLeft - 1), 2000);
        } catch {
          await loadData();
          setIsTriggering(false);
          setTriggerStatus('');
        }
      };
      setTimeout(() => pollJob(15), 1500);
    } catch (err: any) {
      setTriggerStatus(err.response?.status === 403 ? 'SIN PERMISOS' : 'ERROR');
      setIsTriggering(false);
      setTimeout(() => setTriggerStatus(''), 4000);
    }
  };

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedProducts = [...products];
  if (sortConfig !== null) {
    sortedProducts.sort((a, b) => {
      let aVal: any = '';
      let bVal: any = '';
      
      switch (sortConfig.key) {
        case 'id':
          aVal = a.product_id;
          bVal = b.product_id;
          break;
        case 'name':
          aVal = a.product_name.toLowerCase();
          bVal = b.product_name.toLowerCase();
          break;
        case 'brand':
          aVal = (a.brand?.brand_name || '').toLowerCase();
          bVal = (b.brand?.brand_name || '').toLowerCase();
          break;
        case 'category':
          aVal = (a.category?.category_name || '').toLowerCase();
          bVal = (b.category?.category_name || '').toLowerCase();
          break;
        case 'model':
          aVal = (a.model_number || '').toLowerCase();
          bVal = (b.model_number || '').toLowerCase();
          break;
        case 'part':
          aVal = (a.part_number || '').toLowerCase();
          bVal = (b.part_number || '').toLowerCase();
          break;
      }
      
      if (aVal < bVal) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aVal > bVal) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }

  const [expandedDescIds, setExpandedDescIds] = useState<number[]>([]);
  
  const toggleDesc = (id: number) => {
    if (expandedDescIds.includes(id)) {
      setExpandedDescIds(expandedDescIds.filter(x => x !== id));
    } else {
      setExpandedDescIds([...expandedDescIds, id]);
    }
  };

  const ciscoCount = products.filter(p => (p.brand?.brand_name || p.product_name).toLowerCase().includes('cisco')).length;
  const mikrotikCount = products.filter(p => (p.brand?.brand_name || p.product_name).toLowerCase().includes('mikrotik')).length;
  const amazonDeals = deals.filter(d => (d.vendor_name || '').toLowerCase().includes('amazon')).length;
  const mlDeals = deals.filter(d => (d.vendor_name || '').toLowerCase().includes('mercadolibre')).length;

  const displayVendors = vendors.length > 0 ? vendors : [
    { vendor_id: 1, vendor_name: 'Amazon', country_code: 'US', default_currency_id: 1, is_active: true, created_at: '' },
    { vendor_id: 2, vendor_name: 'MercadoLibre', country_code: 'PE', default_currency_id: 2, is_active: true, created_at: '' },
    { vendor_id: 3, vendor_name: 'Legrand Perú', country_code: 'PE', default_currency_id: 2, is_active: true, created_at: '' },
    { vendor_id: 4, vendor_name: 'Wesco Anixter', country_code: 'PE', default_currency_id: 1, is_active: true, created_at: '' }
  ];
  const activeVendorsCount = displayVendors.filter(v => v.is_active).length;

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div initial="hidden" animate="show" variants={container}>
      <header className="sharp-header">
        <h1><Terminal size={28} color="var(--accent)"/> MONITOR CENTRAL</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <button 
            type="button"
            className="sharp-btn"
            onClick={() => window.dispatchEvent(new CustomEvent('open-system-guide'))}
            style={{ 
              background: 'rgba(0, 240, 255, 0.05)', 
              borderColor: 'var(--accent)', 
              color: 'var(--accent)',
              fontSize: '0.8rem'
            }}
          >
            <BookOpen size={16} /> GUÍA & REGLAS
          </button>
          <span style={{ color: 'var(--accent)', fontSize: '0.8rem', textTransform: 'uppercase' }}>{triggerStatus}</span>
          <button
            className="sharp-btn"
            onClick={handleTrigger}
            disabled={!canRunScraper || isTriggering}
            style={{ opacity: !canRunScraper ? 0.5 : 1, cursor: !canRunScraper ? 'not-allowed' : 'pointer' }}
            title={canRunScraper ? 'Encolar ciclo asíncrono global' : 'Requiere rol ADMIN o ANALYST'}
          >
            {!canRunScraper ? <Lock size={15} /> : isTriggering ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
            {isTriggering ? 'Escaneando...' : 'Ejecutar Scraper'}
          </button>
        </div>
      </header>

      {/* ESTADO DE LA ÚLTIMA EJECUCIÓN ASÍNCRONA [SCRAP-05] */}
      {activeJob && (
        <div style={{
          background: '#0a0f12',
          border: '1px solid #1e2d33',
          borderLeft: `4px solid ${activeJob.status === 'RUNNING' ? 'var(--accent)' : activeJob.status === 'COMPLETED' ? '#00ff66' : '#ffb74d'}`,
          padding: '0.7rem 1rem',
          marginBottom: '1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          fontSize: '0.78rem',
          fontFamily: 'monospace',
        }}>
          <span>
            <strong style={{ color: 'var(--accent)' }}>{activeJob.job_id}</strong> ({activeJob.scope}: {activeJob.target_label}) —{' '}
            <strong style={{ color: activeJob.status === 'COMPLETED' ? '#00ff66' : '#ffb74d' }}>{activeJob.status}</strong>{' '}
            [{activeJob.completed_tasks}/{activeJob.total_tasks} tareas · {activeJob.offers_found} ofertas · {activeJob.alerts_triggered} alertas]
          </span>
          <Link to="/metrics" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 700 }}>
            VER LOGS Y COLA →
          </Link>
        </div>
      )}

      {/* BANNER INFORMATIVO RÁPIDO PARA EL USUARIO */}
      {showHelperBanner && (
        <div style={{
          background: 'linear-gradient(90deg, rgba(0, 240, 255, 0.04) 0%, rgba(20, 20, 20, 0.8) 100%)',
          border: '1px solid #222',
          borderLeft: '4px solid var(--accent)',
          padding: '1rem 1.25rem',
          marginBottom: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '1rem',
          fontSize: '0.8rem',
          lineHeight: '1.5'
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <div style={{ fontWeight: 'bold', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.5rem', letterSpacing: '0.5px' }}>
              <ShieldCheck size={16} color="var(--accent)" /> REGLAS ACTIVAS DEL SISTEMA DE RASTREO:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', color: '#bbb', marginTop: '0.2rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle2 size={14} color="var(--alert-green)" /> <strong>Solo Productos Nuevos:</strong> Descarte automático de usados y reacondicionados.
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Layers size={14} color="var(--accent)" /> <strong>Filtro por Modelo y P/N:</strong> No se aceptan cables o repuestos que no sean el equipo completo.
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <DollarSign size={14} color="#ffb74d" /> <strong>Tipo de Cambio Editable:</strong> Modifica la tasa del dólar para recalcular cotizaciones en tiempo real.
              </span>
            </div>
          </div>
          <button
            onClick={() => setShowHelperBanner(false)}
            style={{ background: 'transparent', border: 'none', color: '#666', cursor: 'pointer', fontSize: '0.8rem' }}
            title="Ocultar resumen"
          >
            ✕
          </button>
        </div>
      )}

      <div className="sharp-grid">
        <motion.div variants={item} className="sharp-panel">
          <div>
            <div className="panel-title">
              <Activity size={16}/> Estado del Motor
              <span className="panel-badge-status">v3.11</span>
            </div>
            <div className="panel-data" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span className={`status-indicator ${isEngineOnline ? 'online-pulse' : 'offline'}`}></span>
              <span className={isEngineOnline ? 'engine-online-text' : ''} style={{ color: isEngineOnline ? '#00ff66' : 'var(--alert-red)' }}>
                {isEngineOnline ? 'EN LÍNEA' : 'DESCONECTADO'}
              </span>
            </div>
            <div className="panel-chips">
              <span className="panel-chip success">
                <Radio size={11} /> APScheduler: 12h
              </span>
              <span className="panel-chip accent">
                <Database size={11} /> Supabase Cloud
              </span>
              <span className="panel-chip">
                TLS Pooler Activo
              </span>
            </div>
          </div>
          <div className="panel-meta">
            <span>{isEngineOnline ? 'MODO: Autónomo (Activo)' : 'MODO: Sin conexión'}</span>
            <span style={{ color: '#00ff66', fontFamily: 'JetBrains Mono', fontSize: '0.7rem' }}>PING &lt; 50ms</span>
          </div>
        </motion.div>
        
        <motion.div variants={item} className="sharp-panel">
          <div>
            <div className="panel-title">
              <Target size={16}/> Objetivos Activos
              <span className="panel-badge-status">100% Nuevos</span>
            </div>
            <div className="panel-data" style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
              <span>{products.length}</span>
              <span className="panel-unit">equipos IT</span>
            </div>
            <div className="panel-chips">
              <span className="panel-chip accent">
                <Server size={11} /> Cisco: {ciscoCount}
              </span>
              <span className="panel-chip">
                <Cpu size={11} /> MikroTik: {mikrotikCount}
              </span>
              <span className="panel-chip success">
                Regla P/N Estricta
              </span>
            </div>
          </div>
          <div className="panel-meta">
            <span>Filtro: Sin usados</span>
            <Link to="/products" className="panel-link">
              GESTIONAR <ArrowUpRight size={12} />
            </Link>
          </div>
        </motion.div>
        
        <motion.div variants={item} className="sharp-panel">
          <div>
            <div className="panel-title">
              <Zap size={16}/> Oportunidades Hoy
              <span className="panel-badge-status">Histórico</span>
            </div>
            <div className="panel-data" style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
              <span>{deals.length}</span>
              <span className="panel-unit">cotizaciones</span>
            </div>
            <div className="panel-chips">
              <span className="panel-chip">
                Amazon: {amazonDeals}
              </span>
              <span className="panel-chip">
                MercadoLibre: {mlDeals}
              </span>
              <span className="panel-chip warning">
                T.C. S/ {exchangeRate.toFixed(2)}
              </span>
            </div>
          </div>
          <div className="panel-meta">
            <span>Auditoría: Verificada</span>
            <span style={{ color: '#aaa', fontFamily: 'JetBrains Mono', fontSize: '0.7rem' }}>{deals.length > 0 ? 'LOG ACTIVO' : 'SIN REGISTROS'}</span>
          </div>
        </motion.div>

        <motion.div variants={item} className="sharp-panel">
          <div>
            <div className="panel-title">
              <Building2 size={16}/> Proveedores y Tiendas
              <span className="panel-badge-status">Multicanal</span>
            </div>
            <div className="panel-data" style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
              <span>{activeVendorsCount}</span>
              <span className="panel-unit">conectados</span>
            </div>
            <div className="panel-chips">
              {displayVendors.slice(0, 4).map((v) => (
                <span key={v.vendor_id} className="panel-chip-vendor">
                  <span className="vendor-dot"></span>
                  {v.vendor_name}
                </span>
              ))}
            </div>
          </div>
          <div className="panel-meta">
            <span>COBERTURA: PE + USA</span>
            <Link to="/vendors" className="panel-link">
              VER CANALES <ArrowUpRight size={12} />
            </Link>
          </div>
        </motion.div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
        <motion.div variants={item}>
          <h2 className="section-title"><Target size={18} /> Objetivos Monitorizados</h2>
          <div className="table-container">
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--accent)' }}>CARGANDO OBJETIVOS...</div>
            ) : products.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>No hay productos registrados.</div>
            ) : (
              <table className="sharp-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('id')} style={{cursor: 'pointer', userSelect: 'none'}}>
                      ID {sortConfig?.key === 'id' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                    </th>
                    <th onClick={() => handleSort('name')} style={{cursor: 'pointer', userSelect: 'none'}}>
                      TÉRMINO / BÚSQUEDA {sortConfig?.key === 'name' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                    </th>
                    <th onClick={() => handleSort('brand')} style={{cursor: 'pointer', userSelect: 'none'}}>
                      MARCA {sortConfig?.key === 'brand' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                    </th>
                    <th onClick={() => handleSort('model')} style={{cursor: 'pointer', userSelect: 'none'}}>
                      MODELO {sortConfig?.key === 'model' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                    </th>
                    <th onClick={() => handleSort('part')} style={{cursor: 'pointer', userSelect: 'none'}}>
                      PART NUMBER {sortConfig?.key === 'part' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                    </th>
                    <th onClick={() => handleSort('category')} style={{cursor: 'pointer', userSelect: 'none'}}>
                      CATEGORÍA {sortConfig?.key === 'category' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                    </th>
                    <th>DESCRIPCIÓN</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedProducts.map((prod, idx) => (
                    <motion.tr 
                      key={prod.product_id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + (idx * 0.05) }}
                    >
                      <td style={{ color: 'var(--text-secondary)' }}>#{prod.product_id}</td>
                      <td style={{ fontWeight: 'bold' }}>{prod.product_name}</td>
                      <td>{prod.brand?.brand_name || 'N/A'}</td>
                      <td>{prod.model_number || 'N/A'}</td>
                      <td>{prod.part_number || 'N/A'}</td>
                      <td>{prod.category?.category_name || 'General'}</td>
                      <td>
                        {prod.description ? (
                          expandedDescIds.includes(prod.product_id) ? (
                            <div style={{ cursor: 'pointer', maxWidth: '200px', whiteSpace: 'normal', wordBreak: 'break-word', fontSize: '0.8rem', color: 'var(--text-secondary)' }} onClick={() => toggleDesc(prod.product_id)}>
                              {prod.description}
                            </div>
                          ) : (
                            <div style={{ cursor: 'pointer', maxWidth: '150px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.8rem', color: 'var(--text-secondary)' }} onClick={() => toggleDesc(prod.product_id)} title="Click para expandir">
                              {prod.description}
                            </div>
                          )
                        ) : (
                          <span style={{ color: '#555' }}>-</span>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </motion.div>

        <motion.div variants={item}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            flexWrap: 'wrap', 
            gap: '1rem', 
            marginBottom: '1rem' 
          }}>
            <h2 className="section-title" style={{ margin: 0 }}>
              <Zap size={18} /> Últimas Oportunidades
            </h2>

            {/* Panel de Control de Divisas y Tipo de Cambio */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '1rem', 
              flexWrap: 'wrap',
              background: '#0d0d0d', 
              border: '1px solid #222', 
              padding: '0.4rem 0.8rem', 
              borderRadius: '4px' 
            }}>
              {/* Input de Tipo de Cambio Editable */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <span style={{ color: 'var(--alert-green)', fontWeight: 'bold' }}>$ 1 USD =</span>
                <input 
                  type="number" 
                  step="0.01" 
                  min="0.1" 
                  value={exchangeRate}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!isNaN(val) && val > 0) {
                      setExchangeRate(val);
                      localStorage.setItem('custom_usd_exchange_rate', val.toString());
                    }
                  }}
                  style={{
                    width: '65px',
                    padding: '0.2rem 0.4rem',
                    background: '#1a1a1a',
                    border: '1px solid var(--accent)',
                    color: '#fff',
                    borderRadius: '3px',
                    fontWeight: 'bold',
                    fontSize: '0.85rem',
                    textAlign: 'center'
                  }}
                  title="Modifica el tipo de cambio del dólar en tiempo real"
                />
                <span style={{ fontSize: '0.75rem', color: '#888' }}>PEN (Soles)</span>
              </div>

              {/* Selector de Modo de Visualización */}
              <div style={{ display: 'flex', gap: '0.25rem', borderLeft: '1px solid #333', paddingLeft: '0.8rem' }}>
                <button
                  type="button"
                  onClick={() => setDisplayMode('both')}
                  style={{
                    padding: '0.25rem 0.6rem',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: displayMode === 'both' ? 'var(--accent)' : '#181818',
                    color: displayMode === 'both' ? '#000' : 'var(--text-secondary)',
                    border: '1px solid',
                    borderColor: displayMode === 'both' ? 'var(--accent)' : '#333',
                    borderRadius: '3px',
                    transition: 'all 0.2s'
                  }}
                >
                  AMBOS
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('usd')}
                  style={{
                    padding: '0.25rem 0.6rem',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: displayMode === 'usd' ? 'var(--accent)' : '#181818',
                    color: displayMode === 'usd' ? '#000' : 'var(--text-secondary)',
                    border: '1px solid',
                    borderColor: displayMode === 'usd' ? 'var(--accent)' : '#333',
                    borderRadius: '3px',
                    transition: 'all 0.2s'
                  }}
                >
                  EN USD ($)
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('original')}
                  style={{
                    padding: '0.25rem 0.6rem',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: displayMode === 'original' ? 'var(--accent)' : '#181818',
                    color: displayMode === 'original' ? '#000' : 'var(--text-secondary)',
                    border: '1px solid',
                    borderColor: displayMode === 'original' ? 'var(--accent)' : '#333',
                    borderRadius: '3px',
                    transition: 'all 0.2s'
                  }}
                >
                  ORIGINAL
                </button>
              </div>
            </div>
          </div>

          <div className="table-container">
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--accent)', letterSpacing: '2px' }}>
                <Activity size={32} className="animate-pulse" style={{ margin: '0 auto', display: 'block', marginBottom: '1rem' }} />
                SINCRONIZANDO ENLACE...
              </div>
            ) : deals.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>No hay oportunidades registradas aún en la Base de Datos.</div>
            ) : (
              <table className="sharp-table">
                <thead>
                  <tr>
                    <th>FICHA / MINIATURA</th>
                    <th>OBJETIVO / BÚSQUEDA</th>
                    <th>TIENDA</th>
                    {(displayMode === 'both' || displayMode === 'original') && (
                      <th>PRECIO ORIGINAL</th>
                    )}
                    {(displayMode === 'both' || displayMode === 'usd') && (
                      <th>PRECIO CONVERTIDO (USD)</th>
                    )}
                    <th>STOCK & CONDICIÓN</th>
                    <th>CAPTURADO</th>
                    <th>ACCIÓN</th>
                  </tr>
                </thead>
                <tbody>
                  {deals.map((deal, idx) => {
                    const isPen = deal.currency_code === 'PEN';
                    const calculatedUsd = isPen ? (deal.price_original / exchangeRate) : deal.price_original;
                    const originalFormatted = `${deal.currency_symbol || (isPen ? 'S/' : '$')} ${deal.price_original.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

                    return (
                      <motion.tr 
                        key={deal.log_id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + (idx * 0.05) }}
                      >
                        <td style={{ width: '64px' }}>
                          {deal.image_url ? (
                            <img
                              src={deal.image_url}
                              alt={deal.product_name || 'Producto'}
                              onClick={() => setPreviewImage(deal.image_url || null)}
                              style={{ width: '48px', height: '48px', objectFit: 'contain', background: '#fff', borderRadius: '3px', padding: '2px', cursor: 'zoom-in', border: '1px solid #333' }}
                              title="Click para ampliar ficha visual [SCRAP-04]"
                            />
                          ) : (
                            <div style={{ width: '48px', height: '48px', background: '#111', border: '1px solid #262626', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#444' }}>
                              <ImageIcon size={18} />
                            </div>
                          )}
                        </td>
                        <td style={{ fontWeight: 'bold', color: '#fff' }}>
                          <div>{deal.product_name || 'Objetivo'}</div>
                          {deal.offer_title && deal.offer_title !== deal.product_name && (
                            <div style={{ fontSize: '0.75rem', color: '#888', fontWeight: 'normal', marginTop: '0.2rem' }}>
                              {deal.offer_title}
                            </div>
                          )}
                          {deal.warranty && (
                            <div style={{ fontSize: '0.68rem', color: 'var(--accent)', fontWeight: 'normal', marginTop: '0.15rem' }}>
                              🛡 {deal.warranty}
                            </div>
                          )}
                        </td>
                        <td>
                          <span style={{ 
                            padding: '0.2rem 0.5rem', 
                            background: '#151515', 
                            border: '1px solid #333', 
                            fontSize: '0.75rem', 
                            borderRadius: '3px',
                            color: 'var(--accent)',
                            fontWeight: 600
                          }}>
                            {deal.vendor_name || 'General'}
                          </span>
                        </td>

                        {/* Columna Precio Original */}
                        {(displayMode === 'both' || displayMode === 'original') && (
                          <td style={{ fontSize: '0.95rem', fontWeight: 600, color: '#e0e0e0' }}>
                            <span style={{ 
                              padding: '0.15rem 0.4rem', 
                              background: '#222', 
                              borderRadius: '3px', 
                              fontSize: '0.7rem', 
                              marginRight: '0.4rem',
                              color: isPen ? '#ffb74d' : 'var(--alert-green)'
                            }}>
                              {deal.currency_code}
                            </span>
                            {originalFormatted}
                          </td>
                        )}

                        {/* Columna Precio Convertido USD */}
                        {(displayMode === 'both' || displayMode === 'usd') && (
                          <td style={{ color: 'var(--alert-green)', fontWeight: 'bold', fontSize: '1.05rem' }}>
                            ${calculatedUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            {isPen && (
                              <div style={{ fontSize: '0.65rem', color: '#666', fontWeight: 'normal' }}>
                                (TC: {exchangeRate.toFixed(2)})
                              </div>
                            )}
                          </td>
                        )}

                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                            <span className={`status-indicator ${deal.stock_status === 'IN_STOCK' || deal.stock_status === 'LIMITED' ? '' : 'offline'}`}></span>
                            <span>{deal.stock_status === 'IN_STOCK' ? 'En Stock' : deal.stock_status === 'LIMITED' ? 'Stock Limitado' : deal.stock_status}</span>
                          </div>
                          <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
                            <span className="panel-chip success" style={{ fontSize: '0.62rem' }}>{deal.condition || 'NEW'}</span>
                            {deal.stock_quantity != null && (
                              <span className="panel-chip warning" style={{ fontSize: '0.62rem' }}>{deal.stock_quantity} uds</span>
                            )}
                          </div>
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          {new Date(deal.scraped_at).toLocaleTimeString()} ({new Date(deal.scraped_at).toLocaleDateString()})
                        </td>
                        <td>
                          {deal.product_url ? (
                            <a 
                              href={deal.product_url} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="sharp-btn" 
                              style={{ padding: '0.35rem 0.7rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}
                            >
                              VER OFERTA <ExternalLink size={12} />
                            </a>
                          ) : (
                            <span style={{ color: '#555' }}>-</span>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </motion.div>
      </div>
      {/* MODAL AMPLIAR IMAGEN DE PRODUCTO [SCRAP-04] */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', cursor: 'zoom-out' }}
        >
          <img src={previewImage} alt="Vista previa" style={{ maxWidth: '80vw', maxHeight: '80vh', background: '#fff', padding: '1rem', border: '2px solid var(--accent)' }} />
        </div>
      )}
    </motion.div>
  );
};
