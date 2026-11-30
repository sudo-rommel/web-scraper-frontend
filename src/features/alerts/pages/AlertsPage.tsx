import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  Plus,
  Trash2,
  Play,
  Mail,
  Send,
  BellOff,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Eye,
  Clock,
  Zap,
  History,
  Sliders,
  ShieldAlert,
  RefreshCw,
} from 'lucide-react';
import { alertService } from '../services/alertService';
import { dashboardService } from '../../dashboard/services/dashboardService';
import { vendorService } from '../../vendors/services/vendorService';
import type { AlertRule, AlertEvent, AlertLog, AlertConditionType } from '../types';
import type { Product } from '../../dashboard/types';
import type { Vendor } from '../../vendors/types';
import { useAuth } from '../../../core/auth/AuthContext';

const CONDITION_TEXT: Record<AlertConditionType, string> = {
  PRICE_BELOW: 'Precio menor a (<)',
  PRICE_ABOVE: 'Precio mayor a (>)',
  PRICE_DROP_PCT: 'Caída porcentual (>= %)',
  STOCK_RECOVERY: 'Recuperación de stock',
};

export const AlertsPage = () => {
  const { user, hasPermission } = useAuth();
  const canWrite = hasPermission('alerts:write');

  const [activeTab, setActiveTab] = useState<'rules' | 'events' | 'logs' | 'connectors'>('rules');
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [events, setEvents] = useState<AlertEvent[]>([]);
  const [logs, setLogs] = useState<AlertLog[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [channelFilter, setChannelFilter] = useState<string>('');

  // Modal Crear Regla
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    product_id: 0,
    vendor_id: '' as string,
    condition_type: 'PRICE_BELOW' as AlertConditionType,
    threshold_value: 3200,
    notify_in_app: true,
    notify_email: true,
    notify_telegram: true,
    recipient_email: user?.email || '',
    telegram_chat_id: user?.telegram_chat_id || '',
    email_frequency: (user?.email_digest_mode || 'IMMEDIATE') as 'IMMEDIATE' | 'DAILY_DIGEST',
  });

  // Modal Simulación Happy Path (Demo en Vivo)
  const [isSimModalOpen, setIsSimModalOpen] = useState(false);
  const [simForm, setSimForm] = useState({
    product_id: 0,
    vendor_id: '' as string,
    price_usd: 2790,
    stock_status: 'IN_STOCK',
    product_url: 'https://www.amazon.com/dp/B08XYZ1234',
  });
  const [simRunning, setSimRunning] = useState(false);

  // Modal Vista Previa HTML de Correo [ALERT-04]
  const [emailPreviewHtml, setEmailPreviewHtml] = useState<string | null>(null);
  const [connectorOutput, setConnectorOutput] = useState<any | null>(null);
  const [testChatId, setTestChatId] = useState(user?.telegram_chat_id || '');
  const [testEmail, setTestEmail] = useState(user?.email || '');

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [rulesData, eventsData, logsData, prodData, vendData] = await Promise.all([
        alertService.getRules(),
        alertService.getEvents({ days: 30, limit: 100 }),
        alertService.getLogs({ days: 30, channel: channelFilter || undefined }),
        dashboardService.getProducts(),
        vendorService.getVendors(),
      ]);
      setRules(rulesData);
      setEvents(eventsData);
      setLogs(logsData);
      setProducts(prodData);
      setVendors(vendData);
      if (prodData.length > 0) {
        setRuleForm((prev) => (prev.product_id === 0 ? { ...prev, product_id: prodData[0].product_id } : prev));
        setSimForm((prev) => (prev.product_id === 0 ? { ...prev, product_id: prodData[0].product_id } : prev));
      }
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error cargando módulo de alertas.', 'error');
    } finally {
      setLoading(false);
    }
  }, [channelFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Refresco en vivo cuando llega evento SSE
  useEffect(() => {
    const onLiveAlert = () => loadAll();
    window.addEventListener('cirion-alert-received', onLiveAlert);
    return () => window.removeEventListener('cirion-alert-received', onLiveAlert);
  }, [loadAll]);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleForm.product_id) {
      showToast('Selecciona un producto para la regla.', 'error');
      return;
    }
    try {
      await alertService.createRule({
        product_id: ruleForm.product_id,
        vendor_id: ruleForm.vendor_id ? Number(ruleForm.vendor_id) : null,
        condition_type: ruleForm.condition_type,
        threshold_value: Number(ruleForm.threshold_value),
        is_percentage: ruleForm.condition_type === 'PRICE_DROP_PCT',
        notify_in_app: ruleForm.notify_in_app,
        notify_email: ruleForm.notify_email,
        notify_telegram: ruleForm.notify_telegram,
        recipient_email: ruleForm.recipient_email || undefined,
        telegram_chat_id: ruleForm.telegram_chat_id || undefined,
        email_frequency: ruleForm.email_frequency,
      });
      setIsRuleModalOpen(false);
      showToast('Regla de alerta creada y activada en el motor.');
      await loadAll();
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error creando la regla.', 'error');
    }
  };

  const handleToggleRule = async (ruleId: number) => {
    try {
      await alertService.toggleRule(ruleId);
      showToast('Estado de la regla actualizado.');
      await loadAll();
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'No tienes permisos para modificar reglas.', 'error');
    }
  };

  const handleSnooze = async (ruleId: number, duration: '24h' | '7d' | 'indefinite' | 'clear') => {
    try {
      await alertService.snoozeRule(ruleId, duration);
      showToast(duration === 'clear' ? 'Silenciador removido.' : `Regla silenciada (${duration}).`);
      await loadAll();
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error aplicando snooze.', 'error');
    }
  };

  const handleDeleteRule = async (ruleId: number) => {
    try {
      await alertService.deleteRule(ruleId);
      showToast('Regla eliminada.');
      await loadAll();
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error eliminando regla.', 'error');
    }
  };

  const handleSimulateTrigger = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimRunning(true);
    try {
      const res = await alertService.simulatePrice({
        product_id: simForm.product_id,
        vendor_id: simForm.vendor_id ? Number(simForm.vendor_id) : undefined,
        price_usd: Number(simForm.price_usd),
        stock_status: simForm.stock_status,
        product_url: simForm.product_url,
        bypass_rate_limit: true,
      });
      setIsSimModalOpen(false);
      showToast(res.message, res.alerts_triggered > 0 ? 'success' : 'error');
      await loadAll();
      if (res.alerts_triggered > 0) {
        setActiveTab('events');
      }
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error ejecutando prueba en tiempo real.', 'error');
    } finally {
      setSimRunning(false);
    }
  };

  const handleEvaluateNow = async () => {
    try {
      const res = await alertService.evaluateRules();
      showToast(res.message);
      await loadAll();
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error evaluando reglas.', 'error');
    }
  };

  const handleOpenEmailPreview = async (eventId: number) => {
    try {
      const html = await alertService.getEventEmailPreview(eventId);
      setEmailPreviewHtml(html);
    } catch {
      showToast('Error cargando vista previa HTML del correo.', 'error');
    }
  };

  const handleTestTelegram = async () => {
    try {
      const res = await alertService.testTelegram(testChatId);
      setConnectorOutput({ type: 'TELEGRAM', data: res });
      showToast(`Telegram: estado ${res.status}`, res.status === 'FAILED' ? 'error' : 'success');
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error probando Telegram.', 'error');
    }
  };

  const handleTestEmail = async () => {
    try {
      const res = await alertService.testEmail(testEmail);
      setConnectorOutput({ type: 'EMAIL', data: res });
      if (res.html_preview) {
        setEmailPreviewHtml(res.html_preview);
      }
      showToast(`Email HTML: estado ${res.status}`, res.status === 'FAILED' ? 'error' : 'success');
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error probando Email.', 'error');
    }
  };

  const formatCondition = (rule: AlertRule) => {
    if (rule.condition_type === 'PRICE_BELOW') return `< $${rule.threshold_value.toLocaleString('en-US')}`;
    if (rule.condition_type === 'PRICE_ABOVE') return `> $${rule.threshold_value.toLocaleString('en-US')}`;
    if (rule.condition_type === 'PRICE_DROP_PCT') return `Caída ≥ ${rule.threshold_value}%`;
    return 'Recuperación Stock';
  };

  const isSnoozed = (rule: AlertRule) => {
    if (rule.snooze_indefinite) return 'INDEFINIDO';
    if (rule.snoozed_until && new Date(rule.snoozed_until) > new Date()) {
      return `Hasta ${new Date(rule.snoozed_until).toLocaleString()}`;
    }
    return null;
  };

  const activeRulesCount = rules.filter((r) => r.is_active).length;
  const unreadEventsCount = events.filter((e) => !e.is_read).length;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: 3000,
            padding: '1rem 1.4rem',
            background: toast.type === 'success' ? 'rgba(0, 255, 102, 0.12)' : 'rgba(255, 51, 51, 0.12)',
            border: `1px solid ${toast.type === 'success' ? '#00ff66' : '#ff3333'}`,
            color: toast.type === 'success' ? '#00ff66' : '#ff6666',
            fontFamily: 'monospace',
            backdropFilter: 'blur(8px)',
          }}
        >
          {toast.message}
        </div>
      )}

      {/* CABECERA */}
      <header className="sharp-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1><Bell size={28} color="var(--accent)" /> MOTOR DE ALERTAS & NOTIFICACIONES</h1>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', letterSpacing: '1px' }}>
            SPRINT 5 // EVALUACIÓN EN TIEMPO REAL · TELEGRAM BOT · PLANTILLAS HTML · SNOOZE & RATE-LIMIT
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="sharp-btn" onClick={loadAll} style={{ padding: '0.55rem 0.9rem' }}>
            <RefreshCw size={15} /> Refrescar
          </button>
          {canWrite && (
            <>
              <button
                type="button"
                className="sharp-btn"
                onClick={handleEvaluateNow}
                style={{ borderColor: '#ffb74d', color: '#ffb74d', padding: '0.55rem 0.9rem' }}
              >
                <Play size={15} /> Evaluar Reglas
              </button>
              <button
                type="button"
                className="sharp-btn"
                onClick={() => setIsSimModalOpen(true)}
                style={{ borderColor: '#00ff66', color: '#00ff66', padding: '0.55rem 1rem' }}
              >
                <Zap size={15} /> Probar Disparo en Vivo
              </button>
              <button type="button" className="sharp-btn" onClick={() => setIsRuleModalOpen(true)}>
                <Plus size={16} /> Nueva Regla
              </button>
            </>
          )}
        </div>
      </header>

      {!canWrite && (
        <div style={{
          background: 'rgba(255, 183, 77, 0.08)',
          border: '1px solid rgba(255, 183, 77, 0.35)',
          padding: '0.8rem 1rem',
          marginBottom: '1.5rem',
          color: '#ffb74d',
          fontSize: '0.82rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
        }}>
          <ShieldAlert size={16} />
          Modo solo lectura ({user?.role}): puedes consultar reglas, alertas disparadas y logs, pero no crear ni silenciar reglas.
        </div>
      )}

      {/* KPIs */}
      <div className="sharp-grid" style={{ marginBottom: '2rem' }}>
        <div className="sharp-panel">
          <div className="panel-title"><Sliders size={16} /> Reglas Activas</div>
          <div className="panel-data" style={{ color: 'var(--accent)' }}>{activeRulesCount} / {rules.length}</div>
          <div className="panel-meta"><span>RATE-LIMIT: 1 ALERTA / 24H (EXCEPTO &gt;5%)</span></div>
        </div>
        <div className="sharp-panel">
          <div className="panel-title"><Zap size={16} /> Disparadas (30 días)</div>
          <div className="panel-data" style={{ color: '#00ff66' }}>{events.length}</div>
          <div className="panel-meta"><span>EVALUACIÓN AUTOMÁTICA POST-SCRAPING</span></div>
        </div>
        <div className="sharp-panel">
          <div className="panel-title"><Bell size={16} /> Sin Leer</div>
          <div className="panel-data" style={{ color: unreadEventsCount > 0 ? '#ff6666' : '#fff' }}>{unreadEventsCount}</div>
          <div className="panel-meta"><span>STREAM SSE TIEMPO REAL ACTIVO</span></div>
        </div>
        <div className="sharp-panel">
          <div className="panel-title"><History size={16} /> Despachos Multicanal</div>
          <div className="panel-data">{logs.length}</div>
          <div className="panel-meta"><span>IN-APP · EMAIL HTML · TELEGRAM</span></div>
        </div>
      </div>

      {/* TABS */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid #222', paddingBottom: '0.75rem', flexWrap: 'wrap' }}>
        {[
          { id: 'rules', label: `Reglas (${rules.length})` },
          { id: 'events', label: `Alertas Disparadas (${events.length})` },
          { id: 'logs', label: `Histórico 30d / Despachos (${logs.length})` },
          { id: 'connectors', label: 'Conectores Telegram & Email' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as any)}
            className="sharp-btn"
            style={{
              padding: '0.45rem 1rem',
              fontSize: '0.78rem',
              background: activeTab === t.id ? 'var(--accent)' : 'transparent',
              color: activeTab === t.id ? '#000' : '#bbb',
              borderColor: activeTab === t.id ? 'var(--accent)' : '#333',
              boxShadow: 'none',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: REGLAS */}
      {activeTab === 'rules' && (
        <div className="table-container">
          <table className="sharp-table">
            <thead>
              <tr>
                <th>PRODUCTO / P/N</th>
                <th>PROVEEDOR</th>
                <th>CONDICIÓN</th>
                <th>CANALES ACTIVOS</th>
                <th>ÚLTIMA EJECUCIÓN</th>
                <th>SNOOZE / SILENCIADOR</th>
                <th>ESTADO</th>
                {canWrite && <th>ACCIONES</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--accent)' }}>Cargando reglas...</td></tr>
              ) : rules.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>
                    No hay reglas configuradas aún. Haz clic en <strong>"Nueva Regla"</strong> para iniciar el Happy Path.
                  </td>
                </tr>
              ) : (
                rules.map((rule) => {
                  const snoozeTxt = isSnoozed(rule);
                  return (
                    <tr key={rule.rule_id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#fff' }}>{rule.product_name || `Producto #${rule.product_id}`}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--accent)', fontFamily: 'monospace' }}>{rule.part_number || 'Sin P/N'}</div>
                      </td>
                      <td>{rule.vendor_name || 'Todos'}</td>
                      <td>
                        <span className="panel-chip accent" style={{ fontWeight: 700 }}>{formatCondition(rule)}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          {rule.notify_in_app && <span className="panel-chip success">IN-APP</span>}
                          {rule.notify_email && <span className="panel-chip warning">EMAIL ({rule.email_frequency === 'DAILY_DIGEST' ? 'Diario' : 'Inmed.'})</span>}
                          {rule.notify_telegram && <span className="panel-chip accent">TELEGRAM</span>}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.78rem', fontFamily: 'monospace', color: '#aaa' }}>
                        {rule.last_triggered_at ? new Date(rule.last_triggered_at).toLocaleString() : 'Nunca disparada'}
                      </td>
                      <td>
                        {snoozeTxt ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                            <span className="panel-chip warning"><BellOff size={11} /> {snoozeTxt}</span>
                            {canWrite && (
                              <button
                                type="button"
                                onClick={() => handleSnooze(rule.rule_id, 'clear')}
                                style={{ background: 'transparent', border: 'none', color: 'var(--accent)', fontSize: '0.7rem', cursor: 'pointer', textAlign: 'left' }}
                              >
                                Quitar silenciador
                              </button>
                            )}
                          </div>
                        ) : canWrite ? (
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) {
                                handleSnooze(rule.rule_id, e.target.value as any);
                                e.target.value = '';
                              }
                            }}
                            style={{ background: '#0a0a0a', border: '1px solid #333', color: '#ccc', padding: '0.3rem 0.5rem', fontSize: '0.75rem' }}
                          >
                            <option value="">Silenciar...</option>
                            <option value="24h">Silenciar 24h</option>
                            <option value="7d">Silenciar 7 días</option>
                            <option value="indefinite">Indefinido</option>
                          </select>
                        ) : (
                          <span style={{ color: '#666', fontSize: '0.75rem' }}>Activo</span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={!canWrite}
                          onClick={() => handleToggleRule(rule.rule_id)}
                          style={{
                            background: rule.is_active ? 'rgba(0,255,102,0.12)' : 'rgba(255,51,51,0.12)',
                            border: `1px solid ${rule.is_active ? '#00ff66' : '#ff3333'}`,
                            color: rule.is_active ? '#00ff66' : '#ff3333',
                            padding: '0.35rem 0.7rem',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: canWrite ? 'pointer' : 'not-allowed',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                          }}
                        >
                          {rule.is_active ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                          {rule.is_active ? 'ACTIVA' : 'PAUSADA'}
                        </button>
                      </td>
                      {canWrite && (
                        <td>
                          <button
                            type="button"
                            onClick={() => handleDeleteRule(rule.rule_id)}
                            className="sharp-btn danger"
                            style={{ padding: '0.35rem', borderColor: '#ff3333', color: '#ff3333', boxShadow: 'none' }}
                            title="Eliminar regla"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: EVENTOS DISPARADOS */}
      {activeTab === 'events' && (
        <div className="table-container">
          <table className="sharp-table">
            <thead>
              <tr>
                <th>FECHA / HORA</th>
                <th>PRODUCTO</th>
                <th>PROVEEDOR</th>
                <th>PRECIO DETECTADO</th>
                <th>AHORRO / VAR.</th>
                <th>DETALLE</th>
                <th>ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {events.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>No hay eventos disparados en los últimos 30 días.</td></tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.event_id} style={{ background: ev.is_read ? 'transparent' : 'rgba(0,240,255,0.03)' }}>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: '#aaa' }}>
                      {new Date(ev.triggered_at).toLocaleString()}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{ev.product_name || `#${ev.product_id}`}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--accent)', fontFamily: 'monospace' }}>{ev.part_number || ''}</div>
                    </td>
                    <td><span className="panel-chip">{ev.vendor_name}</span></td>
                    <td>
                      <div style={{ color: '#00ff66', fontWeight: 800, fontSize: '1rem' }}>
                        ${ev.detected_price_usd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                      {ev.previous_price_usd && (
                        <div style={{ fontSize: '0.7rem', color: '#777', textDecoration: 'line-through' }}>
                          Antes: ${ev.previous_price_usd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </div>
                      )}
                    </td>
                    <td>
                      {ev.savings_pct !== null && ev.savings_pct !== undefined ? (
                        <span className="panel-chip success">{ev.savings_pct.toFixed(1)}%</span>
                      ) : (
                        <span className="panel-chip accent">STOCK</span>
                      )}
                    </td>
                    <td style={{ maxWidth: '280px', fontSize: '0.8rem', color: '#ccc' }}>{ev.message}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenEmailPreview(ev.event_id)}
                          className="sharp-btn"
                          style={{ padding: '0.3rem 0.55rem', fontSize: '0.7rem', boxShadow: 'none' }}
                          title="Ver plantilla HTML de correo [ALERT-04]"
                        >
                          <Eye size={13} /> HTML
                        </button>
                        {ev.product_url && (
                          <a
                            href={ev.product_url}
                            target="_blank"
                            rel="noreferrer"
                            className="sharp-btn"
                            style={{ padding: '0.3rem 0.55rem', fontSize: '0.7rem', textDecoration: 'none', boxShadow: 'none' }}
                          >
                            <ExternalLink size={13} />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: HISTÓRICO DE DESPACHOS (alert_logs) */}
      {activeTab === 'logs' && (
        <div className="table-container">
          <div style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #222' }}>
            <span style={{ fontSize: '0.82rem', color: '#bbb' }}>Auditoría de envíos multicanal (últimos 30 días)</span>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              style={{ background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.4rem 0.8rem', fontFamily: 'monospace' }}
            >
              <option value="">Todos los canales</option>
              <option value="IN_APP">IN_APP</option>
              <option value="EMAIL">EMAIL</option>
              <option value="TELEGRAM">TELEGRAM</option>
            </select>
          </div>
          <table className="sharp-table">
            <thead>
              <tr>
                <th>FECHA / HORA</th>
                <th>EVENTO</th>
                <th>CANAL</th>
                <th>DESTINATARIO</th>
                <th>ESTADO ENTREGA</th>
                <th>DIAGNÓSTICO</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>Sin despachos registrados.</td></tr>
              ) : (
                logs.map((lg) => (
                  <tr key={lg.alert_log_id}>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: '#aaa' }}>{new Date(lg.sent_at).toLocaleString()}</td>
                    <td>#{lg.event_id}</td>
                    <td>
                      <span className={`panel-chip ${lg.channel === 'TELEGRAM' ? 'accent' : lg.channel === 'EMAIL' ? 'warning' : 'success'}`}>
                        {lg.channel}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{lg.recipient || '-'}</td>
                    <td>
                      <span className={`panel-chip ${lg.delivery_status === 'SENT' ? 'success' : lg.delivery_status === 'FAILED' ? '' : 'warning'}`} style={lg.delivery_status === 'FAILED' ? { color: '#ff5555', borderColor: '#ff5555' } : undefined}>
                        {lg.delivery_status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.76rem', color: '#999', maxWidth: '300px' }}>{lg.error_detail || 'Despacho exitoso'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: CONECTORES TELEGRAM & EMAIL */}
      {activeTab === 'connectors' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div className="sharp-panel">
            <h3 style={{ color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Send size={18} /> CONECTOR BOT DE TELEGRAM [ALERT-03]
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#aaa', marginBottom: '1rem' }}>
              Envía mensajes estructurados con botón inline directo a la tienda usando <code>TELEGRAM_BOT_TOKEN</code> y <code>TELEGRAM_CHAT_ID</code>. Incluye soporte para comando <code>/status</code>.
            </p>
            <input
              type="text"
              value={testChatId}
              onChange={(e) => setTestChatId(e.target.value)}
              placeholder="Chat ID (opcional si está en .env)"
              style={{ width: '100%', background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.65rem', marginBottom: '1rem', fontFamily: 'monospace' }}
            />
            <button type="button" disabled={!canWrite} onClick={handleTestTelegram} className="sharp-btn" style={{ justifyContent: 'center' }}>
              <Send size={15} /> PROBAR CONEXIÓN TELEGRAM
            </button>
          </div>

          <div className="sharp-panel">
            <h3 style={{ color: '#ffb74d', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Mail size={18} /> PLANTILLAS HTML EMAIL (JINJA2 + AIOSMTPLIB) [ALERT-04]
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#aaa', marginBottom: '1rem' }}>
              Renderiza correos responsivos corporativos para Gmail/Outlook con precio anterior, nuevo precio, ahorro % y botón de compra + enlace de snooze.
            </p>
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="Correo destinatario de prueba"
              style={{ width: '100%', background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.65rem', marginBottom: '1rem', fontFamily: 'monospace' }}
            />
            <button type="button" disabled={!canWrite} onClick={handleTestEmail} className="sharp-btn" style={{ justifyContent: 'center', borderColor: '#ffb74d', color: '#ffb74d' }}>
              <Mail size={15} /> PROBAR Y PREVISUALIZAR EMAIL HTML
            </button>
          </div>

          {connectorOutput && (
            <div className="sharp-panel" style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 700, marginBottom: '0.5rem' }}>
                RESULTADO DE PRUEBA ({connectorOutput.type}) — ESTADO: {connectorOutput.data.status}
              </div>
              <pre style={{ background: '#050505', border: '1px solid #222', padding: '1rem', overflowX: 'auto', fontSize: '0.75rem', color: '#ccc' }}>
                {JSON.stringify(connectorOutput.data.preview_payload || { recipient: connectorOutput.data.recipient, error_detail: connectorOutput.data.error_detail }, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* MODAL CREAR REGLA */}
      {isRuleModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 2500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="sharp-panel" style={{ width: '100%', maxWidth: '560px', borderColor: 'var(--accent)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ color: 'var(--accent)', letterSpacing: '1px' }}>NUEVA REGLA DE ALERTA</h3>
              <button onClick={() => setIsRuleModalOpen(false)} style={{ background: 'transparent', border: 'none', color: '#888', cursor: 'pointer' }}>✕</button>
            </div>

            <form onSubmit={handleCreateRule} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#aaa', marginBottom: '0.35rem' }}>PRODUCTO MONITOREADO *</label>
                <select
                  value={ruleForm.product_id}
                  onChange={(e) => setRuleForm({ ...ruleForm, product_id: Number(e.target.value) })}
                  required
                  style={{ width: '100%', background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.7rem' }}
                >
                  {products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>
                      {p.product_name} {p.part_number ? `(${p.part_number})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#aaa', marginBottom: '0.35rem' }}>PROVEEDOR (OPCIONAL)</label>
                  <select
                    value={ruleForm.vendor_id}
                    onChange={(e) => setRuleForm({ ...ruleForm, vendor_id: e.target.value })}
                    style={{ width: '100%', background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.7rem' }}
                  >
                    <option value="">Todos los proveedores</option>
                    {vendors.map((v) => (
                      <option key={v.vendor_id} value={v.vendor_id}>{v.vendor_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#aaa', marginBottom: '0.35rem' }}>CONDICIÓN</label>
                  <select
                    value={ruleForm.condition_type}
                    onChange={(e) => setRuleForm({ ...ruleForm, condition_type: e.target.value as AlertConditionType })}
                    style={{ width: '100%', background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.7rem' }}
                  >
                    {Object.entries(CONDITION_TEXT).map(([k, label]) => (
                      <option key={k} value={k}>{label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {ruleForm.condition_type !== 'STOCK_RECOVERY' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#aaa', marginBottom: '0.35rem' }}>
                    {ruleForm.condition_type === 'PRICE_DROP_PCT' ? 'PORCENTAJE DE CAÍDA (%)' : 'VALOR UMBRAL EN USD ($)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={ruleForm.threshold_value}
                    onChange={(e) => setRuleForm({ ...ruleForm, threshold_value: Number(e.target.value) })}
                    style={{ width: '100%', background: '#0a0a0a', border: '1px solid var(--accent)', color: '#fff', padding: '0.7rem', fontFamily: 'monospace' }}
                  />
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#aaa', marginBottom: '0.5rem' }}>CANALES DE NOTIFICACIÓN</label>
                <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.82rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={ruleForm.notify_in_app} onChange={(e) => setRuleForm({ ...ruleForm, notify_in_app: e.target.checked })} />
                    In-App (Campana en vivo)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={ruleForm.notify_email} onChange={(e) => setRuleForm({ ...ruleForm, notify_email: e.target.checked })} />
                    Email HTML
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={ruleForm.notify_telegram} onChange={(e) => setRuleForm({ ...ruleForm, notify_telegram: e.target.checked })} />
                    Bot de Telegram
                  </label>
                </div>
              </div>

              {ruleForm.notify_email && (
                <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '0.75rem' }}>
                  <input
                    type="email"
                    value={ruleForm.recipient_email}
                    onChange={(e) => setRuleForm({ ...ruleForm, recipient_email: e.target.value })}
                    placeholder="Correo destinatario"
                    style={{ background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.6rem', fontSize: '0.82rem' }}
                  />
                  <select
                    value={ruleForm.email_frequency}
                    onChange={(e) => setRuleForm({ ...ruleForm, email_frequency: e.target.value as any })}
                    style={{ background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.6rem', fontSize: '0.82rem' }}
                  >
                    <option value="IMMEDIATE">Correo inmediato</option>
                    <option value="DAILY_DIGEST">Resumen diario</option>
                  </select>
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setIsRuleModalOpen(false)} className="sharp-btn" style={{ flex: 1, justifyContent: 'center', borderColor: '#444', color: '#aaa' }}>
                  CANCELAR
                </button>
                <button type="submit" className="sharp-btn" style={{ flex: 1, justifyContent: 'center' }}>
                  GUARDAR REGLA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DEMO HAPPY PATH: SIMULAR DETECCIÓN EN TIEMPO REAL */}
      {isSimModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 2500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="sharp-panel" style={{ width: '100%', maxWidth: '500px', borderColor: '#00ff66' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ color: '#00ff66', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Zap size={18} /> PROBAR DISPARO DE ALERTA EN TIEMPO REAL
              </h3>
              <button onClick={() => setIsSimModalOpen(false)} style={{ background: 'transparent', border: 'none', color: '#888', cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ fontSize: '0.78rem', color: '#aaa', marginBottom: '1rem' }}>
              Registra una captura de precio en <code>scraping_logs</code> y dispara inmediatamente el motor de evaluación, SSE in-app, plantilla HTML de correo y conector de Telegram.
            </p>
            <form onSubmit={handleSimulateTrigger} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#aaa', marginBottom: '0.3rem' }}>PRODUCTO</label>
                <select
                  value={simForm.product_id}
                  onChange={(e) => setSimForm({ ...simForm, product_id: Number(e.target.value) })}
                  style={{ width: '100%', background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.65rem' }}
                >
                  {products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>{p.product_name}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#aaa', marginBottom: '0.3rem' }}>PROVEEDOR</label>
                  <select
                    value={simForm.vendor_id}
                    onChange={(e) => setSimForm({ ...simForm, vendor_id: e.target.value })}
                    style={{ width: '100%', background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.65rem' }}
                  >
                    <option value="">Automático</option>
                    {vendors.map((v) => (
                      <option key={v.vendor_id} value={v.vendor_id}>{v.vendor_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#aaa', marginBottom: '0.3rem' }}>PRECIO DETECTADO (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={simForm.price_usd}
                    onChange={(e) => setSimForm({ ...simForm, price_usd: Number(e.target.value) })}
                    style={{ width: '100%', background: '#0a0a0a', border: '1px solid #00ff66', color: '#00ff66', padding: '0.65rem', fontWeight: 700, fontFamily: 'monospace' }}
                  />
                </div>
              </div>
              <button type="submit" disabled={simRunning} className="sharp-btn" style={{ justifyContent: 'center', borderColor: '#00ff66', color: '#00ff66' }}>
                <Clock size={15} /> {simRunning ? 'EVALUANDO MOTOR...' : 'DISPARAR EVALUACIÓN EN TIEMPO REAL'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL VISTA PREVIA EMAIL HTML [ALERT-04] */}
      {emailPreviewHtml && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 2600, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="sharp-panel" style={{ width: '100%', maxWidth: '680px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', borderColor: 'var(--accent)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ color: 'var(--accent)', fontSize: '0.95rem' }}>VISTA PREVIA PLANTILLA HTML CORPORATIVA (JINJA2)</h3>
              <button onClick={() => setEmailPreviewHtml(null)} style={{ background: 'transparent', border: 'none', color: '#888', cursor: 'pointer', fontSize: '1rem' }}>✕</button>
            </div>
            <iframe
              title="Vista previa de correo HTML"
              srcDoc={emailPreviewHtml}
              style={{ width: '100%', height: '540px', border: '1px solid #333', background: '#050505' }}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
};
