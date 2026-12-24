import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Swords,
  Ghost,
  Zap,
  Clock,
  Dumbbell,
  Trophy,
  Play,
  XCircle,
  TrendingUp,
  ArrowRight,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Pause,
  RotateCcw,
  X,
  Gem,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useJogador } from '../context/JogadorContext';
import { SHADOW_GHOSTS, criarGhostProprioMelhorSessao } from '../data/shadowGhosts';
import { ShadowGhost } from '../types';
import {
  LeaderboardEntrada,
  calcularResumoSemanalSessoes,
  calcularVolumeGhostNoTempo,
  construirLeaderboardSemanal,
  gerarSerieComparativaDuelo,
} from '../utils/duelLogic';
import { DuelLeaderboard } from './DuelLeaderboard';
import { PvpArenaPanel } from './PvpArenaPanel';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

const RANK_COLORS: Record<string, string> = {
  E: '#94a3b8',
  D: '#38bdf8',
  C: '#a855f7',
  B: '#ec4899',
  A: '#f97316',
  S: '#f59e0b',
};

export const RankDuelsView: React.FC = () => {
  const layout = useResponsiveLayout();
  const navigate = useNavigate();
  const {
    nome,
    nivel,
    rank,
    corRank,
    sessoesHistorico,
    sessaoAtiva,
    dueloAtivo,
    duelosHistorico,
    cristaisSombra,
    pvpDuelosHistorico,
    iniciarDueloRank,
    cancelarDueloRank,
    rotinas,
  } = useJogador();

  const [arenaModo, setArenaModo] = useState<'pvp' | 'ghosts'>(() =>
    dueloAtivo ? 'ghosts' : 'pvp'
  );
  const [rotinaSelecionadaId, setRotinaSelecionadaId] = useState<string>('');
  const [segundosDecorridos, setSegundosDecorridos] = useState(0);
  const comparisonRef = React.useRef<HTMLDivElement | null>(null);

  // Visual Comparison Overlay state (opened via 'Desafiar Fantasma')
  const [overlayComparison, setOverlayComparison] = useState<{
    ghost: ShadowGhost;
    entry: LeaderboardEntrada;
  } | null>(null);
  const [simSeconds, setSimSeconds] = useState(0);
  const [simRunning, setSimRunning] = useState(true);

  // Live ticker when a duel or active session is running
  useEffect(() => {
    if (!dueloAtivo) {
      setSegundosDecorridos(0);
      return;
    }
    const inicioMs = new Date(sessaoAtiva?.dataInicio || dueloAtivo.dataInicio).getTime();
    const update = () => {
      setSegundosDecorridos(Math.max(0, Math.floor((Date.now() - inicioMs) / 1000)));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [dueloAtivo, sessaoAtiva?.dataInicio]);

  // Simulated real-time pace ticker for Visual Comparison Overlay when no live workout is active
  useEffect(() => {
    if (!overlayComparison) return;
    if (!simRunning) return;
    const maxSecs = Math.max(60, overlayComparison.ghost.duracaoAlvoSegundos);
    const interval = window.setInterval(() => {
      setSimSeconds(prev => (prev + 15 <= maxSecs ? prev + 15 : maxSecs));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [overlayComparison, simRunning]);

  useEffect(() => {
    if (!overlayComparison) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOverlayComparison(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlayComparison]);

  const ghostsDisponiveis = useMemo(() => {
    const selfGhost = criarGhostProprioMelhorSessao(sessoesHistorico, nivel);
    return selfGhost ? [selfGhost, ...SHADOW_GHOSTS] : SHADOW_GHOSTS;
  }, [sessoesHistorico, nivel]);

  // Live user volume from active session
  const volumeUsuarioLive = useMemo(() => {
    if (!sessaoAtiva) return 0;
    return sessaoAtiva.exercicios.reduce(
      (acc, ex) =>
        acc +
        ex.series.reduce(
          (sAcc, s) => sAcc + (s.concluida ? (s.cargaKg || 0) * (s.repeticoes || 0) : 0),
          0
        ),
      0
    );
  }, [sessaoAtiva]);

  const ghostLiveVolume = dueloAtivo
    ? calcularVolumeGhostNoTempo(dueloAtivo.ghost, segundosDecorridos)
    : 0;
  const diferencaPace = Math.round(volumeUsuarioLive - ghostLiveVolume);

  const serieComparativa = useMemo(() => {
    if (!dueloAtivo) return [];
    return gerarSerieComparativaDuelo(dueloAtivo.ghost, volumeUsuarioLive, segundosDecorridos);
  }, [dueloAtivo, volumeUsuarioLive, segundosDecorridos]);

  const vitoriasTotais = (duelosHistorico || []).filter(d => d.vitoria).length;
  const totalDuelos = (duelosHistorico || []).length;

  const melhorVolumeUsuario = useMemo(() => {
    const vols = sessoesHistorico.map(s => s.volumeTotalKg || 0);
    return vols.length > 0 ? Math.max(...vols) : 0;
  }, [sessoesHistorico]);

  const volumeComparacaoAtual = sessaoAtiva ? volumeUsuarioLive : melhorVolumeUsuario;
  const tempoComparacaoAtual = sessaoAtiva
    ? segundosDecorridos
    : dueloAtivo?.ghost.duracaoAlvoSegundos || 0;

  const serieComparativaVisual = useMemo(() => {
    if (!dueloAtivo) return [];
    return gerarSerieComparativaDuelo(
      dueloAtivo.ghost,
      volumeComparacaoAtual,
      tempoComparacaoAtual
    );
  }, [dueloAtivo, volumeComparacaoAtual, tempoComparacaoAtual]);

  const resumoSemana = useMemo(
    () => calcularResumoSemanalSessoes(sessoesHistorico, sessaoAtiva),
    [sessoesHistorico, sessaoAtiva]
  );

  const rankingSemanal = useMemo(() => {
    const rankTyped = (['E', 'D', 'C', 'B', 'A', 'S'].includes(rank) ? rank : 'E') as
      | 'E'
      | 'D'
      | 'C'
      | 'B'
      | 'A'
      | 'S';
    return construirLeaderboardSemanal({
      sessoesHistorico,
      sessaoAtiva,
      nivelUsuario: nivel,
      nomeUsuario: nome,
      rankUsuario: rankTyped,
    });
  }, [sessoesHistorico, sessaoAtiva, nivel, nome, rank]);

  const handleDesafiarGhost = (ghost: ShadowGhost) => {
    setOverlayComparison(null);
    iniciarDueloRank(ghost, rotinaSelecionadaId || ghost.rotinaSugeridaId);
    navigate('/treinos');
  };

  const handleDesafiarDaLeaderboard = (ghost: ShadowGhost, entry: LeaderboardEntrada) => {
    setOverlayComparison({ ghost, entry });
    setSimSeconds(Math.round(ghost.duracaoAlvoSegundos * 0.35));
    setSimRunning(true);
  };

  const handleAbrirComparativoGhost = (ghost: ShadowGhost) => {
    const entryMatch =
      rankingSemanal.find(e => e.ghostRef?.id === ghost.id || e.id === ghost.id) || {
        id: ghost.id,
        codinome: ghost.codinome,
        rank: ghost.rank,
        nivel: ghost.nivel,
        isUsuario: false,
        sessoesSemana: 3,
        volumeSemanalKg: Math.round(ghost.volumeAlvoKg * 2.7),
        seriesSemana: ghost.seriesAlvo * 3,
        repsSemana: ghost.seriesAlvo * 27,
        mediaVolumeSessaoKg: Math.round(ghost.volumeAlvoKg * 0.9),
        melhorSessaoKg: ghost.volumeAlvoKg,
        melhorSessaoNome: ghost.especialidade,
        ghostRef: ghost,
      };
    setOverlayComparison({ ghost, entry: entryMatch });
    setSimSeconds(Math.round(ghost.duracaoAlvoSegundos * 0.35));
    setSimRunning(true);
  };

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      data-responsive-density={layout.density}
      className={layout.spacing.pageStack}
    >
      {/* Arena Header */}
      <div className={`bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border border-purple-500/30 rounded-2xl ${layout.spacing.cardPadding} shadow-2xl relative overflow-hidden`}>
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className={`relative z-10 flex flex-col lg:flex-row lg:items-center justify-between ${layout.spacing.sectionGap}`}>
          <div>
            <div className={`flex items-center gap-2 text-purple-400 ${layout.typography.microLabel} font-orbitron tracking-widest uppercase mb-1`}>
              <Swords className="w-4 h-4 shrink-0" />{' '}
              {arenaModo === 'pvp'
                ? 'ARENA PVP SIMULADA • MONSTROS & CAÇADORES'
                : 'RANK DUELS ARENA • SHADOW GHOSTS'}
            </div>
            <h1 className={`${layout.typography.heroTitle} font-orbitron font-black text-white tracking-wide`}>
              {arenaModo === 'pvp' ? 'DUELOS DE RANK PVP' : 'DUELOS DE RANK POR VOLUME'}
            </h1>
            <p className={`text-slate-400 ${layout.typography.bodyText} mt-1 max-w-2xl`}>
              {arenaModo === 'pvp'
                ? 'Desafie monstros e caçadores rivais em combate tático simulado para acelerar sua subida de divisão e conquistar Cristais de Sombra.'
                : 'Enfrente fantasmas de performance anonimizados de outros atletas em treinos de volume. Acompanhe a curva de carga do adversário em tempo real e conquiste XP extra ao superá-lo.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full lg:w-auto shrink-0">
            <div className="bg-slate-950/90 border border-slate-800 px-2 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-center">
              <span className="text-[9px] sm:text-[10px] font-orbitron text-slate-400 uppercase block">Seu Rank</span>
              <span className="text-xs sm:text-lg font-black font-orbitron" style={{ color: corRank }}>
                {rank} · LVL {nivel}
              </span>
            </div>
            {arenaModo === 'pvp' ? (
              <>
                <div className="bg-slate-950/90 border border-slate-800 px-2 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-center">
                  <span className="text-[9px] sm:text-[10px] font-orbitron text-slate-400 uppercase block">Vitórias PvP</span>
                  <span className="text-xs sm:text-lg font-black font-orbitron text-emerald-400 tabular-nums">
                    {(pvpDuelosHistorico || []).filter(d => d.vitoria).length}/
                    {(pvpDuelosHistorico || []).length}
                  </span>
                </div>
                <div className="bg-slate-950/90 border border-purple-500/30 px-2 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-center">
                  <span className="text-[9px] sm:text-[10px] font-orbitron text-purple-300 uppercase block">Cristais</span>
                  <span className="text-xs sm:text-lg font-black font-orbitron text-purple-300 tabular-nums inline-flex items-center justify-center gap-1">
                    <Gem className="w-3.5 h-3.5 text-purple-400" />
                    {(cristaisSombra || 0).toLocaleString('pt-BR')}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="bg-slate-950/90 border border-slate-800 px-2 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-center">
                  <span className="text-[9px] sm:text-[10px] font-orbitron text-slate-400 uppercase block">Vitórias</span>
                  <span className="text-xs sm:text-lg font-black font-orbitron text-emerald-400 tabular-nums">
                    {vitoriasTotais}/{totalDuelos}
                  </span>
                </div>
                <div className="bg-slate-950/90 border border-slate-800 px-2 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-center">
                  <span className="text-[9px] sm:text-[10px] font-orbitron text-slate-400 uppercase block">Recorde Vol</span>
                  <span className="text-xs sm:text-lg font-black font-orbitron text-amber-400 tabular-nums">
                    {melhorVolumeUsuario.toLocaleString('pt-BR')} kg
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Arena Mode Switcher */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setArenaModo('pvp')}
          className={`${layout.spacing.touchTarget} px-4 py-2.5 rounded-xl font-orbitron font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
            arenaModo === 'pvp'
              ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 shadow-lg shadow-amber-500/20'
              : 'text-slate-300 hover:bg-slate-800/80'
          }`}
        >
          <Swords className="w-4 h-4 shrink-0" />
          <span>Arena PvP Simulada (Monstros &amp; Caçadores)</span>
        </button>
        <button
          type="button"
          onClick={() => setArenaModo('ghosts')}
          className={`${layout.spacing.touchTarget} px-4 py-2.5 rounded-xl font-orbitron font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
            arenaModo === 'ghosts'
              ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg shadow-purple-500/20'
              : 'text-slate-300 hover:bg-slate-800/80'
          }`}
        >
          <Ghost className="w-4 h-4 shrink-0" />
          <span>Duelos de Volume (Shadow Ghosts)</span>
          {dueloAtivo && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-400/20 text-emerald-300 text-[10px]">
              ATIVO
            </span>
          )}
        </button>
      </div>

      {arenaModo === 'pvp' ? (
        <PvpArenaPanel />
      ) : (
        <>
      {/* Live Active Duel & Visual Performance Comparison Panel */}
      {dueloAtivo && (
        <div
          ref={comparisonRef}
          className="bg-slate-900 border-2 border-purple-500/60 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-purple-500/20 border border-purple-400/50 flex items-center justify-center text-purple-300">
                <Ghost className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-orbitron font-bold uppercase tracking-wider text-purple-300 block">
                  {sessaoAtiva
                    ? 'Duelo em Andamento · Tempo Real'
                    : 'Comparativo Visual · Seu Melhor Registro vs Melhor Registro do Fantasma'}
                </span>
                <h2 className="text-lg sm:text-xl font-orbitron font-black text-white">
                  Você vs {dueloAtivo.ghost.codinome} (Rank {dueloAtivo.ghost.rank})
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => {
                  if (!sessaoAtiva) {
                    iniciarDueloRank(
                      dueloAtivo.ghost,
                      rotinaSelecionadaId || dueloAtivo.ghost.rotinaSugeridaId
                    );
                  }
                  navigate('/treinos');
                }}
                className="flex-1 sm:flex-none justify-center px-4 py-2.5 sm:py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-orbitron font-black text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Dumbbell className="w-4 h-4 shrink-0" />
                {sessaoAtiva ? 'Ir para Treino Live' : 'Iniciar Treino Live no Duelo'}
              </button>
              <button
                onClick={cancelarDueloRank}
                className="px-3 py-2.5 sm:py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 font-orbitron font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-4 h-4" /> Encerrar
              </button>
            </div>
          </div>

          {/* Real-time / Best Record Head-to-Head Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-3.5">
              <span className="text-[10px] font-orbitron text-slate-400 uppercase block">
                {sessaoAtiva ? 'Seu Volume Atual' : 'Seu Melhor Registro'}
              </span>
              <span className="text-xl font-black font-mono tabular-nums text-emerald-400">
                {Math.round(volumeComparacaoAtual).toLocaleString('pt-BR')} kg
              </span>
            </div>
            <div className="bg-slate-950 border border-purple-500/30 rounded-xl p-3.5">
              <span className="text-[10px] font-orbitron text-slate-400 uppercase block">
                {sessaoAtiva
                  ? `Ritmo Ghost (${formatDuration(segundosDecorridos)})`
                  : 'Melhor Registro Ghost'}
              </span>
              <span className="text-xl font-black font-mono tabular-nums text-purple-300">
                {(sessaoAtiva ? ghostLiveVolume : dueloAtivo.ghost.volumeAlvoKg).toLocaleString(
                  'pt-BR'
                )}{' '}
                kg
              </span>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] font-orbitron text-slate-400 uppercase block">
                {sessaoAtiva ? 'Diferença em Tempo Real' : 'Diferença entre Recordes'}
              </span>
              {(() => {
                const diff = sessaoAtiva
                  ? diferencaPace
                  : Math.round(melhorVolumeUsuario - dueloAtivo.ghost.volumeAlvoKg);
                return (
                  <span
                    className={`text-xl font-black font-mono tabular-nums ${
                      diff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {diff >= 0 ? '+' : ''}
                    {diff.toLocaleString('pt-BR')} kg
                  </span>
                );
              })()}
            </div>
            <div className="bg-slate-950 border border-amber-500/30 rounded-xl p-3.5">
              <span className="text-[10px] font-orbitron text-slate-400 uppercase block">
                Meta Final &amp; Bônus
              </span>
              <span className="text-xl font-black font-mono tabular-nums text-amber-400">
                {dueloAtivo.ghost.volumeAlvoKg.toLocaleString('pt-BR')} kg
              </span>
              <span className="text-[11px] font-mono text-amber-300/80 block">
                +{dueloAtivo.ghost.xpBonusVitoria} XP na vitória
              </span>
            </div>
          </div>

          {/* Live Comparison Chart */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-orbitron text-slate-300 font-bold flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-purple-400" />
                Curva de Volume Acumulado:{' '}
                {sessaoAtiva ? 'Você (Live)' : 'Seu Melhor Treino'} vs {dueloAtivo.ghost.codinome}
              </span>
              <div className="flex items-center gap-4 text-[11px] font-mono">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <span className="w-2.5 h-1 rounded-full bg-emerald-400" /> Você
                </span>
                <span className="flex items-center gap-1.5 text-purple-400">
                  <span className="w-2.5 h-1 rounded-full bg-purple-400" /> Shadow Ghost
                </span>
              </div>
            </div>
            <div className="w-full h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={sessaoAtiva ? serieComparativa : serieComparativaVisual}
                  margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="duelGhostGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="duelUserGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="minuto" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#020617',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="ghostKg"
                    name="Shadow Ghost (kg)"
                    stroke="#a855f7"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    fill="url(#duelGhostGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="usuarioKg"
                    name="Seu Volume (kg)"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    connectNulls
                    fill="url(#duelUserGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Weekly Duel Leaderboard consuming session history */}
      <DuelLeaderboard
        onDesafiarFantasma={(ghost, entry) => handleDesafiarDaLeaderboard(ghost, entry)}
        ghostEmComparacaoId={overlayComparison?.ghost.id || dueloAtivo?.ghostId || null}
      />

      {/* Optional Routine Selector Before Launching Duel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-orbitron font-bold text-slate-200 block">
            Rotina para o Duelo (Opcional)
          </span>
          <span className="text-xs text-slate-400">
            Por padrão, cada Shadow Ghost sugere a rotina ideal para o confronto de volume.
          </span>
        </div>
        <select
          value={rotinaSelecionadaId}
          onChange={e => setRotinaSelecionadaId(e.target.value)}
          aria-label="Selecionar rotina para duelo"
          className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-orbitron text-slate-200 focus:outline-none focus:border-purple-400"
        >
          <option value="">Usar Rotina Sugerida do Ghost</option>
          {rotinas.map(r => (
            <option key={r.id} value={r.id}>
              {r.nome}
            </option>
          ))}
        </select>
      </div>

      {/* Shadow Ghosts Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-orbitron text-slate-400 uppercase tracking-wider flex items-center gap-2">
          <Ghost className="w-4 h-4 text-purple-400" /> Shadow Ghosts Anonimizados Disponíveis
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ghostsDisponiveis.map(ghost => {
            const rColor = RANK_COLORS[ghost.rank] || '#94a3b8';
            const emDueloComEste = dueloAtivo?.ghostId === ghost.id;
            const vitoriasContraEste = (duelosHistorico || []).filter(
              d => d.ghostId === ghost.id && d.vitoria
            ).length;

            return (
              <div
                key={ghost.id}
                className={`bg-slate-900 border rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all ${
                  emDueloComEste
                    ? 'border-purple-400 shadow-lg shadow-purple-500/15'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center font-orbitron font-black text-lg border"
                        style={{
                          backgroundColor: `${rColor}18`,
                          borderColor: `${rColor}70`,
                          color: rColor,
                        }}
                      >
                        {ghost.rank}
                      </div>
                      <div>
                        <h3 className="font-orbitron font-bold text-white text-base">
                          {ghost.codinome}
                        </h3>
                        <span className="text-[11px] font-mono text-slate-400 block">
                          LVL {ghost.nivel} · {ghost.hashAnonimo}
                        </span>
                      </div>
                    </div>

                    {vitoriasContraEste > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-orbitron font-bold">
                        <Trophy className="w-3 h-3" /> {vitoriasContraEste}x
                      </span>
                    )}
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Shield className="w-3.5 h-3.5 text-purple-400" /> Especialidade
                      </span>
                      <span className="font-semibold text-slate-200 truncate max-w-[165px]">
                        {ghost.especialidade}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Dumbbell className="w-3.5 h-3.5 text-emerald-400" /> Meta de Volume
                      </span>
                      <span className="font-mono font-bold text-emerald-400 tabular-nums">
                        {ghost.volumeAlvoKg.toLocaleString('pt-BR')} kg
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" /> Ritmo / Séries
                      </span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {Math.round(ghost.duracaoAlvoSegundos / 60)} min · {ghost.seriesAlvo} séries
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">{ghost.notaDesempenho}</p>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3">
                  <div className="text-xs font-mono">
                    <span className="text-slate-500 block text-[10px]">VITÓRIA</span>
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" /> +{ghost.xpBonusVitoria} XP
                    </span>
                  </div>

                  {emDueloComEste ? (
                    <button
                      onClick={() => navigate('/treinos')}
                      className={`${layout.spacing.touchTarget} px-4 py-2 bg-purple-500 hover:bg-purple-400 text-slate-950 font-orbitron font-black text-xs rounded-xl flex items-center gap-1.5 cursor-pointer`}
                    >
                      Duelo Ativo <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAbrirComparativoGhost(ghost)}
                      className={`${layout.spacing.touchTarget} px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-orbitron font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-lg shadow-purple-500/20 transition-all cursor-pointer`}
                    >
                      <Swords className="w-3.5 h-3.5" /> Challenge Shadow Ghost
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Past Duels Log */}
      {duelosHistorico && duelosHistorico.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-sm font-orbitron text-slate-300 font-bold uppercase tracking-wider flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" /> Histórico de Duelos de Rank
          </h3>
          <div className="space-y-2.5">
            {duelosHistorico.slice(0, 8).map(item => (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  item.vitoria
                    ? 'bg-emerald-500/5 border-emerald-500/30'
                    : 'bg-rose-500/5 border-rose-500/25'
                }`}
              >
                <div className="flex items-center gap-3">
                  {item.vitoria ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                  <div>
                    <span className="font-orbitron font-bold text-sm text-white block">
                      {item.vitoria ? 'VITÓRIA' : 'DERROTA'} vs {item.ghostCodinome} (Rank {item.ghostRank})
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      Seu volume: {item.volumeUsuarioKg.toLocaleString('pt-BR')} kg · Meta:{' '}
                      {item.volumeGhostKg.toLocaleString('pt-BR')} kg (
                      {item.diferencaKg >= 0 ? '+' : ''}
                      {item.diferencaKg.toLocaleString('pt-BR')} kg)
                    </span>
                  </div>
                </div>
                <div className="text-right font-mono text-xs">
                  {item.xpBonusGanho > 0 ? (
                    <span className="text-amber-400 font-bold">+{item.xpBonusGanho} XP Bônus</span>
                  ) : (
                    <span className="text-slate-500">Sem bônus de duelo</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Real-Time Comparison Overlay (Desafiar Fantasma) */}
      {overlayComparison && (() => {
        const { ghost, entry } = overlayComparison;
        const duracaoAlvo = Math.max(60, ghost.duracaoAlvoSegundos);
        const elapsedLive = sessaoAtiva ? segundosDecorridos : simSeconds;
        const progressRatio = Math.min(1, elapsedLive / duracaoAlvo);

        const completedSetsLive = sessaoAtiva
          ? sessaoAtiva.exercicios.reduce(
              (acc, ex) => acc + ex.series.filter(s => s.concluida).length,
              0
            )
          : Math.round((ghost.seriesAlvo || 16) * progressRatio);

        const completedRepsLive = sessaoAtiva
          ? sessaoAtiva.exercicios.reduce(
              (acc, ex) =>
                acc +
                ex.series.reduce((rAcc, s) => rAcc + (s.concluida ? s.repeticoes || 0 : 0), 0),
              0
            )
          : Math.round((ghost.seriesAlvo || 16) * 9 * progressRatio);

        const challengerBaseBest =
          melhorVolumeUsuario > 0
            ? melhorVolumeUsuario
            : resumoSemana.mediaVolumeSessaoKg > 0
            ? resumoSemana.mediaVolumeSessaoKg
            : Math.round(ghost.volumeAlvoKg * 0.92);
        const challengerLiveVolume = sessaoAtiva
          ? Math.round(volumeUsuarioLive)
          : Math.round(challengerBaseBest * progressRatio);

        const ghostPaceVolume = calcularVolumeGhostNoTempo(ghost, elapsedLive);
        const deltaLive = challengerLiveVolume - ghostPaceVolume;
        const elapsedMins = Math.max(1 / 6, elapsedLive / 60);
        const challengerPaceKgMin = Math.round(challengerLiveVolume / elapsedMins);
        const ghostPaceKgMin = Math.round(ghostPaceVolume / elapsedMins);
        const weeklyDelta = resumoSemana.volumeSemanalKg - entry.volumeSemanalKg;
        const overlaySeries = gerarSerieComparativaDuelo(ghost, challengerLiveVolume, elapsedLive);

        const checkpointAtivo = [...ghost.checkpoints]
          .sort((a, b) => a.progressoTempo - b.progressoTempo)
          .reduce(
            (atual, cp) => (progressRatio >= cp.progressoTempo ? cp : atual),
            ghost.checkpoints[0]
          );

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ghost-overlay-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto"
            onClick={() => setOverlayComparison(null)}
          >
            <div
              className={`bg-slate-950 border-2 border-purple-500/60 rounded-3xl w-full max-w-3xl max-h-[92dvh] overflow-y-auto ${layout.spacing.modalPadding} shadow-[0_0_60px_rgba(168,85,247,0.35)] space-y-4 sm:space-y-5 my-auto`}
              onClick={e => e.stopPropagation()}
            >
              {/* Overlay Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-purple-500/20 border border-purple-400/50 flex items-center justify-center text-purple-300 shrink-0">
                    <Swords className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-orbitron font-bold uppercase tracking-widest text-purple-400 block">
                      OVERLAY DE COMPARAÇÃO EM TEMPO REAL
                    </span>
                    <h2
                      id="ghost-overlay-title"
                      className="text-base sm:text-xl font-orbitron font-black text-white"
                    >
                      Você vs {entry.codinome} (Rank {ghost.rank})
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {!sessaoAtiva && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSimRunning(r => !r)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-orbitron font-bold text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {simRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        {simRunning ? 'Pausar Ritmo' : 'Simular Ritmo'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSimSeconds(0);
                          setSimRunning(true);
                        }}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                        aria-label="Reiniciar simulação"
                        title="Reiniciar simulação"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setOverlayComparison(null)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                    aria-label="Fechar overlay de comparação"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Interactive Timeline Scrubber & Checkpoint Phase Indicator */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3 sm:p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-purple-300 font-bold">
                    Fase do Fantasma: {checkpointAtivo?.label || 'Em progresso'} (
                    {Math.round(progressRatio * 100)}%)
                  </span>
                  <span className="text-slate-300 tabular-nums">
                    {formatDuration(elapsedLive)} / {formatDuration(duracaoAlvo)}
                  </span>
                </div>
                {!sessaoAtiva && (
                  <input
                    type="range"
                    min={0}
                    max={duracaoAlvo}
                    step={15}
                    value={simSeconds}
                    aria-label="Linha do tempo de comparação do duelo"
                    onChange={e => {
                      setSimRunning(false);
                      setSimSeconds(Number(e.target.value));
                    }}
                    className="w-full accent-purple-500 cursor-pointer"
                  />
                )}
              </div>

              {/* Side-by-side Real-Time Challenger vs Historical Ghost */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                {/* Challenger Real-Time Card */}
                <div className="bg-emerald-500/5 border border-emerald-500/35 rounded-2xl p-3.5 sm:p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-orbitron font-bold uppercase text-emerald-400">
                      {sessaoAtiva ? 'Você · Sessão ao Vivo' : 'Você · Desempenho Atual'}
                    </span>
                    <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
                      {challengerPaceKgMin} kg/min
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5">
                      <span className="text-[10px] text-slate-400 block uppercase">Volume Atual</span>
                      <span className="text-base sm:text-lg font-black text-emerald-400 tabular-nums">
                        {challengerLiveVolume.toLocaleString('pt-BR')} kg
                      </span>
                    </div>
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5">
                      <span className="text-[10px] text-slate-400 block uppercase">Séries · Reps</span>
                      <span className="text-base sm:text-lg font-black text-white tabular-nums">
                        {completedSetsLive}s · {completedRepsLive}r
                      </span>
                    </div>
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5">
                      <span className="text-[10px] text-slate-400 block uppercase">Seu Semanal</span>
                      <span className="text-sm font-black text-cyan-300 tabular-nums">
                        {resumoSemana.volumeSemanalKg.toLocaleString('pt-BR')} kg
                      </span>
                    </div>
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5">
                      <span className="text-[10px] text-slate-400 block uppercase">Delta Agora</span>
                      <span
                        className={`text-sm font-black tabular-nums ${
                          deltaLive >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {deltaLive >= 0 ? '+' : ''}
                        {deltaLive.toLocaleString('pt-BR')} kg
                      </span>
                    </div>
                  </div>
                </div>

                {/* Historical Ghost Card */}
                <div className="bg-purple-500/5 border border-purple-500/35 rounded-2xl p-3.5 sm:p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-orbitron font-bold uppercase text-purple-300 flex items-center gap-1.5">
                      <Ghost className="w-3.5 h-3.5" /> Fantasma · Sessão Histórica
                    </span>
                    <span className="text-[11px] font-mono text-purple-300 tabular-nums">
                      {ghostPaceKgMin} kg/min
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5">
                      <span className="text-[10px] text-slate-400 block uppercase">Ritmo / Meta</span>
                      <span className="text-base sm:text-lg font-black text-purple-300 tabular-nums">
                        {ghostPaceVolume.toLocaleString('pt-BR')}{' '}
                        <span className="text-[11px] text-slate-400">
                          / {ghost.volumeAlvoKg.toLocaleString('pt-BR')}
                        </span>
                      </span>
                    </div>
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5">
                      <span className="text-[10px] text-slate-400 block uppercase">Sessão Original</span>
                      <span className="text-base sm:text-lg font-black text-white tabular-nums">
                        {ghost.seriesAlvo} séries
                      </span>
                    </div>
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5">
                      <span className="text-[10px] text-slate-400 block uppercase">Semanal Ghost</span>
                      <span className="text-sm font-black text-purple-200 tabular-nums">
                        {entry.volumeSemanalKg.toLocaleString('pt-BR')} kg
                      </span>
                    </div>
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5">
                      <span className="text-[10px] text-slate-400 block uppercase">Dif. Semanal</span>
                      <span
                        className={`text-sm font-black tabular-nums ${
                          weeklyDelta >= 0 ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {weeklyDelta >= 0 ? '+' : ''}
                        {weeklyDelta.toLocaleString('pt-BR')} kg
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    <strong className="text-slate-200">{ghost.especialidade}:</strong> {ghost.notaDesempenho}
                  </p>
                </div>
              </div>

              {/* Head-to-Head Comparison Area Chart */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-orbitron font-bold text-slate-200 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-purple-400" />
                    Comparativo em Tempo Real vs Curva Histórica do Fantasma
                  </span>
                  <span className="text-[11px] font-mono text-amber-400 font-bold">
                    Bônus Vitória: +{ghost.xpBonusVitoria} XP
                  </span>
                </div>
                <div className="w-full h-44 sm:h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overlaySeries} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="overlayGhostGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#a855f7" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="overlayUserGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="minuto" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#020617',
                          borderColor: '#334155',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="ghostKg"
                        name="Fantasma Histórico (kg)"
                        stroke="#a855f7"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        fill="url(#overlayGhostGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="usuarioKg"
                        name="Seu Volume (kg)"
                        stroke="#10b981"
                        strokeWidth={2.5}
                        connectNulls
                        fill="url(#overlayUserGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setOverlayComparison(null)}
                  className={`w-full sm:w-auto ${layout.spacing.touchTarget} px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-orbitron font-bold text-xs rounded-xl cursor-pointer`}
                >
                  Fechar Comparativo
                </button>
                <button
                  type="button"
                  onClick={() => handleDesafiarGhost(ghost)}
                  className={`w-full sm:w-auto ${layout.spacing.touchTarget} px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-orbitron font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer`}
                >
                  <Dumbbell className="w-4 h-4" />
                  {sessaoAtiva ? 'Ir para Treino Live' : 'Iniciar Duelo ao Vivo no Treino'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
        </>
      )}
    </div>
  );
};
