import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  RefreshCw, 
  ArrowRightLeft, 
  TrendingUp, 
  History, 
  Sliders, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  Sparkles,
  Edit3,
  X
} from 'lucide-react';
import { currencyService } from '../services/currencyService';
import type { CurrencyRate, ExchangeRateHistory } from '../types';

export const CurrenciesPage = () => {
  const [rates, setRates] = useState<CurrencyRate[]>([]);
  const [history, setHistory] = useState<ExchangeRateHistory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Estados del Simulador en Tiempo Real
  const [simAmount, setSimAmount] = useState<number>(1000);
  const [fromCurrency, setFromCurrency] = useState<string>('USD');
  const [toCurrency, setToCurrency] = useState<string>('PEN');
  const [useCustomRate, setUseCustomRate] = useState<boolean>(false);
  const [customRateValue, setCustomRateValue] = useState<number>(3.75);

  // Modal para ajuste manual
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [selectedCurrencyToEdit, setSelectedCurrencyToEdit] = useState<string>('PEN');
  const [manualRateInput, setManualRateInput] = useState<number>(3.75);
  const [manualSourceInput, setManualSourceInput] = useState<string>('Ajuste Contable Interno');
  const [savingManual, setSavingManual] = useState<boolean>(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [latestRates, ratesHist] = await Promise.all([
        currencyService.getLatestRates(),
        currencyService.getRatesHistory(undefined, 25)
      ]);
      setRates(latestRates);
      setHistory(ratesHist);
      
      // Inicializar el simulador con la tasa real de PEN
      const penRate = latestRates.find(r => r.currency_code === 'PEN');
      if (penRate && !useCustomRate) {
        setCustomRateValue(penRate.rate_from_usd);
      }
    } catch (err) {
      console.error('Error cargando divisas:', err);
      setStatusMessage({ text: 'Error al conectar con el servicio de divisas', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSyncNow = async () => {
    setSyncing(true);
    setStatusMessage(null);
    try {
      const res = await currencyService.syncRates();
      setStatusMessage({ text: res.message, type: 'success' });
      await loadData();
      setTimeout(() => setStatusMessage(null), 5000);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Error al sincronizar con fuentes bancarias';
      setStatusMessage({ text: errorMsg, type: 'error' });
    } finally {
      setSyncing(false);
    }
  };

  const handleOpenEditModal = (cur: CurrencyRate) => {
    setSelectedCurrencyToEdit(cur.currency_code);
    setManualRateInput(cur.rate_from_usd);
    setManualSourceInput('Ajuste Presupuestal Cirion');
    setModalOpen(true);
  };

  const handleSaveManualRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manualRateInput <= 0) return;

    setSavingManual(true);
    try {
      await currencyService.setManualRate({
        currency_code: selectedCurrencyToEdit,
        rate_from_usd: manualRateInput,
        source: manualSourceInput
      });
      setStatusMessage({ 
        text: `Tasa manual para ${selectedCurrencyToEdit} actualizada a ${manualRateInput}`, 
        type: 'success' 
      });
      setModalOpen(false);
      await loadData();
      setTimeout(() => setStatusMessage(null), 4000);
    } catch {
      setStatusMessage({ text: 'No se pudo guardar la tasa manual', type: 'error' });
    } finally {
      setSavingManual(false);
    }
  };

  // Lógica del Simulador
  const fromRateObj = rates.find(r => r.currency_code === fromCurrency);
  const toRateObj = rates.find(r => r.currency_code === toCurrency);

  const calculateConversion = () => {
    if (!fromRateObj || !toRateObj) return 0;

    // Si simulación manual personalizada está activa entre USD y toCurrency
    if (useCustomRate && fromCurrency === 'USD') {
      return simAmount * customRateValue;
    }
    if (useCustomRate && toCurrency === 'USD') {
      return customRateValue > 0 ? simAmount / customRateValue : 0;
    }

    // Conversión estándar usando rate_to_usd (1 moneda = X USD)
    const amountInUSD = simAmount * fromRateObj.rate_to_usd;
    const finalAmount = amountInUSD * toRateObj.rate_from_usd;
    return finalAmount;
  };

  const simulatedResult = calculateConversion();

  // Calcular diferencia contra la tasa oficial estándar si hay proyección activa
  const standardToUSD = (fromRateObj?.rate_to_usd || 1) * simAmount;
  const standardResult = standardToUSD * (toRateObj?.rate_from_usd || 1);
  const variancePercent = standardResult > 0 ? ((simulatedResult - standardResult) / standardResult) * 100 : 0;

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      transition={{ duration: 0.2 }}
      className="max-w-7xl mx-auto p-4 md:p-8 space-y-6"
    >
      {/* Header & Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400 font-mono">
              SPRINT 3 / [CONF-01] & [CONF-02]
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              SUNAT & FOREX ACTIVO
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1">
            Control de Divisas y Simulador de Tipo de Cambio
          </h1>
          <p className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
            Sincronización bancaria en tiempo real (SUNAT / Forex) y simulador de cotizaciones para compras de infraestructura IT.
          </p>
        </div>

        {/* Acciones principales */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSyncNow}
            disabled={syncing}
            className="flex items-center gap-2 px-3.5 h-10 rounded text-xs font-semibold bg-zinc-950 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors shadow-sm disabled:opacity-50"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            <span>{syncing ? 'SINCRONIZANDO...' : 'SINCRONIZAR OFICIAL'}</span>
          </button>
        </div>
      </div>

      {/* Banner de feedback */}
      {statusMessage && (
        <div className={`p-3 rounded text-xs flex items-center gap-2 border ${
          statusMessage.type === 'success' 
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' 
            : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
        }`}>
          {statusMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span className="font-medium">{statusMessage.text}</span>
        </div>
      )}

      {/* SECCIÓN 1: SIMULADOR DE TIPO DE CAMBIO EN TIEMPO REAL */}
      <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
              <ArrowRightLeft size={16} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                Simulador de Conversión de Cotizaciones
                <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                  REAL-TIME
                </span>
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Proyecta costos de adquisición ante variaciones del tipo de cambio bancario oficial.
              </p>
            </div>
          </div>

          {/* Toggle de Tasa Proyectada / Contingencia */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-500 dark:text-zinc-400">Modo Contingencia:</span>
            <button
              type="button"
              onClick={() => setUseCustomRate(!useCustomRate)}
              className={`px-2.5 py-1 rounded text-xs font-mono font-semibold transition-colors flex items-center gap-1.5 border ${
                useCustomRate 
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' 
                  : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-transparent'
              }`}
            >
              <Sliders size={12} />
              {useCustomRate ? 'TASA MANUAL ACTIVADA' : 'TASA OFICIAL'}
            </button>
          </div>
        </div>

        {/* Formulario del simulador */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          {/* Monto Base */}
          <div className="md:col-span-4 space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Monto a Convertir
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="any"
                value={simAmount}
                onChange={(e) => setSimAmount(parseFloat(e.target.value) || 0)}
                className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
                placeholder="1000.00"
              />
            </div>
          </div>

          {/* Divisa Origen */}
          <div className="md:col-span-3 space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Moneda Origen
            </label>
            <select
              value={fromCurrency}
              onChange={(e) => setFromCurrency(e.target.value)}
              className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            >
              {rates.map(r => (
                <option key={r.currency_id} value={r.currency_code}>
                  {r.currency_code} - {r.currency_name} ({r.symbol})
                </option>
              ))}
            </select>
          </div>

          {/* Divisa Destino */}
          <div className="md:col-span-3 space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Moneda Destino
            </label>
            <select
              value={toCurrency}
              onChange={(e) => setToCurrency(e.target.value)}
              className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            >
              {rates.map(r => (
                <option key={r.currency_id} value={r.currency_code}>
                  {r.currency_code} - {r.currency_name} ({r.symbol})
                </option>
              ))}
            </select>
          </div>

          {/* Quick Swap */}
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => {
                const temp = fromCurrency;
                setFromCurrency(toCurrency);
                setToCurrency(temp);
              }}
              className="w-full h-10 flex items-center justify-center gap-2 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title="Invertir divisas"
            >
              <ArrowRightLeft size={14} />
              <span>Invertir</span>
            </button>
          </div>
        </div>

        {/* Control de Tasa Personalizada (Modo contingencia) */}
        {useCustomRate && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-md space-y-2"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <Sliders size={14} />
                Tasa de Contingencia Proyectada (1 USD = X {toCurrency === 'USD' ? fromCurrency : toCurrency}):
              </label>
              <span className="text-xs font-mono text-amber-600 dark:text-amber-400">
                Tasa Oficial Actual: {toRateObj?.rate_from_usd.toFixed(4)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                step="0.001"
                min="0.001"
                value={customRateValue}
                onChange={(e) => setCustomRateValue(parseFloat(e.target.value) || 0)}
                className="w-48 h-9 px-3 bg-white dark:bg-zinc-950 border border-amber-500/30 rounded text-sm font-mono font-bold text-amber-600 dark:text-amber-400 focus:outline-none"
              />
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Ajusta este valor para simular incrementos de tipo de cambio en licitaciones o presupuestos.
              </span>
            </div>
          </motion.div>
        )}

        {/* Tarjeta de Resultado de Conversión */}
        <div className="p-4 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              RESULTADO ESTIMADO DE CONVERSIÓN
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl md:text-3xl font-extrabold font-mono text-zinc-950 dark:text-zinc-50">
                {toRateObj?.symbol} {simulatedResult.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 font-semibold">
                {toCurrency}
              </span>
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-1">
              {simAmount.toLocaleString()} {fromCurrency} = {simulatedResult.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {toCurrency}
            </div>
          </div>

          {/* Estadísticas de variación si está en modo contingencia */}
          {useCustomRate && (
            <div className="text-right sm:border-l sm:border-zinc-200 dark:sm:border-zinc-800 sm:pl-6 space-y-1">
              <span className="text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400 block">
                IMPACTO VS TASA OFICIAL
              </span>
              <div className={`text-sm font-mono font-bold flex items-center justify-end gap-1 ${
                variancePercent > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}>
                <TrendingUp size={14} className={variancePercent < 0 ? 'rotate-180' : ''} />
                <span>{variancePercent > 0 ? `+${variancePercent.toFixed(2)}%` : `${variancePercent.toFixed(2)}%`}</span>
              </div>
              <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 block">
                Delta: {toRateObj?.symbol} {(simulatedResult - standardResult).toFixed(2)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* SECCIÓN 2: MATRIZ DE DIVISAS OFICIALES */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              Catálogo y Tasas Vigentes
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Cotizaciones activas empleadas por el motor de scraping para computar el campo <code className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded">price_usd</code>.
            </p>
          </div>
          <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
            {rates.length} DIVISAS MONITOREADAS
          </span>
        </div>

        {/* Tabla en PC (md:) */}
        <div className="hidden md:block bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-100 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-mono uppercase text-zinc-500 dark:text-zinc-400">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Divisa</th>
                <th className="py-2.5 px-4 font-semibold">Tasa Directa (1 USD =)</th>
                <th className="py-2.5 px-4 font-semibold">Tasa Base (1 Divisa = USD)</th>
                <th className="py-2.5 px-4 font-semibold">Fuente Oficial</th>
                <th className="py-2.5 px-4 font-semibold">Última Actualización</th>
                <th className="py-2.5 px-4 font-semibold text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-zinc-400">
                    Cargando catálogo de divisas...
                  </td>
                </tr>
              ) : rates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-zinc-400">
                    No hay registros de tasas. Presiona "Sincronizar Oficial" para importar tasas.
                  </td>
                </tr>
              ) : (
                rates.map((cur) => {
                  const isPEN = cur.currency_code === 'PEN';
                  const isUSD = cur.currency_code === 'USD';

                  return (
                    <tr 
                      key={cur.currency_id}
                      className="hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-medium">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 flex items-center justify-center font-mono font-bold text-xs text-zinc-800 dark:text-zinc-200">
                            {cur.symbol}
                          </span>
                          <div>
                            <span className="font-bold text-zinc-950 dark:text-zinc-50 block font-mono">
                              {cur.currency_code}
                            </span>
                            <span className="text-xs text-zinc-500 dark:text-zinc-400 block">
                              {cur.currency_name}
                            </span>
                          </div>
                          {isPEN && (
                            <span className="ml-1 text-[9px] font-mono px-1.5 py-0.2 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                              LOCAL PERÚ
                            </span>
                          )}
                          {isUSD && (
                            <span className="ml-1 text-[9px] font-mono px-1.5 py-0.2 rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300">
                              BASE GLOBAL
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                        {cur.symbol} {cur.rate_from_usd.toFixed(4)}
                      </td>

                      <td className="py-3 px-4 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                        $ {cur.rate_to_usd.toFixed(6)} USD
                      </td>

                      <td className="py-3 px-4 text-xs">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono border ${
                          cur.source?.includes('SUNAT')
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-bold'
                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
                        }`}>
                          {cur.source?.includes('SUNAT') && <Sparkles size={10} />}
                          {cur.source || 'Sin fuente'}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                        {cur.rate_date 
                          ? new Date(cur.rate_date).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })
                          : '—'
                        }
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(cur)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors text-zinc-700 dark:text-zinc-300"
                        >
                          <Edit3 size={12} />
                          <span>Ajustar</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Tarjetas Apiladas en Celular (< md) */}
        <div className="md:hidden space-y-3">
          {loading ? (
            <div className="p-8 text-center text-xs text-zinc-400">Cargando catálogo de divisas...</div>
          ) : (
            rates.map((cur) => (
              <div 
                key={cur.currency_id}
                className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 flex items-center justify-center font-mono font-bold text-xs text-zinc-800 dark:text-zinc-200">
                      {cur.symbol}
                    </span>
                    <div>
                      <span className="font-bold text-zinc-950 dark:text-zinc-50 block font-mono">
                        {cur.currency_code} — {cur.currency_name}
                      </span>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        1 {cur.currency_code} = ${cur.rate_to_usd.toFixed(6)} USD
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(cur)}
                    className="p-2 rounded border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
                  >
                    <Edit3 size={14} />
                  </button>
                </div>

                <div className="flex items-center justify-between border-t border-zinc-200 dark:border-zinc-800 pt-2 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-mono text-zinc-400 block">Tasa Directa</span>
                    <span className="font-mono font-bold text-zinc-950 dark:text-zinc-50">
                      1 USD = {cur.symbol} {cur.rate_from_usd.toFixed(4)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-mono text-zinc-400 block">Fuente</span>
                    <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                      {cur.source?.split('(')[0] || 'Oficial'}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* SECCIÓN 3: HISTORIAL DE CAMBIOS Y AUDITORÍA */}
      <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <History size={16} className="text-zinc-500" />
            <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Historial de Sincronización y Auditoría
            </h3>
          </div>
          <span className="text-xs font-mono text-zinc-400">
            ÚLTIMOS {history.length} REGISTROS
          </span>
        </div>

        <div className="max-h-64 overflow-y-auto divide-y divide-zinc-200 dark:divide-zinc-800">
          {history.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-400">
              No hay historial de fluctuaciones registrado.
            </div>
          ) : (
            history.map((h) => (
              <div 
                key={h.exchange_rate_id}
                className="py-2.5 flex items-center justify-between text-xs font-mono"
              >
                <div className="flex items-center gap-3">
                  <span className="w-10 font-bold text-zinc-950 dark:text-zinc-50">
                    {h.currency_code}
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-400">
                    1 USD = {h.symbol} {h.rate_from_usd.toFixed(4)}
                  </span>
                  <span className="text-[11px] text-zinc-400 hidden sm:inline">
                    ({h.source})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-500">
                  <Clock size={12} />
                  <span>{new Date(h.rate_date).toLocaleString('es-PE')}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* MODAL: AJUSTE MANUAL DE TASA DE CAMBIO */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  Ajustar Tasa Manual ({selectedCurrencyToEdit})
                </h3>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  Fija una tasa contable interna para cotizaciones.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveManualRate} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Valor (1 USD = X {selectedCurrencyToEdit})
                </label>
                <input
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  required
                  value={manualRateInput}
                  onChange={(e) => setManualRateInput(parseFloat(e.target.value) || 0)}
                  className="w-full h-10 px-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Motivo / Fuente del Ajuste
                </label>
                <input
                  type="text"
                  required
                  value={manualSourceInput}
                  onChange={(e) => setManualSourceInput(e.target.value)}
                  className="w-full h-10 px-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none"
                  placeholder="Ej: Presupuesto Q4 Cirion"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 h-10 rounded text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingManual}
                  className="px-4 h-10 rounded text-xs font-semibold bg-zinc-950 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50"
                >
                  {savingManual ? 'Guardando...' : 'Guardar Tasa'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};
