import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useJogador } from '../context/JogadorContext';
import { normalizarCargaKg, normalizarRepeticoes, normalizarRpe } from '../utils/workoutLogic';
import {
  Play,
  CheckCircle2,
  Plus,
  Trash2,
  Clock,
  Dumbbell,
  Flame,
  Award,
  ChevronDown,
  X,
  Search,
  Filter,
  Check,
  AlertCircle,
  Sparkles,
  Zap,
  ArrowRight,
  HelpCircle,
  Swords,
  Ghost,
} from 'lucide-react';
import {
  TipoSerie,
  ExercicioCatalogo,
  RecompensaTreinoHunter,
  CyberLogChallenge,
  SerieTreino,
  ShadowExtractionRollResult,
  ShadowQuest,
} from '../types';
import { calcularVolumeGhostNoTempo } from '../utils/duelLogic';
import {
  HIGH_VOLUME_SET_THRESHOLD_KG,
  HIGH_VOLUME_WORKOUT_THRESHOLD_KG,
  gerarDesafioCyberLogPorSerie,
  gerarDesafioCyberLogPorSessao,
  isHighVolumeSet,
  isHighVolumeWorkout,
} from '../utils/shadowExtractionLogic';
import { ShadowExtraction } from './ShadowExtraction';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

interface WorkoutSessionViewProps {
  onFechar?: () => void;
}

