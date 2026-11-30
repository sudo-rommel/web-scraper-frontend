import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ActivitySquare,
  CheckCircle2,
  Clock,
  Server,
  AlertTriangle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Terminal,
  Cpu,
} from 'lucide-react';
import { dashboardService } from '../../dashboard/services/dashboardService';
import { vendorService } from '../../vendors/services/vendorService';
import type { ScrapingLogItem, ScrapingLogsPageResponse, ScrapeJob } from '../../dashboard/types';
import type { Vendor } from '../../vendors/types';

export const MetricsPage = () => {
  const [data, setData] = useState<ScrapingLogsPageResponse | null>(null);
  const [jobs, setJobs] = useState<ScrapeJob[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [vendorId, setVendorId] = useState<string>('');
  const [httpStatus, setHttpStatus] = useState<string>('');
  const [onlyErrors, setOnlyErrors] = useState(false);

  const [selectedErrorLog, setSelectedErrorLog] = useState<ScrapingLogItem | null>(null);
  const [selectedJob, setSelectedJob] = useState<ScrapeJob | null>(null);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const [logsRes, jobsRes, vendRes] = await Promise.all([
        dashboardService.getScrapingLogs({
          page,
          page_size: pageSize,
          vendor_id: vendorId ? Number(vendorId) : undefined,
          http_status: httpStatus ? Number(httpStatus) : undefined,
          only_errors: onlyErrors,
        }),
        dashboardService.getScrapeJobs(12),
        vendorService.getVendors().catch(() => []),
      ]);
      setData(logsRes);
      setJobs(jobsRes);
      setVendors(vendRes);
    } catch (err) {
      console.error('Error cargando logs:', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, vendorId, httpStatus, onlyErrors]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  const summary = data?.summary;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <header className="sharp-header">
        <div>
          <h1><ActivitySquare size={28} color="var(--accent)" /> RENDIMIENTO, LOGS Y COLA ASÍNCRONA</h1>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', letterSpacing: '1px' }}>
            SPRINT 1 [SCRAP-02 / SCRAP-05] // AUDITORÍA DE EJECUCIONES, TIEMPOS DE RESPUESTA Y DIAGNÓSTICO WAF
          </div>
        </div>
        <button type="button" onClick={loadLogs} className="sharp-btn">
          <RefreshCw size={15} /> Actualizar
        </button>
      </header>

      {/* KPIs SUPERIORES [SCRAP-02] */}
      <div className="sharp-grid" style={{ marginBottom: '2rem' }}>
        <div className="sharp-panel">
          <div className="panel-title"><ActivitySquare size={16} /> Escaneos Hoy</div>
          <div className="panel-data" style={{ color: 'var(--accent)' }}>{summary?.scans_today ?? 0}</div>
          <div className="panel-meta"><span>REGISTROS EN SCRAPING_LOGS</span></div>
        </div>
        <div className="sharp-panel">
          <div className="panel-title"><CheckCircle2 size={16} /> Tasa de Éxito</div>
          <div className="panel-data" style={{ color: (summary?.success_rate_pct ?? 100) >= 80 ? '#00ff66' : '#ffb74d' }}>
            {summary?.success_rate_pct ?? 100}%
          </div>
          <div className="panel-meta"><span>CON REINTENTOS BACKOFF 1S/2S/4S</span></div>
        </div>
        <div className="sharp-panel">
          <div className="panel-title"><Clock size={16} /> Latencia Promedio</div>
          <div className="panel-data">{summary?.avg_scraping_ms ?? 0} <span className="panel-unit">ms</span></div>
          <div className="panel-meta"><span>SEMÁFORO MÁX 2 REQ/DOMINIO</span></div>
        </div>
        <div className="sharp-panel">
          <div className="panel-title"><Server size={16} /> Proveedores en Línea</div>
          <div className="panel-data" style={{ color: '#00ff66' }}>
            {summary?.online_vendors ?? 0} / {summary?.total_vendors ?? 0}
          </div>
          <div className="panel-meta"><span>APSCHEDULER INDEPENDIENTE</span></div>
        </div>
      </div>

      {/* COLA ASÍNCRONA DE EJECUCIONES [SCRAP-05] */}
      <div className="table-container" style={{ marginBottom: '2rem' }}>
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #222', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="section-title" style={{ margin: 0, fontSize: '0.95rem' }}>
            <Cpu size={16} color="var(--accent)" /> Cola de Ejecuciones Asíncronas Recientes ({jobs.length})
          </h2>
          <span style={{ fontSize: '0.72rem', color: '#777', fontFamily: 'monospace' }}>Haz clic en un job para ver su consola de eventos</span>
        </div>
        <table className="sharp-table">
          <thead>
            <tr>
              <th>JOB ID</th>
              <th>ALCANCE</th>
              <th>OBJETIVO</th>
              <th>ESTADO</th>
              <th>PROGRESO</th>
              <th>OFERTAS / ALERTAS</th>
              <th>ERRORES</th>
            </tr>
          </thead>
          <tbody>
            {jobs.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '1.5rem', color: '#777' }}>No hay trabajos encolados en esta sesión. Ejecuta un escaneo manual desde Dashboard, Proveedores o Productos.</td></tr>
            ) : (
              jobs.map((job) => (
                <tr key={job.job_id} onClick={() => setSelectedJob(job)} style={{ cursor: 'pointer' }}>
                  <td style={{ fontFamily: 'monospace', color: 'var(--accent)' }}>{job.job_id}</td>
                  <td><span className="panel-chip">{job.scope}</span></td>
                  <td style={{ fontWeight: 600 }}>{job.target_label}</td>
                  <td>
                    <span className={`panel-chip ${job.status === 'COMPLETED' ? 'success' : job.status === 'RUNNING' ? 'accent' : job.status === 'FAILED' ? '' : 'warning'}`} style={job.status === 'FAILED' ? { color: '#ff5555', borderColor: '#ff5555' } : undefined}>
                      {job.status}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'monospace' }}>{job.completed_tasks} / {job.total_tasks}</td>
                  <td>
                    <span style={{ color: '#00ff66', fontWeight: 700 }}>{job.offers_found}</span> ofertas ·{' '}
                    <span style={{ color: '#ffb74d', fontWeight: 700 }}>{job.alerts_triggered}</span> alertas
                  </td>
                  <td style={{ color: job.errors_count > 0 ? '#ff5555' : '#666', fontWeight: 700 }}>{job.errors_count}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* PANEL AUDITORÍA SCRAPING_LOGS PAGINADO [SCRAP-02] */}
      <div className="table-container">
        <div style={{ padding: '1.25rem', borderBottom: '1px solid #222', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h2 className="section-title" style={{ margin: 0, fontSize: '0.95rem' }}>
            <Terminal size={16} color="var(--accent)" /> Histórico de Auditoría (`scraping_logs`)
          </h2>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              value={vendorId}
              onChange={(e) => { setVendorId(e.target.value); setPage(1); }}
              style={{ background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.45rem 0.7rem', fontSize: '0.8rem' }}
            >
              <option value="">Todos los proveedores</option>
              {vendors.map((v) => (
                <option key={v.vendor_id} value={v.vendor_id}>{v.vendor_name}</option>
              ))}
            </select>

            <select
              value={httpStatus}
              onChange={(e) => { setHttpStatus(e.target.value); setPage(1); }}
              style={{ background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.45rem 0.7rem', fontSize: '0.8rem' }}
            >
              <option value="">Todos HTTP</option>
              <option value="200">HTTP 200 (OK)</option>
              <option value="403">HTTP 403 (WAF)</option>
              <option value="429">HTTP 429 (Rate Limit)</option>
              <option value="503">HTTP 503 (Bloqueo)</option>
              <option value="500">HTTP 500 (Error)</option>
            </select>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: '#ccc', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={onlyErrors}
                onChange={(e) => { setOnlyErrors(e.target.checked); setPage(1); }}
              />
              Solo errores
            </label>

            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
              style={{ background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.45rem 0.7rem', fontSize: '0.8rem' }}
            >
              <option value={10}>10 / pág</option>
              <option value={15}>15 / pág</option>
              <option value={30}>30 / pág</option>
              <option value={50}>50 / pág</option>
            </select>
          </div>
        </div>

        <table className="sharp-table">
          <thead>
            <tr>
              <th>FECHA / HORA</th>
              <th>PRODUCTO / P/N</th>
              <th>PROVEEDOR</th>
              <th>TIEMPO (MS)</th>
              <th>HTTP</th>
              <th>STOCK</th>
              <th>PRECIO USD</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--accent)' }}>Cargando logs...</td></tr>
            ) : !data || data.items.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: '#777' }}>No hay registros para los filtros seleccionados.</td></tr>
            ) : (
              data.items.map((row) => {
                const hasError = Boolean(row.error_message) || (row.http_status_code !== null && row.http_status_code !== undefined && row.http_status_code >= 400);
                return (
                  <tr
                    key={row.log_id}
                    onClick={() => hasError && setSelectedErrorLog(row)}
                    style={{ cursor: hasError ? 'pointer' : 'default', background: hasError ? 'rgba(255,51,51,0.04)' : 'transparent' }}
                    title={hasError ? 'Haz clic para ver el diagnóstico técnico del error' : undefined}
                  >
                    <td style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: '#aaa' }}>
                      {new Date(row.scraped_at).toLocaleString()}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{row.product_name}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--accent)', fontFamily: 'monospace' }}>{row.part_number || 'Sin P/N'}</div>
                    </td>
                    <td><span className="panel-chip">{row.vendor_name}</span></td>
                    <td style={{ fontFamily: 'monospace' }}>{row.scraping_ms != null ? `${row.scraping_ms} ms` : '-'}</td>
                    <td>
                      <span
                        className={`panel-chip ${hasError ? '' : 'success'}`}
                        style={hasError ? { color: '#ff5555', borderColor: '#ff5555' } : undefined}
                      >
                        {hasError && <AlertTriangle size={11} />}
                        {row.http_status_code || 200}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>
                      {row.stock_status}
                      {row.stock_quantity != null && <span style={{ color: '#ffb74d', marginLeft: '0.35rem' }}>({row.stock_quantity} uds)</span>}
                    </td>
                    <td style={{ fontWeight: 700, color: row.price_usd > 0 ? '#00ff66' : '#666' }}>
                      {row.price_usd > 0 ? `$${row.price_usd.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : 'SIN PRECIO'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* PAGINACIÓN */}
        <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid #222', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#aaa' }}>
          <span>Mostrando página {page} de {totalPages} ({data?.total ?? 0} registros totales)</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="sharp-btn" style={{ padding: '0.35rem 0.7rem' }}>
              <ChevronLeft size={14} /> Anterior
            </button>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="sharp-btn" style={{ padding: '0.35rem 0.7rem' }}>
              Siguiente <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL DIAGNÓSTICO DE ERROR [SCRAP-02] */}
      {selectedErrorLog && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 2500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="sharp-panel" style={{ width: '100%', maxWidth: '540px', borderColor: '#ff3333' }}>
            <h3 style={{ color: '#ff5555', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <AlertTriangle size={18} /> DIAGNÓSTICO TÉCNICO — LOG #{selectedErrorLog.log_id}
            </h3>
            <div style={{ fontSize: '0.82rem', color: '#ccc', display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <div><strong>Proveedor:</strong> {selectedErrorLog.vendor_name}</div>
              <div><strong>Producto:</strong> {selectedErrorLog.product_name}</div>
              <div><strong>Código HTTP:</strong> {selectedErrorLog.http_status_code}</div>
              <div><strong>Latencia:</strong> {selectedErrorLog.scraping_ms ?? 0} ms</div>
              <div style={{ background: '#0a0a0a', border: '1px solid #333', padding: '0.8rem', fontFamily: 'monospace', color: '#ff8888', marginTop: '0.5rem' }}>
                {selectedErrorLog.error_message || 'Bloqueo WAF / respuesta HTTP de error'}
              </div>
            </div>
            <button type="button" onClick={() => setSelectedErrorLog(null)} className="sharp-btn" style={{ width: '100%', justifyContent: 'center' }}>
              CERRAR DIAGNÓSTICO
            </button>
          </div>
        </div>
      )}

      {/* MODAL CONSOLA DE JOB ASÍNCRONO */}
      {selectedJob && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 2500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="sharp-panel" style={{ width: '100%', maxWidth: '640px', borderColor: 'var(--accent)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
              <h3 style={{ color: 'var(--accent)', fontFamily: 'monospace' }}>CONSOLA {selectedJob.job_id} ({selectedJob.status})</h3>
              <button onClick={() => setSelectedJob(null)} style={{ background: 'transparent', border: 'none', color: '#888', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ background: '#050505', border: '1px solid #222', padding: '1rem', maxHeight: '360px', overflowY: 'auto', fontFamily: 'monospace', fontSize: '0.78rem', color: '#00ff66', lineHeight: 1.6 }}>
              {selectedJob.logs.length === 0 ? 'Sin líneas de log registradas.' : selectedJob.logs.map((line, i) => <div key={i}>{line}</div>)}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
