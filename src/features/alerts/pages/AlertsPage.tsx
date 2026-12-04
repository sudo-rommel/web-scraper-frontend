import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, Plus, Play, Zap, RefreshCw, Trash2, Check, AlertCircle,
  Mail, Send, PauseCircle, Volume2, X, ExternalLink, Activity,
  Sliders, History, Radio
} from 'lucide-react';
import { alertService } from '../services/alertService';
import { dashboardService } from '../../dashboard/services/dashboardService';
import { vendorService } from '../../vendors/services/vendorService';
import type { AlertRule, AlertEvent, AlertLog, AlertConditionType } from '../types';
import type { Product } from '../../dashboard/types';
import type { Vendor } from '../../vendors/types';

const CONDITION_TEXT: Record<AlertConditionType, string> = {
  PRICE_BELOW: 'Precio menor a (<)',
  PRICE_ABOVE: 'Precio mayor a (>)',
  PRICE_DROP_PCT: 'Caída porcentual (>= %)',
  STOCK_RECOVERY: 'Recuperación de stock',
};

export const AlertsPage = () => {
  const [activeTab, setActiveTab] = useState<'rules' | 'events' | 'logs' | 'connectors'>('rules');
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [events, setEvents] = useState<AlertEvent[]>([]);
  const [logs, setLogs] = useState<AlertLog[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Modales
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [isSimulateModalOpen, setIsSimulateModalOpen] = useState(false);
  const [productQuery, setProductQuery] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [simProductQuery, setSimProductQuery] = useState('');
  const [showSimDropdown, setShowSimDropdown] = useState(false);

  const [ruleForm, setRuleForm] = useState({
    product_id: 0,
    vendor_id: '' as string | number,
    condition_type: 'PRICE_BELOW' as AlertConditionType,
    threshold_value: 100,
    notify_in_app: true,
    notify_email: false,
    notify_telegram: false,
    recipient_email: '',
    telegram_chat_id: '',
    email_frequency: 'IMMEDIATE',
  });

  const [simForm, setSimForm] = useState({
    product_id: 0,
    vendor_id: '' as string | number,
    new_price_usd: 99.0,
    stock_status: 'IN_STOCK',
  });

  const [testEmail, setTestEmail] = useState('');
  const [testChatId, setTestChatId] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [rulesData, eventsData, logsData, prodsData, vendsData] = await Promise.all([
        alertService.getRules().catch(() => []),
        alertService.getEvents({ limit: 50 }).catch(() => []),
        alertService.getLogs({ limit: 50 }).catch(() => []),
        dashboardService.getProducts().catch(() => []),
        vendorService.getVendors().catch(() => []),
      ]);
      setRules(rulesData);
      setEvents(eventsData);
      setLogs(logsData);
      setProducts(prodsData);
      setVendors(vendsData);

      if (prodsData.length > 0 && ruleForm.product_id === 0) {
        setRuleForm((prev) => ({ ...prev, product_id: prodsData[0].product_id }));
        setSimForm((prev) => ({ ...prev, product_id: prodsData[0].product_id }));
      }
    } catch {
      showToast('Error conectando con el motor de alertas.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleForm.product_id) return;
    try {
      await alertService.createRule({
        product_id: Number(ruleForm.product_id),
        vendor_id: ruleForm.vendor_id ? Number(ruleForm.vendor_id) : null,
        condition_type: ruleForm.condition_type,
        threshold_value: Number(ruleForm.threshold_value),
        is_percentage: ruleForm.condition_type === 'PRICE_DROP_PCT',
        notify_in_app: ruleForm.notify_in_app,
        notify_email: ruleForm.notify_email,
        notify_telegram: ruleForm.notify_telegram,
        recipient_email: ruleForm.recipient_email || undefined,
        telegram_chat_id: ruleForm.telegram_chat_id || undefined,
        email_frequency: ruleForm.email_frequency as 'IMMEDIATE' | 'DAILY_DIGEST',
        is_active: true,
      });
      showToast('Regla de alerta creada correctamente.', 'success');
      setIsRuleModalOpen(false);
      await loadData();
    } catch {
      showToast('Error al crear la regla.', 'error');
    }
  };

  const handleToggleRule = async (rule: AlertRule) => {
    try {
      await alertService.toggleRule(rule.rule_id);
      showToast(rule.is_active ? 'Regla pausada.' : 'Regla activada.', 'info');
      await loadData();
    } catch {
      showToast('No se pudo actualizar la regla.', 'error');
    }
  };

  const handleSnoozeRule = async (rule: AlertRule) => {
    try {
      await alertService.snoozeRule(rule.rule_id, '24h');
      showToast('Regla silenciada por 24h.', 'info');
      await loadData();
    } catch {
      showToast('Error al silenciar regla.', 'error');
    }
  };

  const handleDeleteRule = async (ruleId: number) => {
    try {
      await alertService.deleteRule(ruleId);
      showToast('Regla eliminada.', 'info');
      await loadData();
    } catch {
      showToast('Error al eliminar regla.', 'error');
    }
  };

  const handleEvaluateAll = async () => {
    try {
      setEvaluating(true);
      const res = await alertService.evaluateRules();
      showToast(res.message || 'Evaluación completada.', 'success');
      await loadData();
    } catch {
      showToast('Error evaluando reglas.', 'error');
    } finally {
      setEvaluating(false);
    }
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await alertService.simulatePrice({
        product_id: Number(simForm.product_id),
        vendor_id: simForm.vendor_id ? Number(simForm.vendor_id) : undefined,
        price_usd: Number(simForm.new_price_usd),
        stock_status: simForm.stock_status,
        bypass_rate_limit: true,
      });
      showToast(res.message || 'Disparo simulado ejecutado.', 'success');
      setIsSimulateModalOpen(false);
      await loadData();
    } catch {
      showToast('Error en simulación.', 'error');
    }
  };

  const handleMarkRead = async (eventId: number) => {
    try {
      await alertService.markEventRead(eventId);
      setEvents((prev) => prev.map((ev) => (ev.event_id === eventId ? { ...ev, is_read: true } : ev)));
    } catch {
      showToast('Error marcando evento.', 'error');
    }
  };

  const handleTestEmail = async () => {
    try {
      const res = await alertService.testEmail(testEmail || undefined);
      showToast(`${res.status}: ${res.detail || 'Prueba ejecutada'}`, res.status === 'FAILED' ? 'error' : 'success');
    } catch {
      showToast('Error probando Resend.', 'error');
    }
  };

  const handleTestTelegram = async () => {
    try {
      const res = await alertService.testTelegram(testChatId || undefined);
      showToast(`${res.status}: ${res.detail || 'Prueba ejecutada'}`, res.status === 'FAILED' ? 'error' : 'success');
    } catch {
      showToast('Error probando Telegram.', 'error');
    }
  };

  const activeRulesCount = rules.filter((r) => r.is_active).length;
  const unreadEventsCount = events.filter((e) => !e.is_read).length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="max-w-7xl mx-auto p-4 md:p-8 space-y-6"
    >
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className={`fixed top-5 right-5 z-50 px-4 py-3 rounded border shadow-xl text-xs font-medium flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-emerald-950/90 text-emerald-300 border-emerald-800'
                : toast.type === 'error'
                ? 'bg-red-950/90 text-red-300 border-red-800'
                : 'bg-zinc-900 text-zinc-100 border-zinc-700'
            }`}
          >
            {toast.type === 'success' ? <Check size={14} /> : <AlertCircle size={14} />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400 font-mono">
              SPRINT 5 // ALERTAS MULTICANAL
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono text-emerald-500 bg-emerald-500/10 border border-emerald-500/20">
              RESEND · TELEGRAM · IN-APP
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-0.5">
            Motor de Alertas y Notificaciones
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Monitoreo automático de caídas de precio, umbrales objetivo y recuperación de stock.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="h-10 px-3 inline-flex items-center gap-2 text-xs font-semibold rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refrescar</span>
          </button>

          <button
            type="button"
            onClick={handleEvaluateAll}
            disabled={evaluating}
            className="h-10 px-3.5 inline-flex items-center gap-2 text-xs font-semibold rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 transition-colors"
          >
            <Play size={14} className={evaluating ? 'animate-pulse' : ''} />
            <span>{evaluating ? 'Evaluando...' : 'Evaluar Reglas'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSimulateModalOpen(true)}
            className="h-10 px-3.5 inline-flex items-center gap-2 text-xs font-semibold rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 transition-colors"
          >
            <Zap size={14} />
            <span className="hidden sm:inline">Simular Disparo</span>
          </button>

          <button
            type="button"
            onClick={() => setIsRuleModalOpen(true)}
            className="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold rounded bg-zinc-950 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
          >
            <Plus size={14} />
            <span>Nueva Regla</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <Sliders size={14} /> Reglas Activas
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-950 dark:text-zinc-50 mt-2">
            {activeRulesCount} <span className="text-sm font-normal text-zinc-400">/ {rules.length}</span>
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            Rate-limit: 1 alerta / 24h
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <Activity size={14} /> Disparadas
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-950 dark:text-zinc-50 mt-2">
            {events.length}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            Evaluación automática post-scraping
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <Bell size={14} /> Sin Leer
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-950 dark:text-zinc-50 mt-2">
            {unreadEventsCount}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            Alertas pendientes de revisión
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <Radio size={14} /> Despachos
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-950 dark:text-zinc-50 mt-2">
            {logs.length}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            In-App · Resend · Telegram
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto">
        {[
          { id: 'rules', label: `Reglas (${rules.length})`, icon: Sliders },
          { id: 'events', label: `Alertas Disparadas (${events.length})`, icon: Bell },
          { id: 'logs', label: `Histórico Despachos (${logs.length})`, icon: History },
          { id: 'connectors', label: 'Conectores Resend & Telegram', icon: Send },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                isActive
                  ? 'border-zinc-950 text-zinc-950 dark:border-zinc-50 dark:text-zinc-50'
                  : 'border-transparent text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab: Reglas */}
      {activeTab === 'rules' && (
        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/60 dark:bg-zinc-950/60 text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <th className="py-3 px-4">Producto / Objetivo</th>
                  <th className="py-3 px-4">Tienda</th>
                  <th className="py-3 px-4">Condición</th>
                  <th className="py-3 px-4">Canales</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
                {rules.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-zinc-400">
                      No hay reglas configuradas aún. Haz clic en <strong>"Nueva Regla"</strong> para comenzar.
                    </td>
                  </tr>
                ) : (
                  rules.map((rule) => (
                    <tr key={rule.rule_id} className="hover:bg-zinc-100/50 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="py-3 px-4 font-semibold text-zinc-950 dark:text-zinc-50">
                        {rule.product_name || `Producto #${rule.product_id}`}
                      </td>
                      <td className="py-3 px-4 font-mono text-zinc-500 dark:text-zinc-400">
                        {rule.vendor_name || 'Todas'}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <span className="text-zinc-700 dark:text-zinc-300">
                          {CONDITION_TEXT[rule.condition_type]}
                        </span>{' '}
                        <strong className="text-zinc-950 dark:text-zinc-50">
                          {rule.is_percentage ? `${rule.threshold_value}%` : `$${rule.threshold_value}`}
                        </strong>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-mono text-[10px]">
                          {rule.notify_in_app && (
                            <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                              IN-APP
                            </span>
                          )}
                          {rule.notify_email && (
                            <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                              RESEND
                            </span>
                          )}
                          {rule.notify_telegram && (
                            <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                              TELEGRAM
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[10px] font-mono border ${
                            rule.is_active
                              ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
                              : 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20'
                          }`}
                        >
                          {rule.is_active ? 'ACTIVA' : 'PAUSADA'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleRule(rule)}
                            title={rule.is_active ? 'Pausar' : 'Activar'}
                            className="h-8 px-2 rounded border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
                          >
                            {rule.is_active ? <PauseCircle size={13} /> : <Volume2 size={13} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSnoozeRule(rule)}
                            title="Silenciar 24h"
                            className="h-8 px-2 rounded border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800 font-mono text-[10px]"
                          >
                            24h
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRule(rule.rule_id)}
                            title="Eliminar regla"
                            className="h-8 px-2 rounded border border-zinc-200 dark:border-zinc-700 text-red-500 hover:bg-red-500/10 transition-colors"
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
        </div>
      )}

      {/* Tab: Eventos */}
      {activeTab === 'events' && (
        <div className="space-y-3">
          {events.length === 0 ? (
            <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-10 text-center text-xs text-zinc-400">
              No se han disparado alertas todavía.
            </div>
          ) : (
            events.map((ev) => (
              <div
                key={ev.event_id}
                className={`bg-zinc-50 dark:bg-zinc-900 border rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  ev.is_read ? 'border-zinc-200 dark:border-zinc-800 opacity-75' : 'border-zinc-400 dark:border-zinc-600'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400">
                    <span>{ev.vendor_name || 'Proveedor'}</span>
                    <span>·</span>
                    <span>{new Date(ev.triggered_at).toLocaleString()}</span>
                    {!ev.is_read && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[10px]">
                        NUEVA
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                    {ev.product_name || `Producto #${ev.product_id}`}
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300">{ev.message}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                      ${ev.detected_price_usd.toFixed(2)}
                    </div>
                    {ev.savings_pct != null && (
                      <div className="text-[11px] text-emerald-500">-{ev.savings_pct.toFixed(1)}%</div>
                    )}
                  </div>

                  {!ev.is_read && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(ev.event_id)}
                      className="h-9 px-3 rounded text-xs font-semibold border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                    >
                      Marcar leída
                    </button>
                  )}
                  {ev.product_url && (
                    <a
                      href={ev.product_url}
                      target="_blank"
                      rel="noreferrer"
                      className="h-9 px-3 inline-flex items-center gap-1.5 rounded text-xs font-semibold bg-zinc-950 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-950"
                    >
                      <span>Ver</span>
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Logs */}
      {activeTab === 'logs' && (
        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/60 dark:bg-zinc-950/60 text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Canal</th>
                  <th className="py-3 px-4">Destinatario</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-zinc-400">
                      Sin despachos registrados aún.
                    </td>
                  </tr>
                ) : (
                  logs.map((l) => (
                    <tr key={l.alert_log_id}>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-zinc-400">
                        {new Date(l.sent_at).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-semibold">{l.channel}</td>
                      <td className="py-2.5 px-4 font-mono text-zinc-500">{l.recipient || '—'}</td>
                      <td className="py-2.5 px-4 font-mono">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] border ${
                            l.delivery_status === 'SENT'
                              ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
                              : l.delivery_status === 'FAILED'
                              ? 'text-red-500 bg-red-500/10 border-red-500/20'
                              : 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20'
                          }`}
                        >
                          {l.delivery_status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-zinc-500 truncate max-w-xs">{l.error_detail || 'OK'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Conectores Resend & Telegram */}
      {activeTab === 'connectors' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Mail size={18} />
              <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">Conector Email — Resend API</h3>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Envía alertas HTML corporativas usando <code className="font-mono">RESEND_API_KEY</code> y{' '}
              <code className="font-mono">RESEND_FROM_EMAIL</code> en el archivo <code className="font-mono">.env</code> del backend.
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="correo@empresa.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                className="flex-1 h-10 px-3 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono focus:outline-none"
              />
              <button
                type="button"
                onClick={handleTestEmail}
                className="h-10 px-4 text-xs font-semibold rounded bg-zinc-950 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-950"
              >
                Probar Resend
              </button>
            </div>
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Send size={18} />
              <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">Conector Bot — Telegram</h3>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Envía mensajes con botón directo a la tienda usando <code className="font-mono">TELEGRAM_BOT_TOKEN</code> y{' '}
              <code className="font-mono">TELEGRAM_CHAT_ID</code> en <code className="font-mono">.env</code>.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Chat ID (opcional si está en .env)"
                value={testChatId}
                onChange={(e) => setTestChatId(e.target.value)}
                className="flex-1 h-10 px-3 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono focus:outline-none"
              />
              <button
                type="button"
                onClick={handleTestTelegram}
                className="h-10 px-4 text-xs font-semibold rounded bg-zinc-950 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-950"
              >
                Probar Telegram
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nueva Regla */}
      <AnimatePresence>
        {isRuleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg w-full max-w-md p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">Nueva Regla de Alerta</h2>
                <button type="button" onClick={() => setIsRuleModalOpen(false)} className="text-zinc-400 hover:text-zinc-200">
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleCreateRule} className="space-y-3.5 text-xs">
                <div className="relative">
                  <label className="font-medium block mb-1">Producto (búsqueda predictiva)</label>
                  <input
                    type="text"
                    placeholder="Escribe para buscar producto o P/N..."
                    value={productQuery}
                    onFocus={() => setShowProductDropdown(true)}
                    onChange={(e) => {
                      setProductQuery(e.target.value);
                      setShowProductDropdown(true);
                    }}
                    className="w-full h-10 px-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono focus:outline-none"
                  />
                  {showProductDropdown && (
                    <div className="absolute z-20 mt-1 w-full max-h-48 overflow-y-auto bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded shadow-xl divide-y divide-zinc-100 dark:divide-zinc-900">
                      {products
                        .filter((p) => {
                          const q = productQuery.toLowerCase();
                          return (
                            p.product_name.toLowerCase().includes(q) ||
                            (p.part_number || '').toLowerCase().includes(q) ||
                            (p.model_number || '').toLowerCase().includes(q)
                          );
                        })
                        .slice(0, 15)
                        .map((p) => (
                          <button
                            key={p.product_id}
                            type="button"
                            onClick={() => {
                              setRuleForm({ ...ruleForm, product_id: p.product_id });
                              setProductQuery(p.product_name);
                              setShowProductDropdown(false);
                            }}
                            className={`w-full text-left px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors ${
                              ruleForm.product_id === p.product_id ? 'bg-zinc-100 dark:bg-zinc-900 font-semibold' : ''
                            }`}
                          >
                            <div className="truncate text-zinc-950 dark:text-zinc-50">{p.product_name}</div>
                            {p.part_number && (
                              <div className="text-[10px] font-mono text-zinc-400">P/N: {p.part_number}</div>
                            )}
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-medium block mb-1">Condición</label>
                    <select
                      value={ruleForm.condition_type}
                      onChange={(e) => setRuleForm({ ...ruleForm, condition_type: e.target.value as AlertConditionType })}
                      className="w-full h-10 px-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono"
                    >
                      <option value="PRICE_BELOW">Precio menor a (&lt;)</option>
                      <option value="PRICE_ABOVE">Precio mayor a (&gt;)</option>
                      <option value="PRICE_DROP_PCT">Caída % (&gt;=)</option>
                      <option value="STOCK_RECOVERY">Recupera Stock</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-medium block mb-1">Umbral (USD o %)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={ruleForm.threshold_value}
                      onChange={(e) => setRuleForm({ ...ruleForm, threshold_value: Number(e.target.value) })}
                      className="w-full h-10 px-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-medium block mb-1">Proveedor (opcional)</label>
                  <select
                    value={ruleForm.vendor_id}
                    onChange={(e) => setRuleForm({ ...ruleForm, vendor_id: e.target.value })}
                    className="w-full h-10 px-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono"
                  >
                    <option value="">Todos los proveedores</option>
                    {vendors.map((v) => (
                      <option key={v.vendor_id} value={v.vendor_id}>
                        {v.vendor_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ruleForm.notify_in_app}
                      onChange={(e) => setRuleForm({ ...ruleForm, notify_in_app: e.target.checked })}
                    />
                    <span>In-App</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ruleForm.notify_email}
                      onChange={(e) => setRuleForm({ ...ruleForm, notify_email: e.target.checked })}
                    />
                    <span>Resend Email</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ruleForm.notify_telegram}
                      onChange={(e) => setRuleForm({ ...ruleForm, notify_telegram: e.target.checked })}
                    />
                    <span>Telegram</span>
                  </label>
                </div>

                {ruleForm.notify_email && (
                  <input
                    type="email"
                    placeholder="Email destinatario"
                    value={ruleForm.recipient_email}
                    onChange={(e) => setRuleForm({ ...ruleForm, recipient_email: e.target.value })}
                    className="w-full h-10 px-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono"
                  />
                )}

                {ruleForm.notify_telegram && (
                  <input
                    type="text"
                    placeholder="Telegram Chat ID (opcional si está en .env)"
                    value={ruleForm.telegram_chat_id}
                    onChange={(e) => setRuleForm({ ...ruleForm, telegram_chat_id: e.target.value })}
                    className="w-full h-10 px-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono"
                  />
                )}

                <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsRuleModalOpen(false)}
                    className="h-10 px-4 rounded border border-zinc-200 dark:border-zinc-800"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="h-10 px-4 font-semibold rounded bg-zinc-950 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-950"
                  >
                    Guardar Regla
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Simular Disparo */}
      <AnimatePresence>
        {isSimulateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg w-full max-w-md p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">Simular Disparo de Alerta</h2>
                <button type="button" onClick={() => setIsSimulateModalOpen(false)} className="text-zinc-400 hover:text-zinc-200">
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSimulate} className="space-y-3.5 text-xs">
                <div className="relative">
                  <label className="font-medium block mb-1">Producto (búsqueda predictiva)</label>
                  <input
                    type="text"
                    placeholder="Escribe para buscar producto..."
                    value={simProductQuery}
                    onFocus={() => setShowSimDropdown(true)}
                    onChange={(e) => {
                      setSimProductQuery(e.target.value);
                      setShowSimDropdown(true);
                    }}
                    className="w-full h-10 px-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono focus:outline-none"
                  />
                  {showSimDropdown && (
                    <div className="absolute z-20 mt-1 w-full max-h-48 overflow-y-auto bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded shadow-xl divide-y divide-zinc-100 dark:divide-zinc-900">
                      {products
                        .filter((p) => p.product_name.toLowerCase().includes(simProductQuery.toLowerCase()))
                        .slice(0, 15)
                        .map((p) => (
                          <button
                            key={p.product_id}
                            type="button"
                            onClick={() => {
                              setSimForm({ ...simForm, product_id: p.product_id });
                              setSimProductQuery(p.product_name);
                              setShowSimDropdown(false);
                            }}
                            className="w-full text-left px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors truncate"
                          >
                            {p.product_name}
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="font-medium block mb-1">Precio Simulado (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={simForm.new_price_usd}
                    onChange={(e) => setSimForm({ ...simForm, new_price_usd: Number(e.target.value) })}
                    className="w-full h-10 px-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded font-mono"
                  />
                </div>

                <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSimulateModalOpen(false)}
                    className="h-10 px-4 rounded border border-zinc-200 dark:border-zinc-800"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="h-10 px-4 font-semibold rounded bg-zinc-950 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-950"
                  >
                    Ejecutar Simulación
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