export const WorkoutSessionView: React.FC<WorkoutSessionViewProps> = ({ onFechar }) => {
  const navigate = useNavigate();
  const layout = useResponsiveLayout();
  const {
    sessaoAtiva,
    catalogoExercicios,
    adicionarExercicioSessao,
    removerExercicioSessao,
    adicionarSerie,
    removerSerie,
    atualizarSerie,
    concluirSerie,
    finalizarSessaoTreino,
    cancelarSessaoTreino,
    modoApp,
    abrirNotificacaoHunter,
    dueloAtivo,
    cancelarDueloRank,
    extractionPoints,
    bonusPassivoShadowPct,
  } = useJogador();

  // Elapsed timer ticker
  const [segundosDecorridos, setSegundosDecorridos] = useState(0);

  useEffect(() => {
    if (!sessaoAtiva) return;

    const inicio = new Date(sessaoAtiva.dataInicio).getTime();
    const agora = Date.now();
    setSegundosDecorridos(Math.max(0, Math.floor((agora - inicio) / 1000)));

    const interval = setInterval(() => {
      const currentAgora = Date.now();
      setSegundosDecorridos(Math.max(0, Math.floor((currentAgora - inicio) / 1000)));
    }, 1000);

    return () => clearInterval(interval);
  }, [sessaoAtiva]);

  // Modal to add exercise from catalog
  const [modalAddExercicio, setModalAddExercicio] = useState(false);
  const [buscaExercicio, setBuscaExercicio] = useState('');
  const [filtroGrupo, setFiltroGrupo] = useState('Todos');

  // Modal to confirm finish + double-click guard
  const [modalFinalizar, setModalFinalizar] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const finalizandoRef = useRef(false);
  const [resultadoFinal, setResultadoFinal] = useState<{
    volumeTotal: number;
    totalSets: number;
    totalReps: number;
    prs: string[];
    xpGanho: number;
    recompensa?: RecompensaTreinoHunter;
    shadowRollResult?: ShadowExtractionRollResult | null;
    shadowQuestGerada?: ShadowQuest | null;
  } | null>(null);

  useEffect(() => {
    finalizandoRef.current = false;
    setIsFinalizing(false);
  }, [sessaoAtiva?.id]);

  // Rapid-fire & End-of-Workout Cyber-Log Shadow Extraction state
  const [cyberLogModal, setCyberLogModal] = useState<CyberLogChallenge | null>(null);
  const [sessionExtractionChallenge, setSessionExtractionChallenge] = useState<CyberLogChallenge | null>(null);
  const triggeredSetIdsRef = useRef<Set<string>>(new Set());

  if (!sessaoAtiva && !resultadoFinal) {
    return null;
  }

  const formatarTempo = (totalSegs: number) => {
    const horas = Math.floor(totalSegs / 3600);
    const mins = Math.floor((totalSegs % 3600) / 60);
    const segs = totalSegs % 60;

    if (horas > 0) {
      return `${horas}h ${mins < 10 ? '0' : ''}${mins}m ${segs < 10 ? '0' : ''}${segs}s`;
    }
    return `${mins < 10 ? '0' : ''}${mins}:${segs < 10 ? '0' : ''}${segs}`;
  };

  // Running live totals
  let volumeAcumulado = 0;
  let totalSeriesConcluidas = 0;
  let totalSeriesPlanejadas = 0;

  if (sessaoAtiva) {
    sessaoAtiva.exercicios.forEach(ex => {
      totalSeriesPlanejadas += ex.series.length;
      ex.series.forEach(s => {
        if (s.concluida) {
          totalSeriesConcluidas += 1;
          volumeAcumulado += s.cargaKg * s.repeticoes;
        }
      });
    });
  }

  const tiposDisponiveis: { tipo: TipoSerie; rotulo: string; classe: string }[] = [
    { tipo: 'normal', rotulo: 'N', classe: 'bg-slate-700 text-slate-200' },
    { tipo: 'aquecimento', rotulo: 'W', classe: 'bg-amber-500/20 text-amber-300 border border-amber-500/40' },
    { tipo: 'falha', rotulo: 'F', classe: 'bg-rose-500/20 text-rose-300 border border-rose-500/40' },
    { tipo: 'drop', rotulo: 'D', classe: 'bg-purple-500/20 text-purple-300 border border-purple-500/40' },
  ];

  const handleProximoTipo = (exIdx: number, serieId: string, tipoAtual: TipoSerie) => {
    const idx = tiposDisponiveis.findIndex(t => t.tipo === tipoAtual);
    const proximo = tiposDisponiveis[(idx + 1) % tiposDisponiveis.length].tipo;
    atualizarSerie(exIdx, serieId, { tipo: proximo });
  };

  const gruposMusculares = [
    'Todos',
    'Peito',
    'Costas',
    'Pernas',
    'Ombros',
    'Bíceps',
    'Tríceps',
    'Abdômen',
    'Panturrilha',
    'Glúteos',
  ];

  const exerciciosFiltrados = catalogoExercicios.filter(ex => {
    const bateTexto = ex.nome.toLowerCase().includes(buscaExercicio.toLowerCase()) ||
      ex.grupoMuscular.toLowerCase().includes(buscaExercicio.toLowerCase());
    const bateGrupo = filtroGrupo === 'Todos' || ex.grupoMuscular === filtroGrupo;
    return bateTexto && bateGrupo;
  });

  const handleConcluirSerie = (exIdx: number, serie: SerieTreino, exercicioNome: string) => {
    const estavaConcluida = serie.concluida;
    concluirSerie(exIdx, serie.id);

    if (
      !estavaConcluida &&
      isHighVolumeSet(serie.cargaKg, serie.repeticoes) &&
      !triggeredSetIdsRef.current.has(serie.id)
    ) {
      triggeredSetIdsRef.current.add(serie.id);
      const challenge = gerarDesafioCyberLogPorSerie({
        serieId: serie.id,
        exercicioNome,
        cargaKg: serie.cargaKg,
        repeticoes: serie.repeticoes,
      });
      setCyberLogModal(challenge);
    }
  };

  const handleConfirmarFinalizar = () => {
    if (finalizandoRef.current || isFinalizing) return;
    finalizandoRef.current = true;
    setIsFinalizing(true);

    const sessaoSnapshotId = sessaoAtiva?.id || `sessao_${Date.now()}`;
    const sessaoSnapshotNome = sessaoAtiva?.nome || 'Treino Finalizado';
    const res = finalizarSessaoTreino();
    const highVolumeWorkout = isHighVolumeWorkout(res.volumeTotal);

    if (highVolumeWorkout) {
      setSessionExtractionChallenge(
        gerarDesafioCyberLogPorSessao({
          sessaoId: sessaoSnapshotId,
          sessaoNome: sessaoSnapshotNome,
          volumeTotalKg: res.volumeTotal,
        })
      );
    } else {
      setSessionExtractionChallenge(null);
    }

    if (modoApp === 'hunter' && !highVolumeWorkout && !res.shadowRollResult?.triggered) {
      // In Solo Legends mode without end-of-workout overlay, close tracker and let Hunter modal shine
      setModalFinalizar(false);
      if (onFechar) onFechar();
    } else {
      setModalFinalizar(false);
      setResultadoFinal(res);
    }
  };

  return (
    <div
      data-responsive-density={layout.density}
      data-tailwind-breakpoint={layout.breakpoint}
      className={`${layout.isCompact ? 'space-y-4' : 'space-y-6'} pb-28`}
    >
      {sessaoAtiva && (
        <>
      {/* Top Banner / Session Header */}
      <div className={`bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-emerald-500/30 rounded-2xl ${layout.spacing.cardPadding} shadow-2xl relative overflow-hidden`}>
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between ${layout.spacing.sectionGap}`}>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${layout.typography.microLabel} font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30`}>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                {layout.isSmallMobile ? 'Live' : 'Treino em Andamento'}
              </span>
              {layout.breakpoints.sm && (
                <span className="text-xs text-slate-400">Solo Legends Live Tracker</span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${layout.typography.microLabel} font-mono font-bold bg-purple-500/15 text-purple-300 border border-purple-500/35`}
                title={`Séries com >= ${HIGH_VOLUME_SET_THRESHOLD_KG} kg disparam Shadow Extraction Cyber-Log`}
              >
                <Ghost className="w-3 h-3 text-purple-400 shrink-0" />
                {layout.isSmallMobile
                  ? `EP: ${extractionPoints} (+${bonusPassivoShadowPct}%)`
                  : `Extraction Points: ${extractionPoints} (+${bonusPassivoShadowPct}% XP)`}
              </span>
            </div>
            <h1 className={`${layout.typography.heroTitle} text-white tracking-tight truncate`}>
              {sessaoAtiva.nome}
            </h1>
          </div>

          {/* Action buttons */}
          <div className={`flex items-center ${layout.spacing.compactGap} w-full sm:w-auto`}>
            <button
              onClick={() => {
                if (window.confirm('Tem certeza de que deseja descartar este treino? O progresso não salvo será perdido.')) {
                  cancelarSessaoTreino();
                  if (onFechar) onFechar();
                }
              }}
              className={`flex-1 sm:flex-none ${layout.spacing.touchTarget} px-3.5 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 rounded-xl transition-colors cursor-pointer`}
            >
              Descartar
            </button>
            <button
              onClick={() => setModalFinalizar(true)}
              className={`flex-[2] sm:flex-none ${layout.spacing.touchTarget} flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-lg shadow-emerald-500/20 transition-transform active:scale-95 cursor-pointer`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Finalizar Treino
            </button>
          </div>
        </div>

        {/* Live Metrics Row */}
        <div className={`grid grid-cols-3 ${layout.spacing.compactGap} mt-3.5 sm:mt-5 pt-3 sm:pt-4 border-t border-slate-700/60`}>
          <div className={`bg-slate-950/50 rounded-xl ${layout.spacing.subCardPadding} border border-slate-800 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1 sm:gap-3 min-w-0`}>
            <div className="p-1.5 sm:p-2 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
              <Clock className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
            </div>
            <div className="min-w-0 w-full">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block tracking-wider truncate">Tempo</span>
              <span className={`font-mono ${layout.isCompact ? 'text-sm' : 'text-base sm:text-lg'} font-bold text-white tabular-nums`}>
                {formatarTempo(segundosDecorridos)}
              </span>
            </div>
          </div>

          <div className={`bg-slate-950/50 rounded-xl ${layout.spacing.subCardPadding} border border-slate-800 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1 sm:gap-3 min-w-0`}>
            <div className="p-1.5 sm:p-2 rounded-lg bg-indigo-500/10 text-indigo-400 shrink-0">
              <Dumbbell className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 w-full">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block tracking-wider truncate">Volume</span>
              <span className={`font-mono ${layout.isCompact ? 'text-sm' : 'text-base sm:text-lg'} font-bold text-white tabular-nums`}>
                {volumeAcumulado.toLocaleString()} <span className="text-[10px] sm:text-xs font-normal text-slate-400">kg</span>
              </span>
            </div>
          </div>

          <div className={`bg-slate-950/50 rounded-xl ${layout.spacing.subCardPadding} border border-slate-800 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1 sm:gap-3 min-w-0`}>
            <div className="p-1.5 sm:p-2 rounded-lg bg-amber-500/10 text-amber-400 shrink-0">
              <Award className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 w-full">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block tracking-wider truncate">Séries</span>
              <span className={`font-mono ${layout.isCompact ? 'text-sm' : 'text-base sm:text-lg'} font-bold text-white tabular-nums`}>
                {totalSeriesConcluidas}/{totalSeriesPlanejadas}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Real-Time Rank Duel Comparison HUD */}
      {dueloAtivo && (() => {
        const ghostPaceKg = calcularVolumeGhostNoTempo(dueloAtivo.ghost, segundosDecorridos);
        const targetKg = Math.max(1, dueloAtivo.ghost.volumeAlvoKg);
        const userPct = Math.min(100, (volumeAcumulado / targetKg) * 100);
        const ghostPacePct = Math.min(100, (ghostPaceKg / targetKg) * 100);
        const deltaPace = Math.round(volumeAcumulado - ghostPaceKg);
        const metaBatida = volumeAcumulado >= targetKg;

        return (
          <div className="bg-slate-900/95 border-2 border-purple-500/50 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-500/20 border border-purple-400/40 text-purple-300">
                  <Swords className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-orbitron uppercase tracking-wider text-purple-300 font-bold block">
                    Duelo de Rank em Tempo Real · Meta {targetKg.toLocaleString('pt-BR')} kg
                  </span>
                  <h3 className="text-sm sm:text-base font-orbitron font-bold text-white flex items-center gap-2">
                    <Ghost className="w-4 h-4 text-purple-400" />
                    vs {dueloAtivo.ghost.codinome} (Rank {dueloAtivo.ghost.rank})
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border ${
                    metaBatida
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                      : deltaPace >= 0
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                      : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                  }`}
                >
                  {metaBatida
                    ? 'META SUPERADA! VITÓRIA GARANTIDA'
                    : `${deltaPace >= 0 ? '+' : ''}${deltaPace.toLocaleString('pt-BR')} kg vs ritmo ghost`}
                </span>
                <button
                  type="button"
                  onClick={cancelarDueloRank}
                  className="text-xs text-slate-400 hover:text-rose-400 px-2 py-1 rounded-lg hover:bg-slate-800 cursor-pointer"
                  title="Cancelar duelo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Dual Real-Time Volume Comparison Bars */}
            <div className="space-y-2 pt-1">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono">
                  <span className="text-emerald-400 font-bold">Você (Live)</span>
                  <span className="text-white tabular-nums">
                    {Math.round(volumeAcumulado).toLocaleString('pt-BR')} / {targetKg.toLocaleString('pt-BR')} kg
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
                    style={{ width: `${Math.max(2, userPct)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono">
                  <span className="text-purple-300 font-bold">
                    {dueloAtivo.ghost.codinome} (Ritmo aos {formatarTempo(segundosDecorridos)})
                  </span>
                  <span className="text-purple-300 tabular-nums">
                    {ghostPaceKg.toLocaleString('pt-BR')} / {targetKg.toLocaleString('pt-BR')} kg
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-600 to-fuchsia-400 transition-all duration-500"
                    style={{ width: `${Math.max(2, ghostPacePct)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Exercise Cards */}
      <div className={layout.isCompact ? 'space-y-3.5' : 'space-y-5'}>
        {sessaoAtiva.exercicios.map((exSessao, exIdx) => {
          return (
            <div
              key={exSessao.id}
              className={`bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-2xl ${layout.spacing.cardPadding} shadow-xl transition-all`}
            >
              {/* Exercise Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-300 text-sm shrink-0">
                    {exIdx + 1}
                  </div>
                  <div className="min-w-0">
                    <h3 className={`${layout.typography.cardTitle} text-white flex items-center gap-2 truncate`}>
                      {exSessao.nome}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-slate-400 mt-0.5">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                        {exSessao.grupoMuscular}
                      </span>
                      {exSessao.historicoAnterior && (
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-mono truncate">
                          Última vez: {exSessao.historicoAnterior}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  <button
                    onClick={() => removerExercicioSessao(exIdx)}
                    className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                    title="Remover exercício"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Mobile Set Cards (touch-friendly layout driven by useResponsiveLayout) */}
              {layout.isMobile ? (
                <div className="space-y-2.5">
                {exSessao.series.map((serie) => {
                  const tipoConfig = tiposDisponiveis.find(t => t.tipo === serie.tipo) || tiposDisponiveis[0];
                  const highVol = isHighVolumeSet(serie.cargaKg, serie.repeticoes);

                  return (
                    <div
                      key={serie.id}
                      className={`rounded-xl border p-3 transition-colors space-y-2.5 ${
                        serie.concluida
                          ? 'bg-emerald-500/10 border-emerald-500/35'
                          : 'bg-slate-950/60 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-bold text-xs text-slate-300">
                            Série #{serie.numero}
                          </span>
                          <button
                            onClick={() => handleProximoTipo(exIdx, serie.id, serie.tipo)}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-transform active:scale-90 ${tipoConfig.classe}`}
                            title="Clique para alternar: N (Normal), W (Aquecimento), F (Falha), D (Drop-set)"
                          >
                            {tipoConfig.rotulo}
                          </button>
                          {highVol && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/35">
                              High-Vol
                            </span>
                          )}
                          {serie.anteriorInfo && (
                            <span className="text-[11px] font-mono text-slate-400 truncate">
                              Ant: {serie.anteriorInfo}
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => removerSerie(exIdx, serie.id)}
                          className="touch-target text-slate-500 hover:text-rose-400 transition-colors shrink-0 flex items-center justify-center cursor-pointer"
                          aria-label="Remover série"
                          title="Remover série"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 xs:grid-cols-[1fr_1fr_auto_auto] gap-2 items-end">
                        <div>
                          <label className="text-[10px] font-semibold uppercase text-slate-400 block mb-1">
                            Carga (kg)
                          </label>
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            max="2000"
                            step="0.5"
                            aria-label={`Carga da série ${serie.numero} mobile`}
                            value={serie.cargaKg || ''}
                            onChange={e => {
                              const raw = e.target.value === '' ? 0 : parseFloat(e.target.value);
                              const val = normalizarCargaKg(raw);
                              atualizarSerie(exIdx, serie.id, { cargaKg: val });
                            }}
                            className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-2 py-1.5 text-center font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-semibold uppercase text-slate-400 block mb-1">
                            Reps
                          </label>
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            max="500"
                            aria-label={`Repetições da série ${serie.numero} mobile`}
                            value={serie.repeticoes || ''}
                            onChange={e => {
                              const raw = e.target.value === '' ? 0 : parseInt(e.target.value, 10);
                              const val = normalizarRepeticoes(raw);
                              atualizarSerie(exIdx, serie.id, { repeticoes: val });
                            }}
                            className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-2 py-1.5 text-center font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-semibold uppercase text-slate-400 block mb-1">
                            RPE
                          </label>
                          <select
                            aria-label={`RPE da série ${serie.numero} mobile`}
                            value={serie.rpe || 8}
                            onChange={e => {
                              const val = normalizarRpe(parseInt(e.target.value, 10));
                              atualizarSerie(exIdx, serie.id, { rpe: val });
                            }}
                            className="min-h-[44px] w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-1.5 text-xs font-mono text-slate-300 focus:border-emerald-500 focus:outline-none"
                          >
                            {[6, 7, 8, 9, 10].map(r => (
                              <option key={r} value={r}>
                                @{r}
                              </option>
                            ))}
                          </select>
                        </div>

                        <button
                          onClick={() => handleConcluirSerie(exIdx, serie, exSessao.nome)}
                          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                            serie.concluida
                              ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30'
                              : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white border border-slate-700'
                          }`}
                          aria-label={serie.concluida ? 'Concluída' : 'Marcar série como concluída'}
                        >
                          <Check className="w-5 h-5 stroke-[3]" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800/80">
                      <th className="py-2 px-2 w-12 text-center">Série</th>
                      <th className="py-2 px-2 w-16 text-center">Tipo</th>
                      <th className="py-2 px-2 w-28 text-center">Anterior</th>
                      <th className="py-2 px-2 text-center">Carga (kg)</th>
                      <th className="py-2 px-2 text-center">Reps</th>
                      <th className="py-2 px-2 w-16 text-center">RPE</th>
                      <th className="py-2 px-2 w-16 text-center">Status</th>
                      <th className="py-2 px-1 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {exSessao.series.map((serie) => {
                      const tipoConfig = tiposDisponiveis.find(t => t.tipo === serie.tipo) || tiposDisponiveis[0];

                      return (
                        <tr
                          key={serie.id}
                          className={`transition-colors ${
                            serie.concluida ? 'bg-emerald-500/5' : 'hover:bg-slate-800/30'
                          }`}
                        >
                          {/* Set number */}
                          <td className="py-2 px-2 text-center font-bold text-slate-400 font-mono">
                            {serie.numero}
                          </td>

                          {/* Set type badge (clickable to toggle W/N/F/D) */}
                          <td className="py-2 px-2 text-center">
                            <button
                              onClick={() => handleProximoTipo(exIdx, serie.id, serie.tipo)}
                              className={`w-7 h-7 rounded-lg text-xs font-bold transition-transform active:scale-90 ${tipoConfig.classe}`}
                              title="Clique para alternar: N (Normal), W (Aquecimento), F (Falha), D (Drop-set)"
                            >
                              {tipoConfig.rotulo}
                            </button>
                          </td>

                          {/* Previous performance ref */}
                          <td className="py-2 px-2 text-center text-xs font-mono text-slate-400">
                            {serie.anteriorInfo || '—'}
                          </td>

                          {/* Weight input */}
                          <td className="py-2 px-2 text-center">
                            <div className="inline-flex items-center justify-center">
                              <input
                                type="number"
                                min="0"
                                max="2000"
                                step="0.5"
                                aria-label={`Carga da série ${serie.numero}`}
                                value={serie.cargaKg || ''}
                                onChange={e => {
                                  const raw = e.target.value === '' ? 0 : parseFloat(e.target.value);
                                  const val = normalizarCargaKg(raw);
                                  atualizarSerie(exIdx, serie.id, { cargaKg: val });
                                }}
                                className="w-18 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-center font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                              />
                            </div>
                          </td>

                          {/* Reps input */}
                          <td className="py-2 px-2 text-center">
                            <div className="inline-flex items-center justify-center">
                              <input
                                type="number"
                                min="0"
                                max="500"
                                aria-label={`Repetições da série ${serie.numero}`}
                                value={serie.repeticoes || ''}
                                onChange={e => {
                                  const raw = e.target.value === '' ? 0 : parseInt(e.target.value, 10);
                                  const val = normalizarRepeticoes(raw);
                                  atualizarSerie(exIdx, serie.id, { repeticoes: val });
                                }}
                                className="w-16 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-center font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                              />
                            </div>
                          </td>

                          {/* RPE Selector */}
                          <td className="py-2 px-2 text-center">
                            <select
                              aria-label={`RPE da série ${serie.numero}`}
                              value={serie.rpe || 8}
                              onChange={e => {
                                const val = normalizarRpe(parseInt(e.target.value, 10));
                                atualizarSerie(exIdx, serie.id, { rpe: val });
                              }}
                              className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-xs font-mono text-slate-300 focus:border-emerald-500 focus:outline-none"
                            >
                              {[6, 7, 8, 9, 10].map(r => (
                                <option key={r} value={r}>
                                  @{r}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Completed Checkbox */}
                          <td className="py-2 px-2 text-center">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => handleConcluirSerie(exIdx, serie, exSessao.nome)}
                                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                                  serie.concluida
                                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30'
                                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white border border-slate-700'
                                }`}
                                title={
                                  serie.concluida
                                    ? 'Concluída'
                                    : isHighVolumeSet(serie.cargaKg, serie.repeticoes)
                                    ? `Concluir série de alto volume (${Math.round(serie.cargaKg * serie.repeticoes)} kg) — Ativa Shadow Extraction`
                                    : 'Marcar como concluída'
                                }
                              >
                                <Check className="w-4 h-4 stroke-[3]" />
                              </button>
                              {isHighVolumeSet(serie.cargaKg, serie.repeticoes) && (
                                <span
                                  className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/35"
                                  title={`Alto Volume (${Math.round(serie.cargaKg * serie.repeticoes)} kg >= ${HIGH_VOLUME_SET_THRESHOLD_KG} kg): ativa Shadow Extraction`}
                                >
                                  High-Vol
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Remove set */}
                          <td className="py-2 px-1 text-right">
                            <button
                              onClick={() => removerSerie(exIdx, serie.id)}
                              className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                              title="Remover série"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              )}

              {/* Add Set Button */}
              <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between gap-2">
                <button
                  onClick={() => adicionarSerie(exIdx)}
                  className={`flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 ${layout.isCompact ? 'min-h-[40px]' : 'py-1.5'} rounded-lg transition-colors border border-emerald-500/20 cursor-pointer`}
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar Série
                </button>

                <span className="text-[11px] text-slate-500">
                  Descanso: {exSessao.descansoPadraoSegundos}s
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating / Bottom Action to Add Exercise */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-4">
        <button
          onClick={() => setModalAddExercicio(true)}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm rounded-xl border border-slate-700 shadow-xl transition-transform active:scale-95"
        >
          <Plus className="w-4 h-4 text-emerald-400" /> Adicionar Exercício à Sessão
        </button>

        <button
          onClick={() => setModalFinalizar(true)}
          disabled={isFinalizing}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 disabled:opacity-50 text-slate-950 font-black text-sm rounded-xl shadow-xl shadow-emerald-500/20 transition-transform active:scale-95"
        >
          <CheckCircle2 className="w-4 h-4" /> Concluir Sessão de Treino
        </button>
      </div>
        </>
      )}

      {/* Modal: Select Exercise from Catalog */}
      {modalAddExercicio && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Adicionar Exercício ao Treino</h3>
                <p className="text-xs text-slate-400">Selecione da biblioteca de {catalogoExercicios.length} exercícios</p>
              </div>
              <button
                onClick={() => setModalAddExercicio(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Muscle Filters */}
            <div className="p-4 border-b border-slate-800 space-y-3 bg-slate-950/40">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar exercício por nome..."
                  value={buscaExercicio}
                  onChange={e => setBuscaExercicio(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Muscle Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                {gruposMusculares.map(grupo => (
                  <button
                    key={grupo}
                    onClick={() => setFiltroGrupo(grupo)}
                    className={`px-3 py-1 rounded-full font-medium whitespace-nowrap transition-colors ${
                      filtroGrupo === grupo
                        ? 'bg-emerald-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {grupo}
                  </button>
                ))}
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2 divide-y divide-slate-800/40">
              {exerciciosFiltrados.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-sm">
                  Nenhum exercício encontrado com este filtro.
                </div>
              ) : (
                exerciciosFiltrados.map(ex => (
                  <div
                    key={ex.id}
                    className="pt-2 first:pt-0 flex items-center justify-between py-2 px-2 rounded-xl hover:bg-slate-800/50 transition-colors cursor-pointer group"
                    onClick={() => {
                      adicionarExercicioSessao(ex.id);
                      setModalAddExercicio(false);
                      setBuscaExercicio('');
                    }}
                  >
                    <div>
                      <h4 className="font-bold text-white text-sm group-hover:text-emerald-400 transition-colors">
                        {ex.nome}
                      </h4>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                        <span className="text-emerald-400">{ex.grupoMuscular}</span>
                        <span>&bull;</span>
                        <span>{ex.equipamento}</span>
                        <span>&bull;</span>
                        <span className="text-slate-500">{ex.dificuldade}</span>
                      </div>
                    </div>
                    <button className="flex items-center gap-1 text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-lg group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
                      <Plus className="w-3.5 h-3.5" /> Adicionar
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Finish Workout */}
      {modalFinalizar && !resultadoFinal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md max-h-[92dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl text-center space-y-4 my-auto">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-xl font-black text-white">Finalizar Treino?</h3>
              <p className="text-slate-400 text-sm mt-1">
                Todas as séries marcadas serão contabilizadas no histórico de sobrecarga progressiva e XP.
              </p>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-left space-y-2 text-sm font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Duração:</span>
                <span className="text-white font-bold">{formatarTempo(segundosDecorridos)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Séries Concluídas:</span>
                <span className="text-emerald-400 font-bold">{totalSeriesConcluidas}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tonelagem (Volume):</span>
                <span className="text-indigo-400 font-bold">{volumeAcumulado.toLocaleString()} kg</span>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-2">
              <button
                onClick={() => setModalFinalizar(false)}
                disabled={isFinalizing}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 font-semibold rounded-xl text-sm transition-colors"
              >
                Continuar Treinando
              </button>
              <button
                onClick={handleConfirmarFinalizar}
                disabled={isFinalizing}
                className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 font-black rounded-xl text-sm shadow-lg shadow-emerald-500/20 transition-transform active:scale-95"
              >
                {isFinalizing ? 'Finalizando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Workout Summary & Rewards celebration */}
      {resultadoFinal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto animate-in zoom-in-95">
          <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl w-full max-w-xl max-h-[92dvh] overflow-y-auto p-5 sm:p-8 shadow-2xl relative space-y-5 text-center my-auto">
            {/* Background sparkle */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center mx-auto text-slate-950 shadow-xl shadow-emerald-500/30">
              <Sparkles className="w-8 h-8" />
            </div>

            <div>
              <span className="text-xs uppercase font-bold tracking-widest text-emerald-400 block mb-1">
                Sessão Registrada com Sucesso!
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                Treino Concluído!
              </h2>
            </div>

            {/* PRs achieved alert */}
            {resultadoFinal.prs.length > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 text-left">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm mb-2">
                  <Award className="w-5 h-5" /> Novos Recordes Pessoais (PRs) Batidos!
                </div>
                <ul className="space-y-1 text-xs text-amber-200 font-mono">
                  {resultadoFinal.prs.map((pr, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      {pr}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Metrics cards */}
            <div className="grid grid-cols-2 gap-3 text-left">
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 uppercase font-semibold">Volume Total</span>
                <p className="text-xl font-mono font-bold text-white mt-1">
                  {resultadoFinal.volumeTotal.toLocaleString()} <span className="text-xs text-slate-400">kg</span>
                </p>
              </div>
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 uppercase font-semibold">Séries Concluídas</span>
                <p className="text-xl font-mono font-bold text-emerald-400 mt-1">
                  {resultadoFinal.totalSets} <span className="text-xs text-slate-400">séries ({resultadoFinal.totalReps} reps)</span>
                </p>
              </div>
            </div>

            {/* Hunter Mode bonus badge */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2 text-amber-400">
                <Zap className="w-4 h-4" />
                <span>Recompensa de Caçador:</span>
              </div>
              <span className="font-bold text-amber-300">+{resultadoFinal.xpGanho} XP & Atributos</span>
            </div>

            {/* Probability-based Shadow Quest Roll Result */}
            {resultadoFinal.shadowRollResult && (
              <div
                className={`rounded-2xl border p-3.5 text-left space-y-1.5 ${
                  resultadoFinal.shadowRollResult.triggered
                    ? 'bg-purple-500/15 border-purple-400/50 text-purple-100'
                    : 'bg-slate-950/80 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-orbitron font-bold">
                  <span className="flex items-center gap-1.5 text-purple-300">
                    <Ghost className="w-4 h-4 shrink-0" />
                    Rolagem de Shadow Extraction
                  </span>
                  <span className="font-mono text-[11px] tabular-nums">
                    {resultadoFinal.shadowRollResult.chancePct}% chance &bull; rolagem {resultadoFinal.shadowRollResult.rollValue.toFixed(1)}%
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  {resultadoFinal.shadowRollResult.triggered
                    ? `Portal aberto! "${resultadoFinal.shadowQuestGerada?.soldierNomeSugerido || 'Shadow Quest'}" disponível no Painel do Caçador para decodificação Cyber-Log.`
                    : 'A sombra se dissipou ao término deste treino. Novas sessões aumentam sua probabilidade de extração.'}
                </p>
                {resultadoFinal.shadowRollResult.triggered && (
                  <button
                    type="button"
                    onClick={() => {
                      setResultadoFinal(null);
                      setSessionExtractionChallenge(null);
                      setModalFinalizar(false);
                      navigate('/');
                    }}
                    className="mt-1 px-3 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-slate-950 font-orbitron font-black text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Abrir Shadow Quests no Painel</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* End-of-Workout Shadow Extraction for High-Volume Sessions */}
            {sessionExtractionChallenge && (
              <div className="space-y-2 text-left">
                <div className="flex items-center justify-between text-[11px] font-orbitron uppercase tracking-wider text-purple-300">
                  <span>Treino de Alto Volume (&ge; {HIGH_VOLUME_WORKOUT_THRESHOLD_KG.toLocaleString('pt-BR')} kg) Detectado</span>
                </div>
                <ShadowExtraction
                  challenge={sessionExtractionChallenge}
                  variant="inline"
                />
              </div>
            )}

            {/* Inspect Hunter Rank & XP Notification button */}
            {resultadoFinal.recompensa && (
              <button
                onClick={() => {
                  abrirNotificacaoHunter(resultadoFinal.recompensa);
                }}
                className="w-full py-2.5 bg-gradient-to-r from-amber-500/20 via-purple-500/20 to-blue-500/20 hover:from-amber-500/30 hover:to-purple-500/30 text-amber-300 border border-amber-500/30 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm active:scale-98"
              >
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Visualizar Notificação de Caçador (XP & Rank)</span>
              </button>
            )}

            <button
              onClick={() => {
                setResultadoFinal(null);
                setSessionExtractionChallenge(null);
                setModalFinalizar(false);
                if (onFechar) onFechar();
              }}
              className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm rounded-xl shadow-xl shadow-emerald-500/20 transition-transform active:scale-95"
            >
              Continuar para o Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Modal: Rapid-Fire Cyber-Log Shadow Extraction on High-Volume Set */}
      {cyberLogModal && (
        <ShadowExtraction
          challenge={cyberLogModal}
          variant="modal"
          onClose={() => setCyberLogModal(null)}
        />
      )}
    </div>
  );
};
