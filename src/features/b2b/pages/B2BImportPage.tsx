import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  UploadCloud, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  History, 
  Check, 
  Building2, 
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Download
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { b2bService } from '../services/b2bService';
import { vendorService } from '../../vendors/services/vendorService';
import type { B2BFilePreview, B2BColumnMapping, B2BImportRecord } from '../types';
import type { Vendor } from '../../vendors/types';

export const B2BImportPage = () => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selectedVendorId, setSelectedVendorId] = useState<number | ''>('');
  const [defaultCurrency, setDefaultCurrency] = useState<string>('USD');
  
  // Archivo seleccionado
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [previewData, setPreviewData] = useState<B2BFilePreview | null>(null);

  // Mapeo interactivo de columnas
  const [mapping, setMapping] = useState<B2BColumnMapping>({
    part_number_col: '',
    name_col: '',
    price_col: '',
    currency_col: '',
    stock_col: '',
    brand_col: '',
    category_col: ''
  });

  // Estado de importación
  const [importing, setImporting] = useState<boolean>(false);
  const [importResult, setImportResult] = useState<B2BImportRecord | null>(null);
  const [history, setHistory] = useState<B2BImportRecord[]>([]);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadInitialData = async () => {
    try {
      const [vList, hist] = await Promise.all([
        vendorService.getVendors().catch(() => []),
        b2bService.getHistory().catch(() => [])
      ]);
      setVendors(vList);
      if (vList.length > 0) {
        setSelectedVendorId(vList[0].vendor_id);
      }
      setHistory(hist);
    } catch (err) {
      console.error('Error cargando proveedores/historial:', err);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setPreviewData(null);
    setImportResult(null);
    setStatusMessage(null);
    setAnalyzing(true);

    try {
      const preview = await b2bService.previewFile(file);
      setPreviewData(preview);

      // Auto-rellenar mapeo con la sugerencia inteligente del backend
      const sug = preview.suggested_mapping;
      setMapping({
        part_number_col: sug.part_number_col || '',
        name_col: sug.name_col || '',
        price_col: sug.price_col || '',
        currency_col: sug.currency_col || '',
        stock_col: sug.stock_col || '',
        brand_col: sug.brand_col || '',
        category_col: sug.category_col || ''
      });
      setStatusMessage({ text: `Archivo analizado: ${preview.columns.length} columnas detectadas.`, type: 'success' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al analizar el archivo Excel/CSV';
      setStatusMessage({ text: msg, type: 'error' });
      setSelectedFile(null);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleExecuteImport = async () => {
    if (!selectedFile || !selectedVendorId) return;

    if (!mapping.price_col) {
      setStatusMessage({ text: 'Debes seleccionar la columna del Precio para continuar.', type: 'error' });
      return;
    }
    if (!mapping.part_number_col && !mapping.name_col) {
      setStatusMessage({ text: 'Debes seleccionar al menos la columna de Part Number o Nombre de Producto.', type: 'error' });
      return;
    }

    setImporting(true);
    setStatusMessage(null);

    try {
      const result = await b2bService.importList(
        selectedFile,
        Number(selectedVendorId),
        mapping,
        defaultCurrency
      );
      setImportResult(result);
      setStatusMessage({ 
        text: `¡Importación completada con éxito! Se procesaron ${result.total_rows} filas (${result.matched_products} productos vinculados, ${result.created_products} nuevos en catálogo).`, 
        type: 'success' 
      });
      // Recargar historial
      const updatedHist = await b2bService.getHistory();
      setHistory(updatedHist);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error durante el procesamiento masivo';
      setStatusMessage({ text: msg, type: 'error' });
    } finally {
      setImporting(false);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setImportResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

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
              SPRINT 4 / [B2B-01] & [B2B-02]
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <FileSpreadsheet size={11} />
              EXCEL & CSV INGESTION
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1">
            Ingesta de Listas de Precios B2B Mayoristas
          </h1>
          <p className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
            Carga masiva de catálogos y listas oficiales de mayoristas IT (Deltron, Ingram Micro, Wesco, Tech Data) con cruce automático por Part Number.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="flex items-center gap-2 px-3.5 h-10 rounded text-xs font-semibold border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <span>Ver Deals en Dashboard</span>
            <ExternalLink size={14} />
          </Link>
        </div>
      </div>

      {/* Feedback Banner */}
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

      {/* PASO 1: SELECCIÓN DE PROVEEDOR Y ARCHIVO */}
      <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
          <span className="w-6 h-6 rounded-full bg-zinc-950 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-950 flex items-center justify-center font-mono font-bold text-xs">
            1
          </span>
          <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
            Parámetros de Importación y Carga de Archivo
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Selector de Mayorista */}
          <div className="md:col-span-5 space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
              <Building2 size={13} />
              Proveedor / Mayorista Emisor
            </label>
            <select
              value={selectedVendorId}
              onChange={(e) => setSelectedVendorId(Number(e.target.value))}
              className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none"
            >
              {vendors.map((v) => (
                <option key={v.vendor_id} value={v.vendor_id}>
                  {v.vendor_name} ({v.country_code}) — Moneda: {v.currency?.currency_code || 'USD'}
                </option>
              ))}
            </select>
          </div>

          {/* Moneda por defecto */}
          <div className="md:col-span-3 space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Moneda Predeterminada de la Lista
            </label>
            <select
              value={defaultCurrency}
              onChange={(e) => setDefaultCurrency(e.target.value)}
              className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none"
            >
              <option value="USD">USD - Dólares Americanos ($)</option>
              <option value="PEN">PEN - Soles Peruanos (S/)</option>
              <option value="CLP">CLP - Pesos Chilenos ($)</option>
              <option value="BRL">BRL - Reales Brasileños (R$)</option>
            </select>
          </div>

          {/* Zona de Drop / Carga */}
          <div className="md:col-span-4 space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Archivo de Precios (.xlsx, .csv)
            </label>
            <div className="relative">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileChange}
                disabled={analyzing || importing}
                className="hidden"
                id="b2b-file-upload"
              />
              <label
                htmlFor="b2b-file-upload"
                className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-dashed border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 rounded flex items-center justify-center gap-2 cursor-pointer text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition-colors"
              >
                <UploadCloud size={16} className={analyzing ? 'animate-bounce' : ''} />
                <span className="truncate max-w-[200px]">
                  {analyzing ? 'Analizando estructura...' : selectedFile ? selectedFile.name : 'Seleccionar o arrastrar archivo'}
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* PASO 2: MAPEO DINÁMICO DE COLUMNAS (ASISTENTE B2B-02) */}
      {previewData && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-5 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-zinc-950 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-950 flex items-center justify-center font-mono font-bold text-xs">
                2
              </span>
              <div>
                <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                  Asistente de Mapeo de Columnas
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    AUTO-DETECTADO
                  </span>
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Verifica que las columnas del archivo coincidan con los atributos del catálogo IT.
                </p>
              </div>
            </div>

            <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
              Aprox. {previewData.total_estimated_rows} filas detectadas
            </div>
          </div>

          {/* Grilla de Mapeo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {/* Part Number */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                <span>Part Number / SKU <span className="text-emerald-500">*</span></span>
                {mapping.part_number_col && <Check size={12} className="text-emerald-500" />}
              </label>
              <select
                value={mapping.part_number_col}
                onChange={(e) => setMapping({ ...mapping, part_number_col: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-xs font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none"
              >
                <option value="">-- No mapear --</option>
                {previewData.columns.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Nombre / Descripción */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                <span>Descripción / Producto <span className="text-emerald-500">*</span></span>
                {mapping.name_col && <Check size={12} className="text-emerald-500" />}
              </label>
              <select
                value={mapping.name_col}
                onChange={(e) => setMapping({ ...mapping, name_col: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-xs font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none"
              >
                <option value="">-- No mapear --</option>
                {previewData.columns.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Precio */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                <span>Precio Mayorista <span className="text-red-500">*</span></span>
                {mapping.price_col && <Check size={12} className="text-emerald-500" />}
              </label>
              <select
                value={mapping.price_col}
                onChange={(e) => setMapping({ ...mapping, price_col: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-xs font-mono font-bold text-zinc-950 dark:text-zinc-50 focus:outline-none"
              >
                <option value="">-- Seleccionar Columna --</option>
                {previewData.columns.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Stock */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                <span>Stock / Cantidad</span>
                {mapping.stock_col && <Check size={12} className="text-emerald-500" />}
              </label>
              <select
                value={mapping.stock_col || ''}
                onChange={(e) => setMapping({ ...mapping, stock_col: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-xs font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none"
              >
                <option value="">-- Opcional (Asumir Disponible) --</option>
                {previewData.columns.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Marca */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Marca / Fabricante
              </label>
              <select
                value={mapping.brand_col || ''}
                onChange={(e) => setMapping({ ...mapping, brand_col: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-xs font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none"
              >
                <option value="">-- Opcional (Genérico) --</option>
                {previewData.columns.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Categoría */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Línea / Categoría
              </label>
              <select
                value={mapping.category_col || ''}
                onChange={(e) => setMapping({ ...mapping, category_col: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-xs font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none"
              >
                <option value="">-- Opcional (Hardware IT) --</option>
                {previewData.columns.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Moneda de la fila */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Columna de Divisa
              </label>
              <select
                value={mapping.currency_col || ''}
                onChange={(e) => setMapping({ ...mapping, currency_col: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-xs font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none"
              >
                <option value="">-- Usar {defaultCurrency} por defecto --</option>
                {previewData.columns.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Botón de Ejecutar Ingesta */}
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleExecuteImport}
                disabled={importing || !mapping.price_col || (!mapping.part_number_col && !mapping.name_col)}
                className="w-full h-10 px-4 rounded text-xs font-bold bg-zinc-950 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
              >
                <RefreshCw size={14} className={importing ? 'animate-spin' : ''} />
                <span>{importing ? 'IMPORTANDO LISTA...' : 'INICIAR INGESTA B2B'}</span>
              </button>
            </div>
          </div>

          {/* Vista Previa de Filas Reales */}
          <div className="space-y-2 pt-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
              MUESTRA PREVIA DEL ARCHIVO (PRIMERAS 5 FILAS)
            </span>
            <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-100 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400">
                  <tr>
                    {previewData.columns.map((col) => (
                      <th key={col} className="py-2 px-3 font-semibold whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono">
                  {previewData.preview_rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-zinc-100/40 dark:hover:bg-zinc-800/30">
                      {previewData.columns.map((col) => (
                        <td key={col} className="py-2 px-3 whitespace-nowrap text-zinc-800 dark:text-zinc-200">
                          {row[col] || <span className="text-zinc-400">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {/* PASO 3: RESUMEN TRAS COMPLETAR LA INGESTA */}
      {importResult && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={20} className="text-emerald-500" />
              <div>
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  Carga B2B Procesada con Éxito
                </h3>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  Lote #{importResult.import_id} — {importResult.vendor_name} ({importResult.file_name})
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="px-3 h-8 rounded text-xs font-semibold border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Cargar Otro Archivo
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded">
              <span className="text-[10px] uppercase font-mono text-zinc-500 block">Total Filas</span>
              <span className="text-lg font-bold font-mono text-zinc-950 dark:text-zinc-50">
                {importResult.total_rows.toLocaleString()}
              </span>
            </div>
            <div className="p-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded">
              <span className="text-[10px] uppercase font-mono text-zinc-500 block">Cruces por P/N</span>
              <span className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {importResult.matched_products.toLocaleString()}
              </span>
            </div>
            <div className="p-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded">
              <span className="text-[10px] uppercase font-mono text-zinc-500 block">Nuevos Catálogo</span>
              <span className="text-lg font-bold font-mono text-blue-600 dark:text-blue-400">
                {importResult.created_products.toLocaleString()}
              </span>
            </div>
            <div className="p-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded flex flex-col justify-center">
              <Link 
                to="/"
                className="text-xs font-bold text-zinc-950 dark:text-zinc-50 hover:underline flex items-center justify-between"
              >
                <span>Ver en Deals</span>
                <ChevronRight size={14} />
              </Link>
            </div>
          </div>
        </motion.div>
      )}

      {/* SECCIÓN 4: HISTORIAL DE IMPORTACIONES B2B */}
      <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <History size={16} className="text-zinc-500" />
            <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Historial de Ingestas B2B
            </h3>
          </div>
          <span className="text-xs font-mono text-zinc-400">
            {history.length} CARGAS REGISTRADAS
          </span>
        </div>

        {/* Tabla Desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-100 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400">
              <tr>
                <th className="py-2 px-4">Lote</th>
                <th className="py-2 px-4">Mayorista</th>
                <th className="py-2 px-4">Archivo</th>
                <th className="py-2 px-4 text-right">Filas</th>
                <th className="py-2 px-4 text-right">Cruces P/N</th>
                <th className="py-2 px-4 text-right">Nuevos</th>
                <th className="py-2 px-4">Fecha Carga</th>
                <th className="py-2 px-4 text-right">Estado</th>
                <th className="py-2 px-4 text-right">Archivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-zinc-400">
                    Aún no se han importado archivos B2B.
                  </td>
                </tr>
              ) : (
                history.map((h) => (
                  <tr key={h.import_id} className="hover:bg-zinc-100/50 dark:hover:bg-zinc-800/40">
                    <td className="py-2.5 px-4 font-bold text-zinc-950 dark:text-zinc-50">
                      #{h.import_id}
                    </td>
                    <td className="py-2.5 px-4 font-sans font-medium text-zinc-800 dark:text-zinc-200">
                      {h.vendor_name}
                    </td>
                    <td className="py-2.5 px-4 text-zinc-600 dark:text-zinc-400">
                      {h.file_name}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {h.total_rows.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                      {h.matched_products.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-right text-blue-600 dark:text-blue-400">
                      {h.created_products.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-zinc-500">
                      {new Date(h.imported_at).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        {h.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {h.raw_metadata?.file_path ? (
                        <a
                          href={b2bService.getDownloadUrl(h.import_id)}
                          download={h.file_name}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-sans font-semibold border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-colors"
                          title={`Descargar ${h.file_name}`}
                        >
                          <Download size={12} />
                          <span>Ver / Descargar</span>
                        </a>
                      ) : (
                        <span className="text-[10px] text-zinc-400">Sin archivo</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Tarjetas Móvil */}
        <div className="md:hidden space-y-2.5">
          {history.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-400">
              Aún no se han importado archivos B2B.
            </div>
          ) : (
            history.map((h) => (
              <div 
                key={h.import_id}
                className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded p-3 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-zinc-950 dark:text-zinc-50 font-mono">
                    #{h.import_id} — {h.vendor_name}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    {h.status}
                  </span>
                </div>
                <div className="text-[11px] font-mono text-zinc-500 truncate">
                  {h.file_name}
                </div>
                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400 font-mono text-[11px] pt-1 border-t border-zinc-100 dark:border-zinc-800">
                  <span>{h.total_rows} filas ({h.matched_products} cruces P/N)</span>
                  <div className="flex items-center gap-2">
                    <span>{new Date(h.imported_at).toLocaleDateString()}</span>
                    {h.raw_metadata?.file_path && (
                      <a
                        href={b2bService.getDownloadUrl(h.import_id)}
                        download={h.file_name}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-sans font-semibold border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200"
                      >
                        <Download size={10} />
                        <span>Descargar</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
};
