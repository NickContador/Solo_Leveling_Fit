import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useJogador } from '../context/JogadorContext';
import { Shield, Zap, Dumbbell, Flame, Award, Terminal, RefreshCcw, Activity, TrendingUp, ChevronRight, Swords, Bug, Layers, BookOpen, Calculator, Scale, Calendar, CheckCircle2, Clock, Gem } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell, Tooltip, XAxis } from 'recharts';
import { RankBadge } from './RankBadge';
import { ShadowQuestsPanel } from './ShadowQuestsPanel';
import { SincronizacaoStatus } from './SincronizacaoStatus';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { calcularSerieDiariaUltimos7Dias } from '../utils/duelLogic';

function formatarDuracaoSemanal(segundos: number): string {
  if (segundos <= 0) return '0 min';
  const totalMin = Math.round(segundos / 60);
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

interface PainelViewProps {
  onOpenLogin?: () => void;
}

export const PainelView: React.FC<PainelViewProps> = ({ onOpenLogin }) => {
  const navigate = useNavigate();
  const {
    forca,
    resistencia,
    velocidade,
    disciplina,
    vitalidade,
    hacking,
    totalTreinos,
    ultimaSincronizacao,
    sincronizando,
    erroSync,
    desafiosResolvidos,
    historicoProgresso,
    sessoesHistorico,
    sessaoAtiva,
    iniciarSessaoTreino,
    cristaisSombra,
    pvpDuelosHistorico,
  } = useJogador();

  const layout = useResponsiveLayout();

  // Mini trend data adapts density to viewport width (14d on compact phones, 30d on larger screens)
  const diasPreview = layout.isCompact ? 14 : 30;
  const dadosMiniGrafico = (historicoProgresso || []).slice(-diasPreview);

  const resumoSemanal = useMemo(
    () => calcularSerieDiariaUltimos7Dias(sessoesHistorico || [], sessaoAtiva || null),
    [sessoesHistorico, sessaoAtiva]
  );

  return (
    <div
      data-responsive-density={layout.density}
      data-tailwind-breakpoint={layout.breakpoint}
      className={layout.spacing.pageStack}
    >
      {/* Header Banner */}
      <div
        className={`flex flex-col md:flex-row md:items-center justify-between ${layout.spacing.sectionGap} bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-800 ${layout.spacing.cardPadding} rounded-2xl shadow-xl relative overflow-hidden`}
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="min-w-0">
          <div className={`flex items-center gap-2 text-amber-400 ${layout.typography.microLabel} font-orbitron tracking-widest uppercase mb-1`}>
            <Terminal className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {layout.isSmallMobile ? 'PAINEL DO CAÇADOR' : 'PAINEL DO CAÇADOR • SECURITY & FITNESS CORE'}
            </span>
          </div>
          <h1 className={`${layout.typography.heroTitle} font-orbitron text-white tracking-wide`}>
            SOLO LEGENDS
          </h1>
          <p className={`text-slate-400 ${layout.typography.bodyText} mt-1`}>
            Sua rotina de academia sincronizada com protocolos de elite e fortitude mental.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
          {onOpenLogin && (
            <SincronizacaoStatus
              sincronizando={sincronizando}
              erroSync={erroSync}
              onClickLogin={onOpenLogin}
            />
          )}
          {ultimaSincronizacao && (
            <div className={`flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2 rounded-xl text-emerald-400 ${layout.typography.microLabel} shrink-0`}>
              <RefreshCcw className="w-3.5 h-3.5 animate-spin-slow shrink-0" />
              <span>Sincronizado: {new Date(ultimaSincronizacao).toLocaleDateString()} às {new Date(ultimaSincronizacao).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          )}
        </div>
      </div>

      {/* Active Workout or Quick Launch Portal */}
      {sessaoAtiva ? (
        <div className={`bg-gradient-to-r from-emerald-950/60 via-slate-900 to-emerald-950/60 border-2 border-emerald-500/50 rounded-2xl ${layout.spacing.cardPadding} shadow-xl flex flex-col sm:flex-row sm:items-center justify-between ${layout.spacing.sectionGap} animate-pulse`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Dumbbell className="w-5 h-5 animate-bounce" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-orbitron font-bold uppercase tracking-wider text-emerald-400 block">
                PORTAL DE TREINO ABERTO &bull; SOLO LEGENDS LIVE
              </span>
              <h4 className={`${layout.typography.cardTitle} text-white font-orbitron truncate`}>
                {sessaoAtiva.nome}
              </h4>
              {!layout.isSmallMobile && (
                <p className="text-xs text-slate-300">
                  Ganhe XP, avance de rank e quebre recordes ao finalizar a sessão.
                </p>
              )}
            </div>
          </div>
          <button
            onClick={() => navigate('/treinos')}
            className={`w-full sm:w-auto ${layout.spacing.touchTarget} px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-orbitron font-black text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition-all cursor-pointer whitespace-nowrap`}
          >
            Retornar ao Treino Live
          </button>
        </div>
      ) : (
        <div className={`bg-slate-900/80 border border-slate-800 rounded-2xl ${layout.spacing.cardPadding} flex flex-col sm:flex-row sm:items-center justify-between ${layout.spacing.compactGap} shadow-lg`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-orbitron text-amber-400 font-bold uppercase block">
                MISSÃO DO DIA: TREINO DE FORÇA
              </span>
              <p className={`${layout.typography.bodyText} text-slate-300`}>
                Execute suas séries com o logger do Solo Legends e receba recompensas de XP e atributos.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              iniciarSessaoTreino(undefined, 'Missão Diária do Caçador');
              navigate('/treinos');
            }}
            className={`w-full sm:w-auto ${layout.spacing.touchTarget} px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-orbitron font-bold text-xs rounded-xl shadow-md shadow-amber-500/20 transition-all cursor-pointer whitespace-nowrap`}
          >
            Iniciar Treino no Logger
          </button>
        </div>
      )}

      {/* Quick Access to Strength Tools (Routines, Catalog, 1RM, Body Metrics) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => navigate('/rotinas')}
          className="bg-slate-900/85 hover:bg-slate-800 border border-slate-800 hover:border-amber-400/40 rounded-xl px-3.5 py-2.5 min-h-[44px] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
        >
          <Layers className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <span className="text-xs font-orbitron font-bold text-white block truncate">Rotinas &amp; Splits</span>
            <span className="text-[10px] text-slate-400 block truncate">PPL, ABCD, Upper</span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => navigate('/exercicios')}
          className="bg-slate-900/85 hover:bg-slate-800 border border-slate-800 hover:border-emerald-400/40 rounded-xl px-3.5 py-2.5 min-h-[44px] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <span className="text-xs font-orbitron font-bold text-white block truncate">Exercícios</span>
            <span className="text-[10px] text-slate-400 block truncate">Catálogo 60+</span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => navigate('/calculadora-1rm')}
          className="bg-slate-900/85 hover:bg-slate-800 border border-slate-800 hover:border-cyan-400/40 rounded-xl px-3.5 py-2.5 min-h-[44px] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
        >
          <Calculator className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <span className="text-xs font-orbitron font-bold text-white block truncate">Calculadora 1RM</span>
            <span className="text-[10px] text-slate-400 block truncate">Cargas &amp; Zonas</span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => navigate('/medidas')}
          className="bg-slate-900/85 hover:bg-slate-800 border border-slate-800 hover:border-purple-400/40 rounded-xl px-3.5 py-2.5 min-h-[44px] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
        >
          <Scale className="w-4 h-4 text-purple-400 shrink-0" />
          <div className="min-w-0">
            <span className="text-xs font-orbitron font-bold text-white block truncate">Medidas</span>
            <span className="text-[10px] text-slate-400 block truncate">Peso &amp; Biometria</span>
          </div>
        </button>
      </div>

      {/* Prominent RankBadge Showcase (Accumulated XP + Total Volume) */}
      <RankBadge />

      {/* Weekly Summary Panel (Last 7 Days: Volume Lifted & Completed Workouts) */}
      <section
        data-testid="weekly-summary-panel"
        aria-label="Resumo semanal dos últimos 7 dias"
        className={`bg-slate-900/95 border border-emerald-500/25 rounded-2xl ${layout.spacing.cardPadding} shadow-xl relative overflow-hidden`}
      >
        <div className="absolute -top-20 -right-20 w-60 h-60 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className={`relative z-10 flex flex-col sm:flex-row sm:items-center justify-between ${layout.spacing.compactGap} mb-4`}>
          <div className="min-w-0">
            <div className={`flex items-center gap-2 ${layout.typography.microLabel} font-orbitron text-emerald-400 uppercase tracking-wider mb-1`}>
              <Calendar className="w-4 h-4 shrink-0" />
              <span>RESUMO SEMANAL &bull; ÚLTIMOS 7 DIAS</span>
            </div>
            <h3 className={`${layout.typography.sectionTitle} font-orbitron text-white`}>
              Volume Levantado &amp; Treinos Concluídos
            </h3>
          </div>

          <button
            type="button"
            onClick={() => navigate('/duelos')}
            className={`w-full sm:w-auto justify-center ${layout.spacing.touchTarget} px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 hover:text-emerald-200 text-xs font-orbitron font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shrink-0`}
          >
            <span>RANKING SEMANAL</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 7-Day KPI Cards */}
        <div className={`relative z-10 grid grid-cols-2 lg:grid-cols-4 ${layout.spacing.gridGap} mb-4`}>
          <div className={`bg-slate-950/85 border border-emerald-500/30 ${layout.spacing.subCardPadding} rounded-xl flex flex-col justify-between`}>
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-orbitron uppercase tracking-wider text-slate-400 truncate">
                Volume Levantado (7d)
              </span>
              <Dumbbell className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
            <div className="mt-2">
              <span className="text-lg sm:text-2xl font-black font-orbitron text-emerald-400 tabular-nums block truncate">
                {resumoSemanal.volumeTotalKg.toLocaleString('pt-BR')} kg
              </span>
              <span className="text-[10px] font-mono text-slate-400 block mt-0.5 truncate">
                {resumoSemanal.volumeLiveAtivaKg > 0
                  ? `Inclui +${resumoSemanal.volumeLiveAtivaKg.toLocaleString('pt-BR')} kg ao vivo`
                  : 'Carga total acumulada'}
              </span>
            </div>
          </div>

          <div className={`bg-slate-950/85 border border-amber-400/30 ${layout.spacing.subCardPadding} rounded-xl flex flex-col justify-between`}>
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-orbitron uppercase tracking-wider text-slate-400 truncate">
                Treinos Concluídos (7d)
              </span>
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
            </div>
            <div className="mt-2">
              <span className="text-lg sm:text-2xl font-black font-orbitron text-amber-400 tabular-nums block">
                {resumoSemanal.treinosConcluidos}
              </span>
              <span className="text-[10px] font-mono text-slate-400 block mt-0.5 truncate">
                {resumoSemanal.treinosConcluidos === 1 ? '1 sessão finalizada' : `${resumoSemanal.treinosConcluidos} sessões finalizadas`}
              </span>
            </div>
          </div>

          <div className={`bg-slate-950/85 border border-cyan-500/25 ${layout.spacing.subCardPadding} rounded-xl flex flex-col justify-between`}>
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-orbitron uppercase tracking-wider text-slate-400 truncate">
                Séries na Semana
              </span>
              <Flame className="w-4 h-4 text-cyan-400 shrink-0" />
            </div>
            <div className="mt-2">
              <span className="text-lg sm:text-2xl font-black font-orbitron text-cyan-300 tabular-nums block">
                {resumoSemanal.seriesTotal}
              </span>
              <span className="text-[10px] font-mono text-slate-400 block mt-0.5 truncate">
                Séries válidas nos últimos 7d
              </span>
            </div>
          </div>

          <div className={`bg-slate-950/85 border border-purple-500/25 ${layout.spacing.subCardPadding} rounded-xl flex flex-col justify-between`}>
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-orbitron uppercase tracking-wider text-slate-400 truncate">
                Tempo em Treino (7d)
              </span>
              <Clock className="w-4 h-4 text-purple-400 shrink-0" />
            </div>
            <div className="mt-2">
              <span className="text-lg sm:text-2xl font-black font-orbitron text-purple-300 tabular-nums block">
                {formatarDuracaoSemanal(resumoSemanal.tempoTotalSegundos)}
              </span>
              <span className="text-[10px] font-mono text-slate-400 block mt-0.5 truncate">
                Duração das sessões concluídas
              </span>
            </div>
          </div>
        </div>

        {/* 7-Day Daily Volume Distribution */}
        <div className="relative z-10 bg-slate-950/70 border border-slate-800/90 rounded-xl p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-[11px] font-orbitron font-bold uppercase tracking-wider text-slate-300">
              Distribuição Diária (Últimos 7 Dias)
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              {resumoSemanal.dias[0]?.diaMes} &ndash; {resumoSemanal.dias[resumoSemanal.dias.length - 1]?.diaMes}
            </span>
          </div>

          {resumoSemanal.volumeTotalKg > 0 ? (
            <div className="w-full h-32 sm:h-36">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={resumoSemanal.dias} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
                  <XAxis
                    dataKey="diaSemana"
                    stroke="#64748b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const dia = payload[0].payload as (typeof resumoSemanal.dias)[number];
                        return (
                          <div className="bg-slate-950 border border-slate-700 p-2.5 rounded-lg text-[11px] font-mono shadow-xl space-y-0.5">
                            <div className="text-amber-400 font-orbitron font-bold">
                              {dia.diaSemana} ({dia.diaMes}){dia.isHoje ? ' • Hoje' : ''}
                            </div>
                            <div className="text-emerald-300">
                              Volume: <strong className="text-white">{dia.volumeKg.toLocaleString('pt-BR')} kg</strong>
                            </div>
                            <div className="text-slate-300">
                              Treinos concluídos: <strong className="text-white">{dia.treinosConcluidos}</strong>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="volumeKg" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {resumoSemanal.dias.map(entry => (
                      <Cell
                        key={entry.dataIso}
                        fill={
                          entry.isHoje
                            ? '#fbbf24'
                            : entry.volumeKg > 0
                            ? '#10b981'
                            : '#1e293b'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
              <span>
                Nenhum treino concluído nos últimos 7 dias ainda. Conclua uma sessão hoje para iniciar sua sequência semanal.
              </span>
              <button
                type="button"
                onClick={() => {
                  if (!sessaoAtiva) {
                    iniciarSessaoTreino(undefined, 'Missão Diária do Caçador');
                  }
                  navigate('/treinos');
                }}
                className="px-3.5 py-2 min-h-[38px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-orbitron font-bold text-xs whitespace-nowrap cursor-pointer self-start sm:self-center"
              >
                {sessaoAtiva ? 'Continuar Treino' : 'Registrar Primeiro Treino'}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Shadow Quests & Shadow Extraction System */}
      <ShadowQuestsPanel />

      {/* Stats Grid */}
      <div>
        <h3 className={`${layout.typography.microLabel} font-orbitron text-slate-400 tracking-wider mb-3 sm:mb-4 uppercase flex items-center gap-2`}>
          <Activity className="w-4 h-4 text-amber-400" /> Atributos do Caçador & Protocolos
        </h3>

        <div className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 ${layout.spacing.gridGap}`}>
          <StatBox icon={<Dumbbell className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500" />} label="Força" value={forca} color="border-rose-500/30 bg-rose-500/5 text-rose-400" compact={layout.isCompact} />
          <StatBox icon={<HeartPulse className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />} label="Resistência" value={resistencia} color="border-blue-500/30 bg-blue-500/5 text-blue-400" compact={layout.isCompact} />
          <StatBox icon={<Zap className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500" />} label="Velocidade" value={velocidade} color="border-yellow-500/30 bg-yellow-500/5 text-yellow-400" compact={layout.isCompact} />
          <StatBox icon={<Award className="w-4 h-4 sm:w-5 sm:h-5 text-purple-500" />} label="Disciplina" value={disciplina} color="border-purple-500/30 bg-purple-500/5 text-purple-400" compact={layout.isCompact} />
          <StatBox icon={<Flame className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500" />} label="Vitalidade" value={vitalidade} color="border-emerald-500/30 bg-emerald-500/5 text-emerald-400" compact={layout.isCompact} />
          <StatBox icon={<Shield className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />} label="Hacking" value={hacking} color="border-cyan-500/30 bg-cyan-500/5 text-cyan-300" compact={layout.isCompact} />
        </div>
      </div>

      {/* Attribute Progression Dashboard Preview (Recharts) */}
      <div className={`bg-slate-900 border border-slate-800 rounded-2xl ${layout.spacing.cardPadding} shadow-xl relative overflow-hidden`}>
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className={`flex flex-col sm:flex-row sm:items-center justify-between ${layout.spacing.compactGap} mb-4`}>
          <div>
            <div className={`flex items-center gap-2 ${layout.typography.microLabel} font-orbitron text-amber-400 uppercase tracking-wider mb-1`}>
              <TrendingUp className="w-4 h-4" /> PERFORMANCE BIOMÉTRICA &bull; ÚLTIMOS {diasPreview} DIAS
            </div>
            <h3 className={`${layout.typography.sectionTitle} font-orbitron text-white`}>
              Evolução: Força, Agilidade e Resistência
            </h3>
          </div>
          <button
            onClick={() => navigate('/evolucao')}
            className={`w-full sm:w-auto justify-center ${layout.spacing.touchTarget} px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 hover:text-amber-300 text-xs font-orbitron font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-md`}
          >
            <span>VER DASHBOARD COMPLETO</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Mini Stats Summary Pills */}
        <div className={`grid grid-cols-1 sm:grid-cols-3 ${layout.spacing.compactGap} mb-4`}>
          <div className={`bg-slate-950/80 border border-rose-500/25 ${layout.spacing.subCardPadding} rounded-xl flex items-center justify-between`}>
            <div>
              <span className="text-[10px] text-slate-400 font-orbitron block">FORÇA (STR)</span>
              <span className="text-base font-black font-orbitron text-rose-400">{forca} pts</span>
            </div>
            <Dumbbell className="w-4 h-4 text-rose-400/60" />
          </div>

          <div className={`bg-slate-950/80 border border-amber-400/25 ${layout.spacing.subCardPadding} rounded-xl flex items-center justify-between`}>
            <div>
              <span className="text-[10px] text-slate-400 font-orbitron block">AGILIDADE (AGI)</span>
              <span className="text-base font-black font-orbitron text-amber-300">{velocidade} pts</span>
            </div>
            <Zap className="w-4 h-4 text-amber-300/60" />
          </div>

          <div className={`bg-slate-950/80 border border-cyan-400/25 ${layout.spacing.subCardPadding} rounded-xl flex items-center justify-between`}>
            <div>
              <span className="text-[10px] text-slate-400 font-orbitron block">RESISTÊNCIA (END)</span>
              <span className="text-base font-black font-orbitron text-cyan-300">{resistencia} pts</span>
            </div>
            <HeartPulse className="w-4 h-4 text-cyan-300/60" />
          </div>
        </div>

        {/* Mini AreaChart Preview */}
        <div className={`w-full ${layout.spacing.chartHeight} pt-2`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dadosMiniGrafico} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="miniForcaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="miniAgilidadeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="miniResistenciaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="diaRotulo" stroke="#475569" fontSize={10} tickLine={false} />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-slate-950 border border-slate-700 p-2 rounded-lg text-[11px] font-mono shadow-xl">
                        <div className="text-slate-400 font-orbitron mb-1">{label}</div>
                        {payload.map((item, idx) => (
                          <div key={idx} style={{ color: item.color }}>
                            {item.name}: <strong className="text-white">{item.value}</strong>
                          </div>
                        ))}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area type="monotone" dataKey="forca" name="Força" stroke="#f43f5e" strokeWidth={2} fill="url(#miniForcaGrad)" />
              <Area type="monotone" dataKey="agilidade" name="Agilidade" stroke="#fbbf24" strokeWidth={2} fill="url(#miniAgilidadeGrad)" />
              <Area type="monotone" dataKey="resistencia" name="Resistência" stroke="#38bdf8" strokeWidth={2} fill="url(#miniResistenciaGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary Widget */}
      <div className={`grid grid-cols-1 md:grid-cols-2 ${layout.spacing.sectionGap}`}>
        <div className={`bg-slate-900 border border-slate-800 rounded-2xl ${layout.spacing.cardPadding}`}>
          <h4 className={`${layout.typography.cardTitle} font-orbitron text-slate-300 mb-3 sm:mb-4 flex items-center gap-2`}>
            <Flame className="w-4 h-4 text-amber-400" /> Estatísticas de Combate
          </h4>
          <div className="space-y-2.5 sm:space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-slate-800">
              <span className={`text-slate-400 ${layout.typography.bodyText}`}>Total de Treinos Realizados</span>
              <span className="font-orbitron font-bold text-amber-400 text-base sm:text-lg tabular-nums">{totalTreinos}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-800">
              <span className={`text-slate-400 ${layout.typography.bodyText}`}>Desafios de Segurança Resolvidos</span>
              <span className="font-orbitron font-bold text-cyan-400 text-base sm:text-lg tabular-nums">{desafiosResolvidos.length}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-800">
              <span className={`text-slate-400 ${layout.typography.bodyText} flex items-center gap-1.5`}>
                <Gem className="w-4 h-4 text-purple-400" /> Cristais de Sombra (PvP: {(pvpDuelosHistorico || []).filter(d => d.vitoria).length}V)
              </span>
              <span className="font-orbitron font-bold text-purple-300 text-base sm:text-lg tabular-nums">
                {(cristaisSombra || 0).toLocaleString('pt-BR')}
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className={`text-slate-400 ${layout.typography.bodyText}`}>Status do Sistema</span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/25">
                ATIVO & PROTEGIDO
              </span>
            </div>
          </div>
        </div>

        <div className={`bg-slate-900 border border-slate-800 rounded-2xl ${layout.spacing.cardPadding} flex flex-col justify-between`}>
          <div>
            <h4 className={`${layout.typography.cardTitle} font-orbitron text-slate-300 mb-2 flex items-center gap-2`}>
              <Terminal className="w-4 h-4 text-cyan-400" /> Alerta de Missão Diária
            </h4>
            <p className={`text-slate-400 ${layout.typography.bodyText} mt-2`}>
              "O sistema não concede folga aos fracos. Conclua sua ficha de treinos da academia hoje ou resolva um desafio CTF para evitar penalidade de XP."
            </p>
          </div>
          <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500 font-mono">
            <span>SEC_ID: 0x8F92A</span>
            <span className="text-amber-400 font-semibold">PRONTIDÃO 100%</span>
          </div>
        </div>
      </div>

      {/* Hunter Modules: Bestiary & Rank Duels Quick Portals */}
      <div className={`grid grid-cols-1 md:grid-cols-2 ${layout.spacing.sectionGap}`}>
        <button
          type="button"
          onClick={() => navigate('/bestiario')}
          className={`text-left bg-slate-900 border border-cyan-500/30 hover:border-cyan-400 rounded-2xl ${layout.spacing.cardPadding} transition-all cursor-pointer group shadow-lg`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-orbitron text-cyan-400 uppercase tracking-wider flex items-center gap-1.5 font-bold">
              <Bug className="w-4 h-4" /> Hunter Bestiary
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-400 transition-colors" />
          </div>
          <h4 className={`${layout.typography.cardTitle} font-orbitron text-white`}>
            Bestiário de Segurança Cibernética
          </h4>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Derrote anomalias de Criptografia, SQL Injection e XSS para acumular bônus extras de XP e desbloquear conquistas.
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/duelos')}
          className={`text-left bg-slate-900 border border-purple-500/30 hover:border-purple-400 rounded-2xl ${layout.spacing.cardPadding} transition-all cursor-pointer group shadow-lg`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-orbitron text-purple-400 uppercase tracking-wider flex items-center gap-1.5 font-bold">
              <Swords className="w-4 h-4" /> Duelos de Rank
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-purple-400 transition-colors" />
          </div>
          <h4 className={`${layout.typography.cardTitle} font-orbitron text-white`}>
            Arena PvP &amp; Shadow Ghosts
          </h4>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Desafie monstros e caçadores rivais em duelos simulados para ganhar Cristais de Sombra ou enfrente Shadow Ghosts em treinos de volume.
          </p>
        </button>
      </div>
    </div>
  );
};

interface StatBoxProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
  compact?: boolean;
}

const StatBox: React.FC<StatBoxProps> = ({ icon, label, value, color, compact = false }) => (
  <div className={`border rounded-xl ${compact ? 'p-3' : 'p-4'} flex flex-col justify-between ${color} transition-all hover:scale-[1.02]`}>
    <div className="flex items-center justify-between gap-1.5">
      <span className={`${compact ? 'text-[10px]' : 'text-xs'} uppercase font-orbitron tracking-wider text-slate-300 truncate`}>{label}</span>
      {icon}
    </div>
    <div className={compact ? 'mt-2.5' : 'mt-4'}>
      <span className={`${compact ? 'text-xl' : 'text-2xl sm:text-3xl'} font-black font-orbitron tabular-nums`}>{value}</span>
    </div>
  </div>
);

const HeartPulse = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);
