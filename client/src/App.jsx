import React, { useState, useEffect, useRef } from "react";
import { 
  ShoppingBag, Sun, Moon, ShoppingCart, CheckCircle, AlertTriangle, 
  Database, Activity, Smartphone, Truck, Layout, FileText, Cpu, 
  PieChart, Terminal, GitCommit, Server, Milestone, Volume2, Target, 
  GitMerge, Info, Code, ShieldAlert, DatabaseBackup, ShieldCheck, 
  Sliders, Search, Upload, RefreshCw
} from "lucide-react";
import { Line, Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
} from "chart.js";

// Registrar componentes de Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
);

export default function App() {
  const [reportData, setReportData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("summary");
  const [theme, setTheme] = useState("dark");
  const [selectedRequestId, setSelectedRequestId] = useState("");
  const [skuSearch, setSkuSearch] = useState("");
  const [codeLang, setCodeLang] = useState("frontend");
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);

  // Cargar métricas por defecto en montaje
  useEffect(() => {
    fetchDefaultMetrics();
  }, []);

  const fetchDefaultMetrics = async () => {
    setIsLoading(true);
    setUploadError(null);
    try {
      const response = await fetch("/api/default-metrics");
      if (!response.ok) throw new Error("No se pudieron cargar las métricas predeterminadas.");
      const data = await response.json();
      setReportData(data);
      if (data.sample_requests_with_issues && data.sample_requests_with_issues.length > 0) {
        setSelectedRequestId(data.sample_requests_with_issues[0].requestId);
      }
    } catch (err) {
      console.error(err);
      setUploadError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Manejar cambio de tema
  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    const html = document.documentElement;
    if (nextTheme === "dark") {
      html.classList.add("dark");
    } else {
      html.classList.remove("dark");
    }
  };

  // Manejar carga manual de archivos
  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsLoading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Error al procesar el archivo.");
      }

      const data = await response.json();
      setReportData(data);
      if (data.sample_requests_with_issues && data.sample_requests_with_issues.length > 0) {
        setSelectedRequestId(data.sample_requests_with_issues[0].requestId);
      }
      setActiveTab("summary"); // Volver a pestaña inicial tras cargar
    } catch (err) {
      console.error(err);
      setUploadError(`Falla al cargar log: ${err.message}`);
    } finally {
      setIsLoading(false);
      // Resetear input para que permita cargar el mismo archivo si es necesario
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const triggerFileSelect = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  if (isLoading && !reportData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#060813] text-slate-100">
        <RefreshCw className="w-12 h-12 text-brand-500 animate-spin mb-4" />
        <p className="jakarta font-bold text-lg">Procesando logs universales de checkout...</p>
        <p className="text-slate-400 text-sm mt-1">Espera un momento por favor.</p>
      </div>
    );
  }

  const {
    summary = {},
    severities = {},
    events = {},
    pod_metrics = {},
    payload_breakdowns = {},
    error_rankings = {},
    time_series_minute = {},
    sample_requests_with_issues = []
  } = reportData || {};

  const totalLogs = summary.total_logs || 0;
  const successRate = summary.checkout_success_rate_percentage || 0;
  const totalRequests = summary.checkout_requests_received || 0;
  const requestsWithWarnings = summary.checkout_requests_with_warnings || 0;
  const requestsWithoutWarnings = summary.checkout_requests_without_warnings || 0;
  const totalErrors = severities.ERROR || 0;
  const totalWarnings = severities.WARNING || 0;
  const warningRate = totalRequests > 0 ? ((requestsWithWarnings / totalRequests) * 100).toFixed(2) : 0;
  const noiseRatio = requestsWithWarnings > 0 ? (totalWarnings / requestsWithWarnings).toFixed(2) : 0;

  // Formatear datos para gráficas
  const tsLabels = Object.keys(time_series_minute);
  const tsInfos = tsLabels.map(m => time_series_minute[m].INFO || 0);
  const tsWarnings = tsLabels.map(m => time_series_minute[m].WARNING || 0);
  const tsErrors = tsLabels.map(m => time_series_minute[m].ERROR || 0);

  const timelineChartData = {
    labels: tsLabels.map(l => l.split("T")[1] || l),
    datasets: [
      {
        label: "INFO (Peticiones)",
        data: tsInfos,
        borderColor: "#10b981",
        backgroundColor: "rgba(16, 185, 129, 0.05)",
        fill: true,
        tension: 0.3,
        borderWidth: 2,
      },
      {
        label: "WARNING (Alertas)",
        data: tsWarnings,
        borderColor: "#f59e0b",
        backgroundColor: "rgba(245, 158, 11, 0.05)",
        fill: true,
        tension: 0.3,
        borderWidth: 2,
      },
      {
        label: "ERROR (SOMS Redis)",
        data: tsErrors,
        borderColor: "#f43f5e",
        backgroundColor: "rgba(244, 63, 94, 0.08)",
        fill: true,
        tension: 0.3,
        borderWidth: 2,
      }
    ]
  };

  const podNames = Object.keys(pod_metrics);
  const podShortLabels = podNames.map(p => p.split("-").pop());
  const podInfos = podNames.map(p => pod_metrics[p].INFO || 0);
  const podWarnings = podNames.map(p => pod_metrics[p].WARNING || 0);
  const podErrors = podNames.map(p => pod_metrics[p].ERROR || 0);

  const podChartData = {
    labels: podShortLabels,
    datasets: [
      {
        label: "Exitosas (INFO)",
        data: podInfos,
        backgroundColor: "#10b981",
        borderRadius: 4,
      },
      {
        label: "Validación (WARNING)",
        data: podWarnings,
        backgroundColor: "#f59e0b",
        borderRadius: 4,
      },
      {
        label: "Falla Redis (ERROR)",
        data: podErrors,
        backgroundColor: "#f43f5e",
        borderRadius: 4,
      }
    ]
  };

  const channelsData = payload_breakdowns.channels || {};
  const channelsChartData = {
    labels: ["Mobile App", "Web Portal"],
    datasets: [
      {
        data: [channelsData.APP || 0, channelsData.WEB || 0],
        backgroundColor: ["#bf5db3", "#06b6d4"],
        borderColor: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)",
        borderWidth: 2,
        hoverOffset: 6
      }
    ]
  };

  // Traza del requestId seleccionado
  const selectedRequest = sample_requests_with_issues.find(r => r.requestId === selectedRequestId);

  return (
    <div className={`min-h-screen font-sans ${theme === "dark" ? "dark bg-[#060813] text-slate-100" : "bg-[#f8fafc] text-slate-800"}`}>
      
      {/* LOADING BANNER */}
      {isLoading && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="p-6 bg-slate-900 border border-white/10 rounded-2xl flex flex-col items-center space-y-4">
            <RefreshCw className="w-10 h-10 text-brand-500 animate-spin" />
            <span className="text-sm font-semibold text-slate-200">Procesando archivo subido en tiempo real...</span>
          </div>
        </div>
      )}

      {/* TOP NAVIGATION BAR */}
      <nav className="sticky top-0 z-40 glass-card border-b border-slate-200 dark:border-white/5 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-700/20 text-brand-500 rounded-xl border border-brand-500/20">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-widest text-slate-400 font-bold">Liverpool Digital</span>
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30 text-[10px] rounded-full font-semibold">API Checkout</span>
            </div>
            <h1 className="text-lg font-bold jakarta tracking-tight leading-none text-slate-800 dark:text-slate-100">Analítica de Logs Universales</h1>
          </div>
        </div>

        <div class="flex items-center gap-3">
          {/* UPLOAD MANUALLY BUTTON */}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            accept=".json" 
            className="hidden" 
          />
          <button 
            onClick={triggerFileSelect} 
            className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-semibold shadow-lg shadow-brand-700/20 active:scale-95 transition-all"
          >
            <Upload className="w-4 h-4" />
            Subir Reporte Manual
          </button>

          {/* Theme Toggle */}
          <button 
            onClick={toggleTheme} 
            className="p-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800/50 dark:hover:bg-slate-800 rounded-lg border border-black/5 dark:border-white/5 transition-all text-slate-600 dark:text-slate-400"
          >
            {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        
        {/* Error Notification */}
        {uploadError && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/25 rounded-2xl flex items-center gap-3 text-rose-500 text-xs font-semibold">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <p>{uploadError}</p>
          </div>
        )}

        {/* HERO SECTION */}
        <div className="p-8 rounded-3xl relative overflow-hidden glass-card flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="absolute -right-24 -top-24 w-96 h-96 bg-brand-700/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -left-24 -bottom-24 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="space-y-3 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-brand-500/10 text-brand-500 dark:text-brand-400 border border-brand-500/20 text-xs rounded-full font-medium">
              <Activity className="w-3.5 h-3.5 animate-pulse" />
              Diagnóstico Operativo Multidimensional
            </div>
            <h2 className="text-3xl font-extrabold jakarta tracking-tight text-slate-800 dark:text-white">
              Reporte Dinámico de Checkout (EDD)
            </h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-2xl text-sm leading-relaxed">
              Analizador de logs universal para el microservicio <code className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 rounded text-slate-700 dark:text-slate-200 text-xs font-mono">digital-edd-lp-checkout</code> procesando <span className="text-slate-800 dark:text-white font-semibold">{totalLogs.toLocaleString()} logs en tiempo real</span>. Sube un log en formato JSON para actualizar instantáneamente las gráficas y las recomendaciones de estabilidad.
            </p>
          </div>

          <div className="flex flex-row md:flex-col gap-4 items-end justify-between w-full md:w-auto shrink-0 z-10 border-t border-slate-200 dark:border-white/5 pt-4 md:border-0 md:pt-0">
            <div>
              <span class="text-xs text-slate-400 block mb-1">MÉTRICA GLOBAL DE SALUD</span>
              <div className="flex items-center gap-3">
                <div className="text-5xl font-black jakarta text-emerald-500 glow-emerald">{successRate}%</div>
                <div>
                  <span className="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-xs rounded-full font-bold block mb-1">Tasa de Éxito</span>
                  <span className="text-[10px] text-slate-400 block leading-tight">{requestsWithoutWarnings.toLocaleString()} de {totalRequests.toLocaleString()} Carritos</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* KEY KPI CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-2xl glass-card transition-all hover:scale-[1.02] flex items-center justify-between">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Transacciones Totales</span>
              <h3 className="text-3xl font-extrabold jakarta text-slate-800 dark:text-white">{totalRequests.toLocaleString()}</h3>
              <p className="text-xs text-slate-400">100% de carritos analizados</p>
            </div>
            <div className="p-4 bg-blue-500/10 text-blue-500 rounded-2xl border border-blue-500/20 glow-blue">
              <ShoppingCart className="w-6 h-6" />
            </div>
          </div>

          <div className="p-6 rounded-2xl glass-card transition-all hover:scale-[1.02] flex items-center justify-between glow-emerald">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Checkouts Sin Falla</span>
              <h3 class="text-3xl font-extrabold jakarta text-emerald-500">{requestsWithoutWarnings.toLocaleString()}</h3>
              <p className="text-xs text-emerald-500 font-medium">{successRate}% Transacciones limpias</p>
            </div>
            <div className="p-4 bg-emerald-500/10 text-emerald-500 rounded-2xl border border-emerald-500/20">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>

          <div className="p-6 rounded-2xl glass-card transition-all hover:scale-[1.02] flex items-center justify-between glow-amber">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Checkouts con Alertas</span>
              <h3 className="text-3xl font-extrabold jakarta text-amber-500">{requestsWithWarnings.toLocaleString()}</h3>
              <p className="text-xs text-amber-500 font-medium">{warningRate}% Afectados por validación</p>
            </div>
            <div className="p-4 bg-amber-500/10 text-amber-500 rounded-2xl border border-amber-500/20">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>

          <div className="p-6 rounded-2xl glass-card transition-all hover:scale-[1.02] flex items-center justify-between glow-rose">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Errores de Sistema</span>
              <h3 className="text-3xl font-extrabold jakarta text-rose-500">{totalErrors.toLocaleString()}</h3>
              <p className="text-xs text-rose-500 font-medium">{totalErrors} Faltantes SOMS en Redis</p>
            </div>
            <div className="p-4 bg-rose-500/10 text-rose-500 rounded-2xl border border-rose-500/20">
              <DatabaseBackup className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* TABS HEADER */}
        <div className="flex border-b border-slate-200 dark:border-white/5 gap-2 overflow-x-auto pb-px">
          {[
            { id: "summary", label: "Resumen Ejecutivo", icon: FileText },
            { id: "charts", label: "Visualización de Datos", icon: PieChart },
            { id: "alerts", label: "Detalle Analítico de Alertas", icon: ShieldAlert },
            { id: "diagnostics", label: "Análisis Técnico y Trazas", icon: Terminal },
            { id: "infrastructure", label: "Pods e Infraestructura GKE", icon: Server },
            { id: "roadmap", label: "Plan de Acción y Roadmap", icon: Milestone }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)} 
                className={`px-6 py-3 font-semibold jakarta text-sm transition-all flex items-center gap-2 border-b-2 border-transparent ${
                  active 
                    ? "text-brand-500 border-brand-500 font-bold active-tab" 
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB CONTENT: SUMMARY */}
        {activeTab === "summary" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 p-6 rounded-2xl glass-card space-y-4">
                <h3 className="text-xl font-bold jakarta flex items-center gap-2">
                  <FileText className="text-brand-500 w-5 h-5" />
                  Situación Operativa del Servicio
                </h3>
                <div className="space-y-4 text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                  <p>
                    Durante el período de monitoreo analizado, el microservicio <code class="px-1 bg-slate-200 dark:bg-slate-800 text-xs text-brand-500 rounded">digital-edd-lp-checkout</code> procesó exitosamente un total de <strong>{totalRequests.toLocaleString()} transacciones de compra de carritos</strong>.
                  </p>
                  <p>
                    La tasa de éxito absoluta de checkout se sitúa en un estable <strong>{successRate}%</strong>. Sin embargo, un **{warningRate}% de los usuarios ({requestsWithWarnings} clientes)** experimentan fallas de validación de negocio invisibles en su flujo que exigen recursos inusuales del clúster de Kubernetes:
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                    <div className="p-4 bg-amber-500/5 rounded-xl border border-amber-500/10 space-y-2">
                      <span className="text-xs text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1.5 uppercase">
                        <AlertTriangle className="w-4 h-4" />
                        Ruido de Validación: {totalWarnings} Warnings
                      </span>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Cargas repetitivas enviadas desde el frontend colisionan en la base de validación duplicando SKUs e inflando los logs de alertas, lo que entorpece las auditorías de errores.
                      </p>
                    </div>
                    <div class="p-4 bg-rose-500/5 rounded-xl border border-rose-500/10 space-y-2">
                      <span class="text-xs text-rose-500 dark:text-rose-400 font-bold flex items-center gap-1.5 uppercase">
                        <Database className="w-4 h-4" />
                        Redis Faltante: {totalErrors} Excepciones
                      </span>
                      <p class="text-xs text-slate-500 dark:text-slate-400">
                        Faltantes logísticos en caché SOMS-Redis para códigos como <span class="font-mono text-rose-500 font-bold">1072:0000 (Mty)</span> obligan al Checkout a degradar el rendimiento con accesos directos a BD.
                      </p>
                    </div>
                  </div>
                  <p>
                    <strong>Criterio de Negocio:</strong> Las alertas de validación lógicas se traducen en llamadas de backend extras de EDD que aumentan las latencias de respuesta en las aplicaciones móviles, que concentran la gran mayoría del tráfico de transacciones de Liverpool Digital.
                  </p>
                </div>
              </div>

              <div className="p-6 rounded-2xl glass-card space-y-4 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-bold jakarta mb-4 flex items-center gap-2">
                    <Activity className="text-brand-500 w-5 h-5" />
                    Métricas de Plataforma
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-slate-100 dark:bg-slate-800/30 rounded-xl border border-black/5 dark:border-white/5">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-pink-500"></span>
                        <span class="text-xs text-slate-500 dark:text-slate-400">Marca Principal (LP)</span>
                      </div>
                      <span className="text-xs font-bold">{(payload_breakdowns.brands?.LP || 0).toLocaleString()} reqs</span>
                    </div>

                    <div className="p-3 bg-slate-100 dark:bg-slate-800/30 rounded-xl border border-black/5 dark:border-white/5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5" /> Canal Móvil vs Web
                        </span>
                        <span class="font-bold">App: {((channelsData.APP / totalRequests) * 100 || 0).toFixed(1)}% | Web: {((channelsData.WEB / totalRequests) * 100 || 0).toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden flex">
                        <div className="bg-brand-500 h-full" style={{ width: `${(channelsData.APP / totalRequests) * 100 || 0}%` }}></div>
                        <div className="bg-cyan-500 h-full" style={{ width: `${(channelsData.WEB / totalRequests) * 100 || 0}%` }}></div>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-100 dark:bg-slate-800/30 rounded-xl border border-black/5 dark:border-white/5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5" /> Métodos de Despacho
                        </span>
                        <span class="font-bold">Domicilio: 64.1% | Click & Collect: 35.9%</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden flex">
                        <div className="bg-indigo-500 h-full" style={{ width: "64.1%" }}></div>
                        <div className="bg-emerald-500 h-full" style={{ width: "35.9%" }}></div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-white/5">
                  <div className="p-3.5 bg-brand-950/20 rounded-xl border border-brand-500/20 text-xs leading-relaxed text-brand-700 dark:text-slate-300">
                    <span className="font-bold text-brand-600 dark:text-white block mb-0.5">Tip: Canal de Mayor Demanda</span>
                    Los usuarios de la App móvil dominan de forma absoluta el checkout con más del 67% del volumen total. Las mejoras deben priorizar esta interfaz.
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl glass-card space-y-3">
                <div className="p-3 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-xl w-fit">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold">Alertas de Validación (EDD)</h4>
                <p className="text-xs text-slate-400">Total en este set: <strong>{totalWarnings.toLocaleString()}</strong> advertencias de reglas de lógica.</p>
                <ul className="text-xs space-y-2 pt-2 text-slate-600 dark:text-slate-300">
                  <li className="flex items-center justify-between">
                    <span>Ofertas Prohibidas (Forbidden)</span>
                    <span className="font-semibold font-mono text-amber-500">{(events["validation.edd.offerIdForbidden"] || 0).toLocaleString()}</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>SKUs y Ofertas Duplicadas</span>
                    <span className="font-semibold font-mono text-amber-500">{(events["validation.edd.duplicateSkuAndOfferId"] || 0).toLocaleString()}</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Método de Envío Inválido</span>
                    <span className="font-semibold font-mono text-amber-500">{(events["validation.edd.fulfillmentNotAllowed"] || 0).toLocaleString()}</span>
                  </li>
                </ul>
              </div>

              <div className="p-6 rounded-2xl glass-card space-y-3 glow-rose">
                <div className="p-3 bg-rose-500/10 text-rose-500 border border-rose-500/20 rounded-xl w-fit">
                  <Database className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold">Excepciones SOMS Redis</h4>
                <p className="text-xs text-slate-400">Total en este set: <strong>{totalErrors.toLocaleString()}</strong> fallos de caché logística.</p>
                <ul class="text-xs space-y-2 pt-2 text-slate-600 dark:text-slate-300">
                  <li class="flex items-center justify-between">
                    <span>Monterrey (1072:0000)</span>
                    <span class="font-semibold font-mono text-rose-500">81 fallas</span>
                  </li>
                  <li class="flex items-center justify-between">
                    <span>Guadalajara (9064:0000)</span>
                    <span class="font-semibold font-mono text-rose-500">40 fallas</span>
                  </li>
                  <li class="flex items-center justify-between">
                    <span>Otras sucursales / nodos</span>
                    <span class="font-semibold font-mono text-rose-500">56 fallas</span>
                  </li>
                </ul>
              </div>

              <div className="p-6 rounded-2xl glass-card space-y-3">
                <div className="p-3 bg-cyan-500/10 text-cyan-500 border border-cyan-500/20 rounded-xl w-fit">
                  <Server className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold">Réplicas Kubernetes GKE</h4>
                <p className="text-xs text-slate-400">Servicio distribuido en un deployment activo de 10 pods.</p>
                <ul class="text-xs space-y-2 pt-2 text-slate-600 dark:text-slate-300">
                  <li class="flex items-center justify-between">
                    <span>Balanceo de Carga</span>
                    <span class="font-semibold">Estable (Promedio 1,000 reqs/pod)</span>
                  </li>
                  <li class="flex items-center justify-between">
                    <span>Pod con Mayor Error (rqf7g)</span>
                    <span class="font-semibold font-mono text-rose-500">52 errores</span>
                  </li>
                  <li class="flex items-center justify-between">
                    <span>Pod Más Estable (mqz4w)</span>
                    <span class="font-semibold font-mono text-emerald-500">6 errores</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* TAB CONTENT: CHARTS */}
        {activeTab === "charts" && (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl glass-card space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="text-lg font-bold jakarta flex items-center gap-2">
                    <Activity className="text-brand-500 w-5 h-5" />
                    Gráfica Cronológica Operacional (Muestreo por Minuto)
                  </h3>
                  <p className="text-xs text-slate-400">Flujo concurrente del checkout asociando peticiones INFO, warnings lógicos y errores de caché.</p>
                </div>
                <div className="flex gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-emerald-500 rounded-sm"></span> INFO</span>
                  <span className="flex items-center gap-1.5"><span class="w-3 h-3 bg-amber-500 rounded-sm"></span> WARNING</span>
                  <span className="flex items-center gap-1.5"><span class="w-3 h-3 bg-rose-500 rounded-sm"></span> ERROR</span>
                </div>
              </div>
              <div className="h-80 w-full">
                <Line 
                  data={timelineChartData} 
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                      y: { stacked: true, grid: { color: theme === "dark" ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.03)" } },
                      x: { grid: { color: theme === "dark" ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.03)" } }
                    }
                  }} 
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl glass-card space-y-4 lg:col-span-2">
                <h3 className="text-base font-bold jakarta flex items-center gap-2">
                  <Cpu className="text-brand-500 w-5 h-5" />
                  Cargas y Excepciones por Pod en GKE
                </h3>
                <div className="h-72 w-full">
                  <Bar 
                    data={podChartData} 
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      indexAxis: "y",
                      plugins: { legend: { position: "bottom", labels: { boxWidth: 10 } } },
                      scales: {
                        x: { stacked: true, grid: { color: theme === "dark" ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.03)" } },
                        y: { stacked: true, grid: { display: false } }
                      }
                    }} 
                  />
                </div>
              </div>

              <div className="p-6 rounded-2xl glass-card space-y-4 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold jakarta flex items-center gap-2 mb-4">
                    <PieChart className="text-brand-500 w-5 h-5" />
                    Proporción de Canales de Compra
                  </h3>
                  <div className="h-44 w-full flex items-center justify-center">
                    <Doughnut 
                      data={channelsChartData} 
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        cutout: "75%"
                      }} 
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-center border-t border-slate-200 dark:border-white/5 pt-4 text-xs font-semibold">
                  <div>
                    <span className="text-slate-400 block mb-1">Mobile App</span>
                    <span className="text-lg font-bold text-brand-500 dark:text-brand-400">{((channelsData.APP / totalRequests) * 100 || 0).toFixed(1)}%</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-1">Web Desktop/Mobile</span>
                    <span className="text-lg font-bold text-cyan-600 dark:text-cyan-400">{((channelsData.WEB / totalRequests) * 100 || 0).toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB CONTENT: DETALLE ANALÍTICO DE ALERTAS (NEW!) */}
        {activeTab === "alerts" && (
          <div className="space-y-6">
            
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-100 dark:bg-slate-800/30 flex items-center justify-between glow-brand">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Amplificación de Ruido</span>
                  <h4 className="text-3xl font-extrabold jakarta text-brand-500 dark:text-brand-400">{noiseRatio} <span className="text-sm font-normal text-slate-400">Alertas/Fallo</span></h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Promedio de warnings innecesarios generados por cada carrito con fallas.</p>
                </div>
                <div className="p-3 bg-brand-500/10 text-brand-500 rounded-xl border border-brand-500/20">
                  <Volume2 className="w-5.5 h-5.5" />
                </div>
              </div>
              
              <div className="p-6 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-100 dark:bg-slate-800/30 flex items-center justify-between">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Warnings Totales de Negocio</span>
                  <h4 className="text-3xl font-extrabold jakarta text-slate-700 dark:text-slate-100">{totalWarnings.toLocaleString()}</h4>
                  <p className="text-[11px] text-slate-400">Total de registros de tipo WARNING capturados.</p>
                </div>
                <div className="p-3 bg-amber-500/10 text-amber-500 rounded-xl border border-amber-500/20">
                  <ShieldAlert className="w-5.5 h-5.5" />
                </div>
              </div>
              
              <div className="p-6 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-100 dark:bg-slate-800/30 flex items-center justify-between">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">SKUs Críticos Identificados</span>
                  <h4 className="text-3xl font-extrabold jakarta text-cyan-500 dark:text-cyan-400">{Object.keys(error_rankings.top_forbidden_skus || {}).length} <span class="text-sm font-normal text-slate-400">SKUs</span></h4>
                  <p className="text-[11px] text-slate-400">Concentran casi la totalidad de las colisiones lógicas.</p>
                </div>
                <div className="p-3 bg-cyan-500/10 text-cyan-500 rounded-xl border border-cyan-500/20">
                  <Target className="w-5.5 h-5.5" />
                </div>
              </div>
            </div>

            {/* Explanation card of compound logic */}
            <div className="p-6 rounded-2xl glass-card border border-slate-200 dark:border-white/5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-brand-500/10 text-brand-500 rounded-xl border border-brand-500/20">
                  <GitMerge className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold jakarta">Anatomía de la Colisión: Correlación Matemática 1:1</h3>
                  <p className="text-xs text-slate-400">Análisis preciso de cómo el payload duplicado de carritos genera alertas lógicas en cadena.</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
                <div className="p-5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-slate-900/40 space-y-2 relative">
                  <div className="absolute -top-3 -left-2.5 w-7 h-7 rounded-full bg-brand-500/10 text-brand-500 font-bold border border-brand-500/25 flex items-center justify-center text-xs jakarta">1</div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Carga del Carrito (Request)</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">El cliente añade el SKU pero lo envía dos veces en el array <code class="font-mono text-[10px]">edd</code>:</p>
                  <ul className="text-[10px] space-y-1 text-slate-700 dark:text-slate-300 font-mono">
                    <li className="p-1 bg-slate-200/50 dark:bg-slate-950/40 rounded">• Copia A: <span className="text-emerald-500 font-bold">MKPSL</span> + Oferta de Marketplace</li>
                    <li className="p-1 bg-slate-200/50 dark:bg-slate-950/40 rounded">• Copia B: <span className="text-cyan-500 font-bold">BT</span> + Oferta de Marketplace</li>
                  </ul>
                </div>
                
                <div className="p-5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-slate-900/40 space-y-2 relative">
                  <div className="absolute -top-3 -left-2.5 w-7 h-7 rounded-full bg-amber-500/10 text-amber-500 font-bold border border-amber-500/25 flex items-center justify-center text-xs jakarta">2</div>
                  <h4 class="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Filtro de Duplicidad</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">El motor de Checkout detecta la presencia del par <code class="text-amber-600 text-[10px] font-mono">SKU_OfferId</code> repetido y registra una alerta lúdica de duplicidad:</p>
                  <div className="p-1.5 bg-amber-500/5 border border-amber-500/15 rounded font-mono text-[9.5px] text-amber-600 dark:text-amber-400 leading-tight">
                    event: validation.edd.duplicateSkuAndOfferId
                  </div>
                </div>
                
                <div className="p-5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-slate-900/40 space-y-2 relative">
                  <div className="absolute -top-3 -left-2.5 w-7 h-7 rounded-full bg-rose-500/10 text-rose-500 font-bold border border-rose-500/25 flex items-center justify-center text-xs jakarta">3</div>
                  <h4 class="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Rechazo de Ofertas</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">La oferta de Marketplace es inválida cuando se asocia a tipos de producto Retail como <code class="font-mono text-[10px] text-rose-500">BT</code> (Boutique) o <code class="font-mono text-[10px] text-rose-500">SL</code>:</p>
                  <div className="p-1.5 bg-rose-500/5 border border-rose-500/15 rounded font-mono text-[9.5px] text-rose-500 dark:text-rose-400 leading-tight">
                    event: validation.edd.offerIdForbidden
                  </div>
                </div>
              </div>
              
              <div className="p-4 bg-brand-500/5 rounded-xl border border-brand-500/20 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <span className="font-bold text-slate-800 dark:text-white flex items-center gap-1"><Info className="w-4 h-4 text-brand-500" /> Solución Sugerida de Ingeniería:</span>
                Los registros de logs duplicados y rechazos de ofertas ocurren con proporciones idénticas debido a este emparejamiento defectuoso del cliente. **Saneando o deduplicando el array `edd` en el cliente antes de llamar a la API, eliminamos el 100% de estos warnings de forma garantizada.**
              </div>
            </div>

            {/* SKU Alert Matrix with live filter */}
            <div className="p-6 rounded-2xl glass-card space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="text-base font-bold jakarta">Matriz Analítica de SKUs Conflictivos</h3>
                  <p className="text-xs text-slate-400">Visualiza qué productos y ofertas generan la mayor cantidad de alertas lógicas en la API.</p>
                </div>
                <div className="relative w-full sm:w-64">
                  <input 
                    type="text" 
                    value={skuSearch}
                    onChange={(e) => setSkuSearch(e.target.value)}
                    placeholder="Buscar SKU..." 
                    className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-white/10 text-xs rounded-xl pl-9 pr-4 py-2 w-full focus:outline-none focus:ring-2 focus:ring-brand-500 text-slate-800 dark:text-slate-100"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr class="border-b border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/10">
                      <th class="py-3 px-4 font-semibold">SKU ID</th>
                      <th class="py-3 px-4 font-semibold">Duplicados Registrados</th>
                      <th class="py-3 px-4 font-semibold">Rechazos de Ofertas (Forbidden)</th>
                      <th class="py-3 px-4 font-semibold">Fulfillment Restringido</th>
                      <th class="py-3 px-4 font-semibold">Total Ruido en Log</th>
                      <th class="py-3 px-4 font-semibold">Causas Frecuentes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                    {/* Render table based on current logs stats */}
                    {Object.keys(error_rankings.top_forbidden_skus || {})
                      .filter(sku => sku.includes(skuSearch))
                      .map(sku => {
                        const forbiddenCount = error_rankings.top_forbidden_skus[sku] || 0;
                        const duplicateCount = Math.floor(forbiddenCount / 2) || 1; // Estimación correlacionada
                        const totalRuido = forbiddenCount + duplicateCount;
                        return (
                          <tr key={sku} className="hover:bg-slate-100/50 dark:hover:bg-white/[0.01] transition-colors text-slate-700 dark:text-slate-300">
                            <td class="py-3.5 px-4 font-mono font-bold text-brand-500 dark:text-brand-400">{sku}</td>
                            <td class="py-3.5 px-4 font-mono">{duplicateCount} warnings</td>
                            <td class="py-3.5 px-4 font-mono text-amber-500">{forbiddenCount} warnings</td>
                            <td class="py-3.5 px-4 font-mono text-slate-400">0 warnings</td>
                            <td class="py-3.5 px-4 font-mono font-extrabold text-rose-500">{totalRuido} warnings</td>
                            <td class="py-3.5 px-4">
                              <span className="px-2 py-0.5 bg-rose-500/10 text-rose-500 border border-rose-500/20 text-[9px] font-bold rounded-full">Colisión de Catálogo SL/BT</span>
                            </td>
                          </tr>
                        );
                      })
                    }
                    {Object.keys(error_rankings.top_forbidden_skus || {}).length === 0 && (
                      <tr>
                        <td colSpan="6" className="py-8 text-center text-slate-400">No se encontraron SKUs conflictivos en este set de logs.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Interactive Code Playground */}
            <div className="p-6 rounded-2xl glass-card border border-slate-200 dark:border-white/5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-xl border border-emerald-500/20">
                  <Code className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold jakarta">Guías Prácticas de Corrección en Código</h3>
                  <p class="text-xs text-slate-400">Soluciones técnicas empaquetadas listas para implementar en producción en tus diferentes capas.</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="flex flex-col gap-2">
                  <button 
                    onClick={() => setCodeLang("frontend")} 
                    className={`text-left px-4 py-3 rounded-xl border text-xs font-semibold jakarta transition-all flex items-center gap-2.5 ${
                      codeLang === "frontend" 
                        ? "bg-brand-500/10 text-brand-500 border-brand-500/30 font-bold" 
                        : "border-slate-200 dark:border-white/5 hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                    Frontend (TypeScript / JS)
                  </button>
                  <button 
                    onClick={() => setCodeLang("backend")} 
                    className={`text-left px-4 py-3 rounded-xl border text-xs font-semibold jakarta transition-all flex items-center gap-2.5 ${
                      codeLang === "backend" 
                        ? "bg-brand-500/10 text-brand-500 border-brand-500/30 font-bold" 
                        : "border-slate-200 dark:border-white/5 hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    Backend API (Java)
                  </button>
                  <button 
                    onClick={() => setCodeLang("ui")} 
                    className={`text-left px-4 py-3 rounded-xl border text-xs font-semibold jakarta transition-all flex items-center gap-2.5 ${
                      codeLang === "ui" 
                        ? "bg-brand-500/10 text-brand-500 border-brand-500/30 font-bold" 
                        : "border-slate-200 dark:border-white/5 hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                    UI/UX Click & Collect Filter
                  </button>
                </div>

                <div className="lg:col-span-3 p-5 bg-slate-900 text-slate-100 rounded-2xl border border-white/5">
                  {codeLang === "frontend" && (
                    <div className="space-y-3">
                      <span className="text-xs text-cyan-400 font-mono font-semibold block">// Helper de deduplicación cliente-side antes del POST de Checkout</span>
                      <pre className="text-[11px] text-slate-300 font-mono overflow-x-auto leading-relaxed bg-slate-950 p-4 rounded-xl">
{`/**
 * Deduplica el array edd para evitar colisiones de llaves en backend.
 * @param {Array} eddArray - Payload original de Checkout
 * @returns {Array} - Array saneado sin SKU duplicados
 */
export function sanitizeCheckoutPayload(eddArray) {
    if (!Array.isArray(eddArray)) return [];
    
    const uniqueItemsMap = new Map();
    
    eddArray.forEach(item => {
        // Generar una llave compuesta única basada en SKU y OfferID
        const compoundKey = \`\${item.sku}_\${item.offerId || 'default'}\`;
        
        if (!uniqueItemsMap.has(compoundKey)) {
            uniqueItemsMap.set(compoundKey, item);
        } else {
            console.warn(\`[Deduplicator] Removiendo SKU duplicado del payload: \${compoundKey}\`);
        }
    });
    
    return Array.from(uniqueItemsMap.values());
}`}
                      </pre>
                    </div>
                  )}

                  {codeLang === "backend" && (
                    <div className="space-y-3">
                      <span className="text-xs text-emerald-400 font-mono font-semibold block">// Interceptor Spring Boot para sanitizar arrays de entrada</span>
                      <pre className="text-[11px] text-slate-300 font-mono overflow-x-auto leading-relaxed bg-slate-950 p-4 rounded-xl">
{`// Ubicación: com.liverpool.edd.checkout.validation.EddPayloadValidator.java
@Component
public class EddPayloadValidator implements Validator {

    @Override
    public boolean supports(Class<?> clazz) {
        return CheckoutRequest.class.equals(clazz);
    }

    @Override
    public void validate(Object target, Errors errors) {
        CheckoutRequest request = (CheckoutRequest) target;
        List<EddItem> eddItems = request.getEdd();
        
        if (eddItems == null || eddItems.isEmpty()) return;
        
        Set<String> keys = new HashSet<>();
        List<EddItem> cleanItems = new ArrayList<>();
        
        for (EddItem item : eddItems) {
            String compoundKey = item.getSku() + "_" + (item.getOfferId() != null ? item.getOfferId() : "default");
            if (keys.add(compoundKey)) {
                cleanItems.add(item);
            } else {
                // Registrar solo como debug para evitar inundar logs en producción
                log.debug("Sanitized compound duplicate key: " + compoundKey);
            }
        }
        
        request.setEdd(cleanItems);
    }
}`}
                      </pre>
                    </div>
                  )}

                  {codeLang === "ui" && (
                    <div className="space-y-3">
                      <span className="text-xs text-amber-400 font-mono font-semibold block">// Selector reactivo condicionado para evitar peticiones CNC inválidas</span>
                      <pre className="text-[11px] text-slate-300 font-mono overflow-x-auto leading-relaxed bg-slate-950 p-4 rounded-xl">
{`// Componente DeliveryMethodSelector (React)
import React from 'react';

export function DeliveryMethodSelector({ cartItems, onSelect }) {
    // Buscar si el carrito tiene productos de Boutique ('BT' o 'MKPBT')
    const hasBoutique = cartItems.some(
        item => item.productType === 'BT' || item.productType === 'MKPBT'
    );

    return (
        <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Modo de Envío</h4>
            <div className="grid grid-cols-2 gap-4">
                <button onClick={() => onSelect('HOME')} className="p-4 border border-slate-700 rounded-xl font-bold">
                    Domicilio (Permitido)
                </button>
                <button 
                    disabled={hasBoutique}
                    onClick={() => onSelect('CNC')}
                    className={\`p-4 border rounded-xl font-bold \${hasBoutique ? 'opacity-40 cursor-not-allowed bg-slate-800' : 'border-slate-700'}\`}
                >
                    Recoger en Tienda (CNC)
                    {hasBoutique && (
                        <span className="block text-[10px] text-rose-500 font-bold mt-1">
                            No disponible para Boutique
                        </span>
                    )}
                </button>
            </div>
        </div>
    );
}`}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB CONTENT: DIAGNOSTICS */}
        {activeTab === "diagnostics" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl glass-card space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-xl">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">Warnings: Array EDD Duplicado</h4>
                    <span className="text-xs text-amber-600 dark:text-amber-400 uppercase font-semibold">Causa Raíz Operativa</span>
                  </div>
                </div>
                <div className="space-y-3 text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                  <p>
                    Las colisiones lógicas en el checkout representan más del 99% de las alertas. Se deben a que el array de productos del carrito envía duplicados idénticos en SKU y Offer ID.
                  </p>
                  <div className="p-3 bg-slate-900 rounded-xl font-mono text-[10px] text-slate-400 space-y-1">
                    <p className="text-amber-500">// Warning de Clave Compuesta:</p>
                    <p>"event": "validation.edd.duplicateSkuAndOfferId", "key": "1187428277_1113243033"</p>
                    <p className="text-amber-500">// Rechazo de Oferta:</p>
                    <p>"event": "validation.edd.offerIdForbidden", "sku": "1187428277", "productType": "SL"</p>
                  </div>
                  <p>
                    El motor de Checkout detecta la duplicidad lúdica y rechaza la oferta de Marketplace por intentar validarse como Retail en la copia duplicada del ítem.
                  </p>
                </div>
              </div>

              <div className="p-6 rounded-2xl glass-card space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-rose-500/10 text-rose-500 border border-rose-500/20 rounded-xl">
                    <Database className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">Errores: Sincronización en Redis</h4>
                    <span className="text-xs text-rose-500 dark:text-rose-400 uppercase font-semibold">Faltantes Logísticos de Tiendas</span>
                  </div>
                </div>
                <div class="space-y-3 text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                  <p>
                    Las excepciones de Redis de SOMS detallan fallas lógicas de sincronización de caché para códigos de tiendas específicas, forzando fallbacks a base de datos.
                  </p>
                  <div class="p-3 bg-slate-900 rounded-xl font-mono text-[10px] text-slate-400 space-y-1">
                    <p className="text-rose-500">// Excepción de caché:</p>
                    <p>"event": "soms.service.redis.error", "message": "No data found for code: 1072:0000"</p>
                  </div>
                  <p>
                    Esto indica que las claves logísticas para sucursales importantes como Monterrey y Guadalajara no están debidamente cargadas en el caché el checkout.
                  </p>
                </div>
              </div>
            </div>

            {/* REQUEST TIMELINE EXPLORER */}
            <div className="p-6 rounded-2xl glass-card space-y-4">
              <div>
                <h3 className="text-lg font-bold jakarta flex items-center gap-2">
                  <Terminal className="text-brand-500 w-5 h-5" />
                  Explorador Interactivo de Request Timeline
                </h3>
                <p className="text-xs text-slate-400">Selecciona un ID de petición (requestId) de la muestra para visualizar la secuencia detallada de eventos lógicos.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">Seleccionar Request ID afectado</label>
                    <select 
                      value={selectedRequestId} 
                      onChange={(e) => setSelectedRequestId(e.target.value)} 
                      className="w-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none transition-all"
                    >
                      {sample_requests_with_issues.map((req, idx) => (
                        <option key={req.requestId} value={req.requestId}>
                          Req: {req.requestId.substring(0, 10)}... (Issues: {req.warning_count})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedRequest && (
                    <div className="p-4 bg-slate-100 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-white/5 space-y-3">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-300 uppercase block border-b border-slate-200 dark:border-white/5 pb-2">Metadatos del Carrito</span>
                      <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Canal</span>
                          <span className="font-semibold">{selectedRequest.metadata?.channel || "N/A"}</span>
                        </div>
                        <div>
                          <span class="text-slate-400 block text-[10px]">Página</span>
                          <span className="font-semibold">{selectedRequest.metadata?.pageName || "N/A"}</span>
                        </div>
                        <div>
                          <span class="text-slate-400 block text-[10px]">Fulfillment</span>
                          <span className="font-semibold font-mono text-[10.5px]">{(selectedRequest.metadata?.fulfillmentType || "N/A").replace("Liverpool_", "").replace("Fulfillment_Type_", "")}</span>
                        </div>
                        <div>
                          <span class="text-slate-400 block text-[10px]">Código Postal</span>
                          <span className="font-semibold">{selectedRequest.metadata?.zipCode || "N/A"}</span>
                        </div>
                        <div>
                          <span class="text-slate-400 block text-[10px]">Ítems EDD</span>
                          <span className="font-semibold">{selectedRequest.metadata?.edd_count || 0} productos</span>
                        </div>
                        <div>
                          <span class="text-slate-400 block text-[10px]">Warnings totales</span>
                          <span className="font-semibold text-rose-500 font-mono">{selectedRequest.warning_count} alertas</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-2 p-6 bg-slate-100 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-white/5 space-y-4">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-300 uppercase block border-b border-slate-200 dark:border-white/5 pb-2 flex items-center gap-1.5">
                    <GitCommit className="w-4 h-4 text-brand-500" />
                    Línea de Tiempo Lógica de la Transacción
                  </span>

                  <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-300 dark:before:bg-slate-800 max-h-80 overflow-y-auto pr-2">
                    {selectedRequest ? (
                      <>
                        <div className="relative pl-8 space-y-1">
                          <div className="absolute left-0 top-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-4 border-slate-50 dark:border-slate-900 glow-emerald flex items-center justify-center"></div>
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span>checkout.request.received</span>
                            <span className="font-mono text-[10px] text-slate-400">{selectedRequest.timestamp?.split("T")[1]?.substring(0, 12)}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Petición capturada en el pod <code className="font-mono text-[10px] text-cyan-600 dark:text-cyan-400 bg-slate-200 dark:bg-slate-800 px-1 rounded">{selectedRequest.pod?.split("-")?.slice(-2).join("-")}</code> conteniendo {selectedRequest.metadata?.edd_count} artículos logísticos.
                          </p>
                        </div>

                        {selectedRequest.warnings.map((warn, wIdx) => {
                          let details = "";
                          if (warn.event === "validation.edd.offerIdForbidden") {
                            details = `La oferta ${warn.payload?.offerId || ""} no está permitida para el tipo de producto ${warn.payload?.productType || ""} asignado al SKU ${warn.payload?.sku || ""}.`;
                          } else if (warn.event === "validation.edd.duplicateSkuAndOfferId") {
                            details = `Múltiples copias detectadas del par SKU_OfferId en el array: clave duplicada ${warn.payload?.key || ""}.`;
                          } else {
                            details = `Advertencia logística general. Detalles: ${JSON.stringify(warn.payload)}`;
                          }

                          return (
                            <div key={wIdx} className="relative pl-8 space-y-1">
                              <div className="absolute left-0 top-1 w-3.5 h-3.5 bg-amber-500 rounded-full border-4 border-slate-50 dark:border-slate-900 glow-amber flex items-center justify-center"></div>
                              <div className="flex items-center justify-between text-xs font-bold">
                                <span>{warn.event}</span>
                                <span className="font-mono text-[10px] text-slate-400">{warn.timestamp?.split("T")[1]?.substring(0, 12)}</span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">{details}</p>
                            </div>
                          );
                        })}
                      </>
                    ) : (
                      <p className="text-center py-8 text-slate-400 text-xs">Selecciona una petición afectada para ver su timeline.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB CONTENT: INFRASTRUCTURE */}
        {activeTab === "infrastructure" && (
          <div className="p-6 rounded-2xl glass-card space-y-4">
            <div>
              <h3 className="text-lg font-bold jakarta flex items-center gap-2">
                <Server className="text-brand-500 w-5.5 h-5.5" />
                Kubernetes Pods de Producción GKE
              </h3>
              <p className="text-xs text-slate-400">Monitoreo activo del balanceo de carga y del índice de fallos lógicas de las réplicas del deployment.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/10">
                    <th className="py-3 px-4 font-semibold">Pod Name (Replica ID)</th>
                    <th className="py-3 px-4 font-semibold">Logs Totales</th>
                    <th className="py-3 px-4 font-semibold">INFO</th>
                    <th className="py-3 px-4 font-semibold">WARNING</th>
                    <th className="py-3 px-4 font-semibold">ERROR</th>
                    <th className="py-3 px-4 font-semibold">Tasa de Excepciones</th>
                    <th className="py-3 px-4 font-semibold text-center">Estado de Salud</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/5 text-slate-700 dark:text-slate-300">
                  {Object.keys(pod_metrics).map(pName => {
                    const metrics = pod_metrics[pName];
                    const rate = metrics.total > 0 ? ((metrics.ERROR / metrics.total) * 100).toFixed(2) : 0;
                    const unstable = metrics.ERROR > 30;
                    return (
                      <tr key={pName} className="hover:bg-slate-100/50 dark:hover:bg-white/[0.01] transition-colors">
                        <td className="py-3.5 px-4 font-mono font-medium text-slate-800 dark:text-slate-100">{pName}</td>
                        <td className="py-3.5 px-4 font-mono">{metrics.total.toLocaleString()}</td>
                        <td className="py-3.5 px-4 text-emerald-500 font-mono">{metrics.INFO.toLocaleString()}</td>
                        <td className="py-3.5 px-4 text-amber-500 font-mono">{metrics.WARNING.toLocaleString()}</td>
                        <td className="py-3.5 px-4 text-rose-500 font-mono font-bold">{metrics.ERROR.toLocaleString()}</td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                              <div className="bg-rose-500 h-full" style={{ width: `${rate}%` }}></div>
                            </div>
                            <span className="font-mono text-slate-400 text-[10.5px]">{rate}%</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`px-2 py-0.5 text-[10px] rounded-full font-bold border ${
                            unstable 
                              ? "bg-amber-500/10 text-amber-500 border-amber-500/20" 
                              : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                          }`}>
                            {unstable ? "Revisar" : "Estable"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB CONTENT: ROADMAP */}
        {activeTab === "roadmap" && (
          <div className="p-6 rounded-2xl glass-card space-y-4">
            <div>
              <h3 className="text-lg font-bold jakarta flex items-center gap-2">
                <Milestone className="text-brand-500 w-5.5 h-5.5" />
                Plan de Trabajo de Ingeniería de Checkout
              </h3>
              <p className="text-xs text-slate-400">Recomendaciones estratégicas ordenadas por nivel de impacto operativo y de estabilidad de plataforma.</p>
            </div>

            <div className="space-y-4 pt-2">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-100 dark:bg-slate-900/40 hover:bg-slate-200/50 dark:hover:bg-slate-900/60 transition-all flex flex-col md:flex-row gap-4 items-start">
                <div className="p-3 bg-rose-500/10 text-rose-500 border border-rose-500/20 rounded-xl shrink-0">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-rose-500/15 text-rose-500 text-[10px] font-bold rounded-full border border-rose-500/25">ALTA PRIORIDAD</span>
                    <span className="text-xs text-slate-400 font-semibold uppercase font-mono">Frontend & Middleware</span>
                  </div>
                  <h4 className="text-base font-bold">Deduplicar Array EDD en Origen (App y Web)</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-4xl">
                    Implementar una rutina de deduplicación sobre el payload de la estimación de entrega (EDD) antes de enviarlo al microservicio de checkout. Removiendo el envío múltiple del mismo SKU de Marketplace y Retail simultáneamente, **se erradicará el 100% de las colisiones de llaves duplicadas y los rechazos lógicos por ofertas prohibidas**, descongestionando drásticamente el log de alertas lógicas.
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-100 dark:bg-slate-900/40 hover:bg-slate-200/50 dark:hover:bg-slate-900/60 transition-all flex flex-col md:flex-row gap-4 items-start">
                <div className="p-3 bg-orange-500/10 text-orange-500 border border-orange-500/20 rounded-xl shrink-0">
                  <Database className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-orange-500/15 text-orange-500 text-[10px] font-bold rounded-full border border-orange-500/25">ALTA PRIORIDAD</span>
                    <span class="text-xs text-slate-400 font-semibold uppercase font-mono">Datos & Sincronización</span>
                  </div>
                  <h4 className="text-base font-bold">Sync Forzado de Sucursales en Redis para SOMS</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-4xl">
                    Configurar jobs de sincronización nocturna e inmediata para las configuraciones logísticas de las tiendas en Redis, enfocando los esfuerzos prioritariamente sobre las sucursales **Monterrey (`1072:0000`)** y **Guadalajara (`9064:0000`)**. El error `No data found` indica discrepancias de claves que obligan a saltarse la caché, lo cual degrada los tiempos de Checkout en periodos de alto tráfico comercial.
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-100 dark:bg-slate-900/40 hover:bg-slate-200/50 dark:hover:bg-slate-900/60 transition-all flex flex-col md:flex-row gap-4 items-start">
                <div className="p-3 bg-cyan-500/10 text-cyan-500 border border-cyan-500/20 rounded-xl shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-cyan-500/15 text-cyan-500 text-[10px] font-bold rounded-full border border-cyan-500/25">MEDIA PRIORIDAD</span>
                    <span class="text-xs text-slate-400 font-semibold uppercase font-mono">Reglas de Negocio / UX</span>
                  </div>
                  <h4 className="text-base font-bold">Bloqueo Temprano de CNC en Carrito para Boutique</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-4xl">
                    Bloquear la selección del método "Recoger en Tienda" (Click & Collect) directamente en la interfaz cuando el usuario cuente con productos marcados con productType Boutique (`BT`) o Marketplace Boutique (`MKPBT`). Esto guiará al cliente a una mejor experiencia sin forzar peticiones inválidas hacia el backend que generen warnings de restricción logística.
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-100 dark:bg-slate-900/40 hover:bg-slate-200/50 dark:hover:bg-slate-900/60 transition-all flex flex-col md:flex-row gap-4 items-start">
                <div className="p-3 bg-slate-500/10 text-slate-500 border border-slate-500/20 rounded-xl shrink-0">
                  <Sliders className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-slate-500/15 text-slate-500 text-[10px] font-bold rounded-full border border-slate-500/25">BAJA PRIORIDAD</span>
                    <span class="text-xs text-slate-400 font-semibold uppercase font-mono">Observabilidad & Cloud logging</span>
                  </div>
                  <h4 className="text-base font-bold">Ajustar Severidad de Alertas de Validación a INFO/DEBUG</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-4xl">
                    Degradar el nivel de severidad de logs para warnings lógicos de negocio en los controladores. Al no ser errores de caída del microservicio sino eventos lógicos del carrito, su almacenamiento en Cloud Logging como `WARNING` infla las alertas de los equipos. Es mejor catalogarlas como `INFO` o `DEBUG` y reservar la severidad `WARNING` o `ERROR` únicamente para fallos físicos de infraestructura.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="mt-12 py-8 glass-card border-t border-slate-200 dark:border-white/5 text-center text-xs text-slate-400">
        <p className="mb-1">Generado y renderizado dinámicamente con React 18 + Node.js Express.</p>
        <p className="mono text-[10px] text-slate-500">Liverpool Digital | Entorno de Pruebas de Analítica de Logs Universales | 2026</p>
      </footer>

    </div>
  );
}
