import React, { useState, useMemo } from 'react';
import { useJogador } from '../context/JogadorContext';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  Dumbbell,
  Zap,
  HeartPulse,
  Activity,
  Calendar,
  Layers,
  BarChart2,
  PieChart,
  PlusCircle,
  CheckCircle2,
  Terminal,
  Sparkles,
  Flame,
  Award,
  Shield,
  ChevronDown,
  Clock,
  Filter,
  FileDown,
  Download,
} from 'lucide-react';

export type IntervaloDias = 7 | 14 | 30 | 60 | 90;
type ModoGrafico = 'area' | 'linhas' | 'barras' | 'radar';

export const ProgressoChartsView: React.FC = () => {
  const {
    forca,
    velocidade, // Agilidade
    resistencia,
    disciplina,
    vitalidade,
    hacking,
    nome,
    xp,
    nivel,
    rank,
    corRank,
    tituloRank,
    historicoProgresso,
    adicionarProgressoAtributos,
  } = useJogador();

  const [intervalo, setIntervalo] = useState<IntervaloDias>(30);
  const [modoGrafico, setModoGrafico] = useState<ModoGrafico>('area');
  const [visivelForca, setVisivelForca] = useState(true);
  const [visivelAgilidade, setVisivelAgilidade] = useState(true);
  const [visivelResistencia, setVisivelResistencia] = useState(true);
  const [exportandoPdf, setExportandoPdf] = useState(false);

  // Quick session logging state
  const [mostrarModalLog, setMostrarModalLog] = useState(false);
  const [logForca, setLogForca] = useState(1);
  const [logAgilidade, setLogAgilidade] = useState(1);
  const [logResistencia, setLogResistencia] = useState(1);
  const [logNota, setLogNota] = useState('');
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  // Filter dataset by selected interval (7, 14, 30 days)
  const dadosFiltrados = useMemo(() => {
    if (!historicoProgresso || historicoProgresso.length === 0) return [];
    return historicoProgresso.slice(-intervalo);
  }, [historicoProgresso, intervalo]);

  // Calculations for KPI deltas
  const statsGains = useMemo(() => {
    if (dadosFiltrados.length === 0) {
      return {
        forcaDelta: 0,
        agilidadeDelta: 0,
        resistenciaDelta: 0,
        diasComTreino: 0,
        taxaConsistencia: 0,
        xpTotal: 0,
      };
    }

    const primeiro = dadosFiltrados[0];
    const ultimo = dadosFiltrados[dadosFiltrados.length - 1];

    const forcaDelta = Math.max(0, ultimo.forca - primeiro.forca);
    const agilidadeDelta = Math.max(0, ultimo.agilidade - primeiro.agilidade);
    const resistenciaDelta = Math.max(0, ultimo.resistencia - primeiro.resistencia);

    const diasComTreino = dadosFiltrados.filter(
      d => (d.treinosRealizados && d.treinosRealizados > 0) || (d.ganhoForca + d.ganhoAgilidade + d.ganhoResistencia > 0)
    ).length;

    const taxaConsistencia = Math.round((diasComTreino / dadosFiltrados.length) * 100);
    const xpTotal = dadosFiltrados.reduce((acc, cur) => acc + (cur.xpGanho || 0), 0);

    return {
      forcaDelta,
      agilidadeDelta,
      resistenciaDelta,
      diasComTreino,
      taxaConsistencia,
      xpTotal,
    };
  }, [dadosFiltrados]);

  // Radar data for overall attribute polygon
  const dadosRadar = useMemo(() => {
    return [
      { atributo: 'Força (STR)', valor: forca, maximo: 30, cor: '#f43f5e' },
      { atributo: 'Agilidade (AGI)', valor: velocidade, maximo: 30, cor: '#fbbf24' },
      { atributo: 'Resistência (END)', valor: resistencia, maximo: 30, cor: '#38bdf8' },
      { atributo: 'Disciplina (DIS)', valor: disciplina, maximo: 30, cor: '#a855f7' },
      { atributo: 'Vitalidade (VIT)', valor: vitalidade, maximo: 30, cor: '#10b981' },
      { atributo: 'Hacking (INT)', valor: hacking, maximo: 30, cor: '#06b6d4' },
    ];
  }, [forca, velocidade, resistencia, disciplina, vitalidade, hacking]);

  const handleSalvarLog = (e: React.FormEvent) => {
    e.preventDefault();
    adicionarProgressoAtributos(
      logForca,
      logAgilidade,
      logResistencia,
      logNota || 'Treino Especial Registrado'
    );
    setMensagemSucesso('✅ Treino registrado! Gráficos atualizados em tempo real.');
    setMostrarModalLog(false);
    setLogNota('');
    setTimeout(() => setMensagemSucesso(null), 4000);
  };

  const handlePresetBoost = (f: number, a: number, r: number, nota: string) => {
    adicionarProgressoAtributos(f, a, r, nota);
    setMensagemSucesso(`✅ ${nota} aplicado (+${f} Força, +${a} Agilidade, +${r} Resistência)!`);
    setTimeout(() => setMensagemSucesso(null), 4000);
  };

  const handleExportarPdf = async () => {
    try {
      setExportandoPdf(true);
      // Import dinâmico: jsPDF/html2canvas só são carregados quando o usuário exporta.
      const { exportarRelatorioProgressoPDF } = await import('../utils/exportProgressPdf');
      exportarRelatorioProgressoPDF({
        jogador: {
          nome,
          nivel,
          xp,
          forca,
          resistencia,
          velocidade,
          disciplina,
          vitalidade,
          hacking,
          rank,
          tituloRank,
        },
        historico30Dias: historicoProgresso || [],
        statsGains,
      });
      setMensagemSucesso('📄 Relatório PDF dos últimos 30 dias gerado e baixado com sucesso!');
      setTimeout(() => setMensagemSucesso(null), 4500);
    } catch (err) {
      console.error('Erro ao exportar PDF:', err);
    } finally {
      setExportandoPdf(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 pb-24">
      {/* Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-800 p-4 sm:p-6 lg:p-8 rounded-2xl shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-rose-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 text-amber-400 text-xs font-orbitron tracking-widest uppercase mb-1">
              <Terminal className="w-4 h-4" /> BIOMETRIC DASHBOARD &bull; PROGRESSÃO TEMPORAL
            </div>
            <h1 className="text-xl sm:text-3xl font-orbitron font-black text-white tracking-wide">
              EVOLUÇÃO DOS ATRIBUTOS
            </h1>
            <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
              Mapeamento de desempenho dos últimos <strong className="text-amber-400 font-mono font-bold">{intervalo} dias</strong> em <strong className="text-rose-400">Força</strong>,{' '}
              <strong className="text-amber-300">Agilidade</strong> e{' '}
              <strong className="text-cyan-400">Resistência</strong>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
            <div className="bg-slate-950/80 border border-slate-800 px-4 py-2 rounded-xl flex items-center gap-3 shadow-inner">
              <div className="w-3 h-3 rounded-full animate-ping shrink-0" style={{ backgroundColor: corRank }} />
              <div>
                <span className="text-[10px] text-slate-400 block font-orbitron">RANK ATUAL</span>
                <span className="text-sm font-orbitron font-bold" style={{ color: corRank }}>
                  RANK {rank} &bull; {tituloRank}
                </span>
              </div>
            </div>

            {/* Export PDF Button (Last 30 Days Report) */}
            <button
              onClick={handleExportarPdf}
              disabled={exportandoPdf}
              aria-label="Exportar Relatório PDF 30 Dias"
              data-testid="export-pdf-button"
              className="w-full sm:w-auto justify-center min-h-[44px] px-4 py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-slate-700 hover:border-amber-400/80 text-amber-400 hover:text-amber-300 text-xs font-orbitron font-bold rounded-xl flex items-center gap-2 shadow-lg transition-all cursor-pointer hover:scale-105 active:scale-95 disabled:opacity-50"
              title="Baixar relatório completo dos últimos 30 dias de progresso em PDF"
            >
              <FileDown className={`w-4 h-4 ${exportandoPdf ? 'animate-bounce' : ''}`} />
              <span>{exportandoPdf ? 'GERANDO PDF...' : 'EXPORTAR PDF (30 DIAS)'}</span>
            </button>

            <button
              onClick={() => setMostrarModalLog(true)}
              className="w-full sm:w-auto justify-center min-h-[44px] px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 text-xs font-orbitron font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer hover:scale-105"
            >
              <PlusCircle className="w-4 h-4" /> REGISTRAR SESSÃO HOJE
            </button>
          </div>
        </div>

        {mensagemSucesso && (
          <div className="mt-4 p-3 bg-emerald-500/15 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs font-orbitron flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{mensagemSucesso}</span>
          </div>
        )}
      </div>

      {/* Top Attribute KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Strength Card */}
        <div className="bg-slate-900/90 border border-rose-500/30 rounded-2xl p-4 sm:p-5 relative overflow-hidden shadow-xl backdrop-blur-md">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/10 rounded-full blur-xl pointer-events-none"></div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                <Dumbbell className="w-4 h-4" />
              </div>
              <span className="text-xs uppercase font-orbitron font-bold text-slate-300">FORÇA (STRENGTH)</span>
            </div>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
              +{statsGains.forcaDelta} pts
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <div>
              <span className="text-3xl font-black font-orbitron text-white">{forca}</span>
              <span className="text-xs text-slate-400 ml-1.5 font-mono">pts atuais</span>
            </div>
            <span className="text-xs text-rose-400 flex items-center gap-1 font-orbitron">
              <TrendingUp className="w-3.5 h-3.5" /> +{((statsGains.forcaDelta / Math.max(1, forca - statsGains.forcaDelta)) * 100).toFixed(0)}%
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Carga Máx & Hipertrofia</span>
            <span className="text-rose-400 font-mono font-bold">Foco: Supino/Terra</span>
          </div>
        </div>

        {/* Agility Card */}
        <div className="bg-slate-900/90 border border-amber-400/30 rounded-2xl p-4 sm:p-5 relative overflow-hidden shadow-xl backdrop-blur-md">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-400/10 rounded-full blur-xl pointer-events-none"></div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
                <Zap className="w-4 h-4" />
              </div>
              <span className="text-xs uppercase font-orbitron font-bold text-slate-300">AGILIDADE (AGILITY)</span>
            </div>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/30">
              +{statsGains.agilidadeDelta} pts
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <div>
              <span className="text-3xl font-black font-orbitron text-white">{velocidade}</span>
              <span className="text-xs text-slate-400 ml-1.5 font-mono">pts atuais</span>
            </div>
            <span className="text-xs text-amber-300 flex items-center gap-1 font-orbitron">
              <TrendingUp className="w-3.5 h-3.5" /> +{((statsGains.agilidadeDelta / Math.max(1, velocidade - statsGains.agilidadeDelta)) * 100).toFixed(0)}%
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Explosão & Cadência</span>
            <span className="text-amber-300 font-mono font-bold">Foco: Velocidade/HIIT</span>
          </div>
        </div>

        {/* Endurance Card */}
        <div className="bg-slate-900/90 border border-cyan-400/30 rounded-2xl p-4 sm:p-5 relative overflow-hidden shadow-xl backdrop-blur-md">
          <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-400/10 rounded-full blur-xl pointer-events-none"></div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-cyan-400/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                <HeartPulse className="w-4 h-4" />
              </div>
              <span className="text-xs uppercase font-orbitron font-bold text-slate-300">RESISTÊNCIA (ENDURANCE)</span>
            </div>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-400/15 text-cyan-300 border border-cyan-400/30">
              +{statsGains.resistenciaDelta} pts
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <div>
              <span className="text-3xl font-black font-orbitron text-white">{resistencia}</span>
              <span className="text-xs text-slate-400 ml-1.5 font-mono">pts atuais</span>
            </div>
            <span className="text-xs text-cyan-300 flex items-center gap-1 font-orbitron">
              <TrendingUp className="w-3.5 h-3.5" /> +{((statsGains.resistenciaDelta / Math.max(1, resistencia - statsGains.resistenciaDelta)) * 100).toFixed(0)}%
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Fadiga & Volume de Reps</span>
            <span className="text-cyan-300 font-mono font-bold">Foco: Séries Longas</span>
          </div>
        </div>

        {/* Consistency & XP Card */}
        <div className="bg-slate-900/90 border border-purple-500/30 rounded-2xl p-4 sm:p-5 relative overflow-hidden shadow-xl backdrop-blur-md">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-xl pointer-events-none"></div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300">
                <Activity className="w-4 h-4" />
              </div>
              <span className="text-xs uppercase font-orbitron font-bold text-slate-300">CONSISTÊNCIA</span>
            </div>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
              {statsGains.diasComTreino}/{intervalo} dias
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <div>
              <span className="text-3xl font-black font-orbitron text-white">{statsGains.taxaConsistencia}%</span>
              <span className="text-xs text-slate-400 ml-1.5 font-mono">disciplina ativa</span>
            </div>
            <span className="text-xs text-purple-300 font-orbitron">
              +{statsGains.xpTotal} XP
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Rendimento do Protocolo</span>
            <span className="text-purple-300 font-mono font-bold">Excelente</span>
          </div>
        </div>
      </div>

      {/* Main Interactive Charts Container */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-5 sm:space-y-6">
        {/* Controls Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          {/* Chart Mode Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800 w-full md:w-auto">
            <button
              onClick={() => setModoGrafico('area')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-orbitron font-bold transition-all cursor-pointer ${
                modoGrafico === 'area'
                  ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Área Cumulativa
            </button>
            <button
              onClick={() => setModoGrafico('linhas')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-orbitron font-bold transition-all cursor-pointer ${
                modoGrafico === 'linhas'
                  ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" /> Linhas
            </button>
            <button
              onClick={() => setModoGrafico('barras')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-orbitron font-bold transition-all cursor-pointer ${
                modoGrafico === 'barras'
                  ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" /> Ganhos Diários
            </button>
            <button
              onClick={() => setModoGrafico('radar')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-orbitron font-bold transition-all cursor-pointer ${
                modoGrafico === 'radar'
                  ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <PieChart className="w-3.5 h-3.5" /> Radar Geral
            </button>
          </div>

          {/* Time-Range Dropdown Selector */}
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="time-range-select" className="text-xs text-slate-400 font-orbitron flex items-center gap-1.5 font-bold">
              <Calendar className="w-3.5 h-3.5 text-amber-400" /> Período / Time Range:
            </label>
            <div className="relative inline-flex items-center">
              <select
                id="time-range-select"
                data-testid="time-range-dropdown"
                aria-label="Time-Range Selector"
                value={intervalo}
                onChange={(e) => setIntervalo(Number(e.target.value) as IntervaloDias)}
                className="appearance-none bg-slate-950 border border-slate-700 hover:border-amber-400 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 text-amber-300 font-orbitron font-bold text-xs rounded-xl pl-3.5 pr-9 py-2 cursor-pointer outline-none transition-all shadow-inner"
              >
                <option value={7} className="bg-slate-950 text-slate-100">Last 7 Days (Últimos 7 Dias)</option>
                <option value={14} className="bg-slate-950 text-slate-100">Last 14 Days (Últimos 14 Dias)</option>
                <option value={30} className="bg-slate-950 text-slate-100">Last 30 Days (Últimos 30 Dias)</option>
                <option value={60} className="bg-slate-950 text-slate-100">Last 60 Days (Últimos 60 Dias)</option>
                <option value={90} className="bg-slate-950 text-slate-100">Last 90 Days (Últimos 90 Dias)</option>
              </select>
              <ChevronDown className="w-4 h-4 text-amber-400 absolute right-2.5 pointer-events-none" />
            </div>

            {/* Quick Range Chips for fast toggling */}
            <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
              {([7, 30, 90] as IntervaloDias[]).map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setIntervalo(d)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-orbitron font-bold transition-all cursor-pointer ${
                    intervalo === d
                      ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title={`Selecionar ${d} dias`}
                >
                  {d}D
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Attribute Toggles (for Area / Line / Bar charts) */}
        {modoGrafico !== 'radar' && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="text-xs font-orbitron text-slate-400 mr-2">Métricas Visíveis:</span>
            <button
              onClick={() => setVisivelForca(!visivelForca)}
              className={`px-3 py-1 rounded-full text-xs font-orbitron font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                visivelForca
                  ? 'bg-rose-500/20 border-rose-500 text-rose-300 shadow-sm shadow-rose-500/20'
                  : 'bg-slate-950 border-slate-800 text-slate-500 line-through'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-500" /> Força (Strength)
            </button>
            <button
              onClick={() => setVisivelAgilidade(!visivelAgilidade)}
              className={`px-3 py-1 rounded-full text-xs font-orbitron font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                visivelAgilidade
                  ? 'bg-amber-400/20 border-amber-400 text-amber-300 shadow-sm shadow-amber-400/20'
                  : 'bg-slate-950 border-slate-800 text-slate-500 line-through'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-400" /> Agilidade (Agility)
            </button>
            <button
              onClick={() => setVisivelResistencia(!visivelResistencia)}
              className={`px-3 py-1 rounded-full text-xs font-orbitron font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                visivelResistencia
                  ? 'bg-cyan-400/20 border-cyan-400 text-cyan-300 shadow-sm shadow-cyan-400/20'
                  : 'bg-slate-950 border-slate-800 text-slate-500 line-through'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-cyan-400" /> Resistência (Endurance)
            </button>
          </div>
        )}

        {/* Chart Render Area */}
        <div className="w-full h-80 sm:h-96 pt-4">
          {modoGrafico === 'area' && (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dadosFiltrados} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="corGradForca" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="corGradAgilidade" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="corGradResistencia" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="diaRotulo"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                  minTickGap={16}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                  domain={['dataMin - 1', 'dataMax + 2']}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend content={<CustomLegend />} />
                {visivelForca && (
                  <Area
                    type="monotone"
                    dataKey="forca"
                    name="Força (Strength)"
                    stroke="#f43f5e"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#corGradForca)"
                  />
                )}
                {visivelAgilidade && (
                  <Area
                    type="monotone"
                    dataKey="agilidade"
                    name="Agilidade (Agility)"
                    stroke="#fbbf24"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#corGradAgilidade)"
                  />
                )}
                {visivelResistencia && (
                  <Area
                    type="monotone"
                    dataKey="resistencia"
                    name="Resistência (Endurance)"
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#corGradResistencia)"
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          )}

          {modoGrafico === 'linhas' && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dadosFiltrados} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="diaRotulo"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                  minTickGap={16}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                  domain={['dataMin - 1', 'dataMax + 2']}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend content={<CustomLegend />} />
                {visivelForca && (
                  <Line
                    type="monotone"
                    dataKey="forca"
                    name="Força (Strength)"
                    stroke="#f43f5e"
                    strokeWidth={3}
                    dot={{ fill: '#f43f5e', r: 3 }}
                    activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                  />
                )}
                {visivelAgilidade && (
                  <Line
                    type="monotone"
                    dataKey="agilidade"
                    name="Agilidade (Agility)"
                    stroke="#fbbf24"
                    strokeWidth={3}
                    dot={{ fill: '#fbbf24', r: 3 }}
                    activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                  />
                )}
                {visivelResistencia && (
                  <Line
                    type="monotone"
                    dataKey="resistencia"
                    name="Resistência (Endurance)"
                    stroke="#38bdf8"
                    strokeWidth={3}
                    dot={{ fill: '#38bdf8', r: 3 }}
                    activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          )}

          {modoGrafico === 'barras' && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dadosFiltrados} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="diaRotulo"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                  minTickGap={16}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                />
                <Tooltip content={<CustomBarTooltip />} />
                <Legend content={<CustomLegend />} />
                {visivelForca && (
                  <Bar
                    dataKey="ganhoForca"
                    name="Ganho Força"
                    fill="#f43f5e"
                    radius={[4, 4, 0, 0]}
                  />
                )}
                {visivelAgilidade && (
                  <Bar
                    dataKey="ganhoAgilidade"
                    name="Ganho Agilidade"
                    fill="#fbbf24"
                    radius={[4, 4, 0, 0]}
                  />
                )}
                {visivelResistencia && (
                  <Bar
                    dataKey="ganhoResistencia"
                    name="Ganho Resistência"
                    fill="#38bdf8"
                    radius={[4, 4, 0, 0]}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          )}

          {modoGrafico === 'radar' && (
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart outerRadius={120} data={dadosRadar}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="atributo" stroke="#94a3b8" fontSize={11} />
                <PolarRadiusAxis stroke="#64748b" fontSize={10} domain={[0, 30]} />
                <Radar
                  name="Pontuação Atual"
                  dataKey="valor"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.35}
                />
                <Tooltip content={<CustomRadarTooltip />} />
                <Legend />
              </RadarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Quick Session Presets & Boosters */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="text-sm font-orbitron font-bold text-slate-200 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" /> Presets Rápidos de Sessão (Simulação de Treino)
          </h3>
          <span className="text-xs text-slate-400 font-mono">Atualização instantânea dos gráficos</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={() => handlePresetBoost(2, 0, 1, 'Treino Pesado de Força (Supino & Terra)')}
            className="p-4 bg-slate-950 border border-rose-500/30 hover:border-rose-500 rounded-xl text-left transition-all group cursor-pointer hover:bg-rose-500/5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-orbitron font-bold text-rose-400">PROTOCOLO FORÇA BRUTA</span>
              <Dumbbell className="w-4 h-4 text-rose-400 group-hover:scale-110 transition-transform" />
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              Cargas elevadas, repetições baixas (3-6 reps). Foco no Supino, Agachamento e Terra.
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs font-mono">
              <span className="text-rose-400 font-bold">+2 Força</span>
              <span className="text-cyan-400">+1 Resistência</span>
            </div>
          </button>

          <button
            onClick={() => handlePresetBoost(0, 2, 1, 'Sessão de Agilidade & HIIT de Combate')}
            className="p-4 bg-slate-950 border border-amber-400/30 hover:border-amber-400 rounded-xl text-left transition-all group cursor-pointer hover:bg-amber-400/5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-orbitron font-bold text-amber-300">PROTOCOLO EXPLOSÃO & AGILIDADE</span>
              <Zap className="w-4 h-4 text-amber-300 group-hover:scale-110 transition-transform" />
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              Sprints intervalados, polichinelos táticos e saltos pliométricos.
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs font-mono">
              <span className="text-amber-300 font-bold">+2 Agilidade</span>
              <span className="text-cyan-400">+1 Resistência</span>
            </div>
          </button>

          <button
            onClick={() => handlePresetBoost(1, 1, 2, 'Circuito Tático de Resistência & Core')}
            className="p-4 bg-slate-950 border border-cyan-400/30 hover:border-cyan-400 rounded-xl text-left transition-all group cursor-pointer hover:bg-cyan-400/5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-orbitron font-bold text-cyan-300">PROTOCOLO ULTRA RESISTÊNCIA</span>
              <HeartPulse className="w-4 h-4 text-cyan-300 group-hover:scale-110 transition-transform" />
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              Séries longas (15-20 reps), descansos curtos e resistência muscular aeróbica.
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs font-mono">
              <span className="text-cyan-300 font-bold">+2 Resistência</span>
              <span className="text-rose-400">+1 Força</span>
              <span className="text-amber-300">+1 Agilidade</span>
            </div>
          </button>
        </div>
      </div>

      {/* Activity History Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-orbitron font-bold text-slate-200 flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" /> Histórico Detalhado do Período ({intervalo} Dias)
          </h3>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 font-mono">
              Mostrando {dadosFiltrados.length} registros filtrados
            </span>
            <button
              onClick={handleExportarPdf}
              disabled={exportandoPdf}
              className="px-3 py-1.5 bg-slate-950 border border-slate-700 hover:border-amber-400 text-amber-400 hover:text-amber-300 text-[11px] font-orbitron font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-sm disabled:opacity-50"
              title="Baixar relatório em PDF com estatísticas dos últimos 30 dias"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF 30 DIAS</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[460px] overflow-y-auto rounded-xl border border-slate-800/80">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-950/95 backdrop-blur z-10 border-b border-slate-800">
              <tr className="text-slate-400 font-orbitron uppercase text-[10px]">
                <th className="py-3 px-3">Data</th>
                <th className="py-3 px-3 text-rose-400">Força (STR)</th>
                <th className="py-3 px-3 text-amber-300">Agilidade (AGI)</th>
                <th className="py-3 px-3 text-cyan-400">Resistência (END)</th>
                <th className="py-3 px-3">XP Ganho</th>
                <th className="py-3 px-3">Destaque da Sessão</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {[...dadosFiltrados].reverse().map((dia, idx) => (
                <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-2.5 px-3 font-orbitron text-slate-300">
                    {dia.diaRotulo} <span className="text-[10px] text-slate-500">({dia.data})</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="text-rose-400 font-bold">{dia.forca}</span>
                    {dia.ganhoForca > 0 && (
                      <span className="text-[10px] text-rose-500 ml-1">+{dia.ganhoForca}</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="text-amber-300 font-bold">{dia.agilidade}</span>
                    {dia.ganhoAgilidade > 0 && (
                      <span className="text-[10px] text-amber-500 ml-1">+{dia.ganhoAgilidade}</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="text-cyan-400 font-bold">{dia.resistencia}</span>
                    {dia.ganhoResistencia > 0 && (
                      <span className="text-[10px] text-cyan-500 ml-1">+{dia.ganhoResistencia}</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-amber-400">
                    +{dia.xpGanho || 0} XP
                  </td>
                  <td className="py-2.5 px-3 text-slate-400 font-sans text-xs">
                    {dia.destaque || 'Treino Concluído'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Custom Session Logging */}
      {mostrarModalLog && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center overflow-y-auto p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md max-h-[92dvh] overflow-y-auto my-auto rounded-2xl p-4 sm:p-6 shadow-2xl space-y-5 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-orbitron font-bold text-white flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-amber-400" /> Registrar Treino no Histórico
              </h3>
              <button
                onClick={() => setMostrarModalLog(false)}
                aria-label="Fechar janela"
                className="touch-target text-slate-400 hover:text-white text-lg cursor-pointer flex items-center justify-center"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSalvarLog} className="space-y-4">
              <div>
                <label className="text-xs font-orbitron text-slate-300 block mb-1">
                  Ganho em Força (Strength):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={5}
                    value={logForca}
                    onChange={e => setLogForca(Number(e.target.value))}
                    className="flex-1 accent-rose-500 cursor-pointer"
                  />
                  <span className="font-orbitron font-bold text-rose-400 w-8 text-right">+{logForca}</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-orbitron text-slate-300 block mb-1">
                  Ganho em Agilidade (Agility):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={5}
                    value={logAgilidade}
                    onChange={e => setLogAgilidade(Number(e.target.value))}
                    className="flex-1 accent-amber-400 cursor-pointer"
                  />
                  <span className="font-orbitron font-bold text-amber-300 w-8 text-right">+{logAgilidade}</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-orbitron text-slate-300 block mb-1">
                  Ganho em Resistência (Endurance):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={5}
                    value={logResistencia}
                    onChange={e => setLogResistencia(Number(e.target.value))}
                    className="flex-1 accent-cyan-400 cursor-pointer"
                  />
                  <span className="font-orbitron font-bold text-cyan-300 w-8 text-right">+{logResistencia}</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-orbitron text-slate-300 block mb-1">
                  Anotação / Foco da Sessão:
                </label>
                <input
                  type="text"
                  placeholder="Ex: Supino Reto 65kg novo recorde, 5km corrida"
                  value={logNota}
                  onChange={e => setLogNota(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setMostrarModalLog(false)}
                  className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-orbitron font-bold transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 rounded-xl text-xs font-orbitron font-extrabold shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                >
                  Salvar e Atualizar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Custom Tooltip for Area and Line Charts
interface TooltipPayloadItem {
  name: string;
  value: number;
  color: string;
  dataKey: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-950/95 border border-slate-700 p-3 rounded-xl shadow-2xl backdrop-blur-md text-xs font-mono">
        <div className="font-orbitron font-bold text-white border-b border-slate-800 pb-1.5 mb-2">
          📅 {label}
        </div>
        <div className="space-y-1">
          {payload.map((item, index) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5" style={{ color: item.color }}>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                {item.name}:
              </span>
              <span className="font-bold text-white">{item.value} pts</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

// Custom Tooltip for Daily Gains Bar Chart
const CustomBarTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-950/95 border border-slate-700 p-3 rounded-xl shadow-2xl backdrop-blur-md text-xs font-mono">
        <div className="font-orbitron font-bold text-white border-b border-slate-800 pb-1.5 mb-2">
          ⚡ Ganhos no Dia: {label}
        </div>
        <div className="space-y-1">
          {payload.map((item, index) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5" style={{ color: item.color }}>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                {item.name}:
              </span>
              <span className="font-bold text-white">+{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

// Custom Tooltip for Radar Chart
const CustomRadarTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const item = payload[0];
    return (
      <div className="bg-slate-950/95 border border-slate-700 p-2.5 rounded-xl shadow-2xl backdrop-blur-md text-xs font-mono">
        <div className="font-orbitron font-bold text-amber-400">{item.name}</div>
        <div className="text-white mt-1">Valor Atual: {item.value} / 30</div>
      </div>
    );
  }
  return null;
};

// Custom Legend for Recharts
interface CustomLegendProps {
  payload?: Array<{ value: string; color: string }>;
}

const CustomLegend: React.FC<CustomLegendProps> = ({ payload }) => {
  if (!payload) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-4 pt-3 text-xs font-orbitron">
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-slate-300">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};
