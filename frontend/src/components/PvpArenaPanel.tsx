import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  FastForward,
  Flame,
  Gem,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import { useJogador } from '../context/JogadorContext';
import { PVP_OPPONENTS } from '../data/pvpOpponents';
import {
  HunterRankLetter,
  PvpOponente,
  PvpOponenteTipo,
  ResultadoPvpSimulado,
} from '../types';
import {
  CRISTAL_CUSTO_INFUSAO,
  RANK_ORDER,
  XP_POR_INFUSAO_CRISTAL,
  calcularPoderCombateJogador,
  calcularSequenciaVitoriasPvp,
  estimarChanceVitoriaPvp,
} from '../utils/pvpDuelLogic';
import { getProximoRankInfo } from './RankBadge';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

const RANK_COLORS: Record<HunterRankLetter, string> = {
  E: '#94a3b8',
  D: '#38bdf8',
  C: '#a855f7',
  B: '#ec4899',
  A: '#f97316',
  S: '#f59e0b',
};

const RANK_FILTERS: Array<'TODOS' | HunterRankLetter> = ['TODOS', 'E', 'D', 'C', 'B', 'A', 'S'];

export const PvpArenaPanel: React.FC = () => {
  const layout = useResponsiveLayout();
  const {
    nome,
    nivel,
    xp,
    xpProximoNivel,
    porcentagemXP,
    rank,
    corRank,
    forca,
    resistencia,
    velocidade,
    disciplina,
    vitalidade,
    hacking,
    bonusPassivoShadowPct,
    shadowSoldiers,
    sessoesHistorico,
    cristaisSombra,
    pvpDuelosHistorico,
    desafiarOponentePvp,
    converterCristaisEmXp,
  } = useJogador();

  const [tipoFiltro, setTipoFiltro] = useState<'todos' | PvpOponenteTipo>('todos');
  const [rankFiltro, setRankFiltro] = useState<'TODOS' | HunterRankLetter>('TODOS');
  const [batalhaAtiva, setBatalhaAtiva] = useState<{
    oponente: PvpOponente;
    resultado: ResultadoPvpSimulado;
  } | null>(null);
  const [turnoVisivelCount, setTurnoVisivelCount] = useState(0);
  const [infusaoFeedback, setInfusaoFeedback] = useState<string | null>(null);

  const rankTyped = (['E', 'D', 'C', 'B', 'A', 'S'].includes(rank) ? rank : 'E') as HunterRankLetter;

  const poderJogador = useMemo(
    () =>
      calcularPoderCombateJogador({
        nivel,
        rank: rankTyped,
        forca,
        resistencia,
        velocidade,
        disciplina,
        vitalidade,
        hacking,
        bonusPassivoShadowPct,
        shadowSoldiersCount: (shadowSoldiers || []).length,
        sessoesHistorico,
      }),
    [
      nivel,
      rankTyped,
      forca,
      resistencia,
      velocidade,
      disciplina,
      vitalidade,
      hacking,
      bonusPassivoShadowPct,
      shadowSoldiers,
      sessoesHistorico,
    ]
  );

  const sequenciaVitorias = useMemo(
    () => calcularSequenciaVitoriasPvp(pvpDuelosHistorico || []),
    [pvpDuelosHistorico]
  );

  const vitoriasPvp = useMemo(
    () => (pvpDuelosHistorico || []).filter(d => d.vitoria).length,
    [pvpDuelosHistorico]
  );

  const proximoRank = useMemo(() => getProximoRankInfo(nivel), [nivel]);

  const oponentesFiltrados = useMemo(
    () =>
      PVP_OPPONENTS.filter(op => {
        if (tipoFiltro !== 'todos' && op.tipo !== tipoFiltro) return false;
        if (rankFiltro !== 'TODOS' && op.rank !== rankFiltro) return false;
        return true;
      }),
    [tipoFiltro, rankFiltro]
  );

  // Progressive turn-by-turn animation when a simulated duel opens
  useEffect(() => {
    if (!batalhaAtiva) return;
    const totalTurnos = batalhaAtiva.resultado.turnos.length;
    if (turnoVisivelCount >= totalTurnos) return;

    const timer = window.setTimeout(() => {
      setTurnoVisivelCount(prev => Math.min(totalTurnos, prev + 1));
    }, 260);
    return () => window.clearTimeout(timer);
  }, [batalhaAtiva, turnoVisivelCount]);

  useEffect(() => {
    if (!batalhaAtiva) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBatalhaAtiva(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [batalhaAtiva]);

  const handleIniciarDueloPvp = (oponente: PvpOponente) => {
    const resultado = desafiarOponentePvp(oponente);
    setBatalhaAtiva({ oponente, resultado });
    setTurnoVisivelCount(resultado.turnos.length > 0 ? 1 : 0);
  };

  const handleUsarInfusaoCristais = () => {
    const res = converterCristaisEmXp(1);
    if (!res.sucesso) {
      setInfusaoFeedback(
        `Você precisa de pelo menos ${CRISTAL_CUSTO_INFUSAO} Cristais de Sombra para infusão.`
      );
      return;
    }
    setInfusaoFeedback(
      res.subiuNivel
        ? `Infusão concluída! +${res.xpGanho} XP e promoção para Nível ${res.nivelNovo}!`
        : `Infusão concluída! +${res.xpGanho} XP aplicados à sua divisão.`
    );
  };

  const replayConcluido =
    !batalhaAtiva || turnoVisivelCount >= batalhaAtiva.resultado.turnos.length;

  const hpAtualReplay = useMemo(() => {
    if (!batalhaAtiva) {
      return { jogador: 100, oponente: 100 };
    }
    const { resultado } = batalhaAtiva;
    if (turnoVisivelCount <= 0 || resultado.turnos.length === 0) {
      return { jogador: resultado.hpMaxJogador, oponente: resultado.hpMaxOponente };
    }
    const ultimoTurno =
      resultado.turnos[Math.min(turnoVisivelCount, resultado.turnos.length) - 1];
    return {
      jogador: ultimoTurno.hpJogadorRestante,
      oponente: ultimoTurno.hpOponenteRestante,
    };
  }, [batalhaAtiva, turnoVisivelCount]);

  return (
    <div className="space-y-5">
      {/* Hunter Combat Power, Division Climb & Shadow Crystals Hub */}
      <div
        className={`bg-slate-900/95 border border-amber-500/30 rounded-2xl ${layout.spacing.cardPadding} space-y-4 shadow-xl`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {/* Combat Power & Streak */}
          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-orbitron uppercase tracking-wider text-slate-400 block">
                Seu Poder de Combate (CP)
              </span>
              <span className="text-2xl font-black font-orbitron text-amber-400 tabular-nums">
                {poderJogador.toLocaleString('pt-BR')} CP
              </span>
              <span className="text-[11px] font-mono text-slate-400 block mt-0.5">
                {sequenciaVitorias > 0
                  ? `Sequência: ${sequenciaVitorias} vitória(s) (+${Math.min(25, sequenciaVitorias * 5)}% XP)`
                  : `Vitórias PvP: ${vitoriasPvp} · Bônus Shadow: +${bonusPassivoShadowPct}%`}
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
              <Swords className="w-5 h-5" />
            </div>
          </div>

          {/* Division Progress */}
          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-orbitron font-bold" style={{ color: corRank }}>
                Divisão Rank {rank} · Nível {nivel}
              </span>
              <span className="font-mono text-slate-400 tabular-nums">
                {xp} / {xpProximoNivel} XP
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-amber-500 via-purple-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${Math.max(4, Math.min(100, porcentagemXP))}%` }}
              />
            </div>
            <span className="text-[11px] font-mono text-slate-400 block">
              {proximoRank.proximoRank && proximoRank.nivelAlvo
                ? `Próxima divisão: Rank ${proximoRank.proximoRank} (Nível ${proximoRank.nivelAlvo})`
                : 'Divisão máxima atingida: Rank S'}
            </span>
          </div>

          {/* Shadow Crystals Vault & Division Infusion */}
          <div className="bg-gradient-to-br from-purple-950/60 to-slate-950 border border-purple-500/35 rounded-xl p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-orbitron uppercase tracking-wider text-purple-300 block">
                  Cristais de Sombra
                </span>
                <span
                  data-testid="shadow-crystals-balance"
                  className="text-2xl font-black font-orbitron text-purple-200 tabular-nums flex items-center gap-1.5"
                >
                  <Gem className="w-5 h-5 text-purple-400" />
                  {(cristaisSombra || 0).toLocaleString('pt-BR')}
                </span>
              </div>
              <button
                type="button"
                onClick={handleUsarInfusaoCristais}
                disabled={(cristaisSombra || 0) < CRISTAL_CUSTO_INFUSAO}
                className={`${layout.spacing.touchTarget} px-3 py-2 rounded-xl font-orbitron font-bold text-[11px] inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  (cristaisSombra || 0) >= CRISTAL_CUSTO_INFUSAO
                    ? 'bg-purple-500 hover:bg-purple-400 text-slate-950 shadow-lg shadow-purple-500/25'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                -{CRISTAL_CUSTO_INFUSAO} Cristais → +{XP_POR_INFUSAO_CRISTAL} XP
              </button>
            </div>
            {infusaoFeedback && (
              <span className="text-[11px] font-mono text-emerald-300 block">
                {infusaoFeedback}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setTipoFiltro('todos')}
            className={`${layout.spacing.touchTarget} px-3.5 py-2 rounded-xl text-xs font-orbitron font-bold transition-all cursor-pointer ${
              tipoFiltro === 'todos'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            Todos ({PVP_OPPONENTS.length})
          </button>
          <button
            type="button"
            onClick={() => setTipoFiltro('monstro')}
            className={`${layout.spacing.touchTarget} px-3.5 py-2 rounded-xl text-xs font-orbitron font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              tipoFiltro === 'monstro'
                ? 'bg-rose-500 text-slate-950'
                : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-rose-500/40'
            }`}
          >
            <Skull className="w-3.5 h-3.5" /> Monstros (6)
          </button>
          <button
            type="button"
            onClick={() => setTipoFiltro('cacador')}
            className={`${layout.spacing.touchTarget} px-3.5 py-2 rounded-xl text-xs font-orbitron font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              tipoFiltro === 'cacador'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-cyan-500/40'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" /> Caçadores Rivais (6)
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {RANK_FILTERS.map(r => (
            <button
              key={r}
              type="button"
              onClick={() => setRankFiltro(r)}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-orbitron font-bold border transition-all cursor-pointer ${
                rankFiltro === r
                  ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {r === 'TODOS' ? 'Ranks: Todos' : `Rank ${r}`}
            </button>
          ))}
        </div>
      </div>

      {/* Opponents Grid */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${layout.spacing.gridGap}`}>
        {oponentesFiltrados.map(op => {
          const rColor = RANK_COLORS[op.rank];
          const chanceVitoria = estimarChanceVitoriaPvp(poderJogador, op.poderCombate);
          const isGiantSlayer = RANK_ORDER[op.rank] > RANK_ORDER[rankTyped];
          const vitoriasContra = (pvpDuelosHistorico || []).filter(
            d => d.oponenteId === op.id && d.vitoria
          ).length;

          return (
            <div
              key={op.id}
              data-testid={`pvp-opponent-${op.id}`}
              className="bg-slate-900 border border-slate-800 hover:border-purple-500/45 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all shadow-lg"
            >
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center font-orbitron font-black text-lg border shrink-0"
                      style={{
                        backgroundColor: `${rColor}18`,
                        borderColor: `${rColor}70`,
                        color: rColor,
                      }}
                    >
                      {op.rank}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-orbitron font-bold uppercase px-1.5 py-0.5 rounded ${
                            op.tipo === 'monstro'
                              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                              : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                          }`}
                        >
                          {op.tipo === 'monstro' ? 'Monstro' : 'Caçador Rival'}
                        </span>
                        {isGiantSlayer && (
                          <span className="text-[10px] font-orbitron font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                            +35% Rank Superior
                          </span>
                        )}
                      </div>
                      <h3 className="font-orbitron font-bold text-white text-base truncate mt-1">
                        {op.nome}
                      </h3>
                      <span className="text-[11px] font-mono text-slate-400 block truncate">
                        LVL {op.nivel} · {op.titulo}
                      </span>
                    </div>
                  </div>

                  {vitoriasContra > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-orbitron font-bold shrink-0">
                      <Trophy className="w-3 h-3" /> {vitoriasContra}x
                    </span>
                  )}
                </div>

                {/* Combat Telemetry */}
                <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-amber-400" /> Poder de Combate
                    </span>
                    <span className="font-mono font-bold text-white tabular-nums">
                      {op.poderCombate.toLocaleString('pt-BR')} CP
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-purple-400" /> Habilidade
                    </span>
                    <span className="font-semibold text-purple-200 truncate max-w-[165px]">
                      {op.habilidadeEspecial}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Chance Estimada</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        chanceVitoria >= 65
                          ? 'text-emerald-400'
                          : chanceVitoria >= 40
                          ? 'text-amber-300'
                          : 'text-rose-400'
                      }`}
                    >
                      {chanceVitoria}%
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">{op.descricao}</p>
              </div>

              {/* Footer Rewards & Action */}
              <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between gap-3">
                <div className="text-xs font-mono space-y-0.5">
                  <span className="text-amber-400 font-bold flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" /> +{op.recompensaXp} XP
                  </span>
                  <span className="text-purple-300 font-bold flex items-center gap-1">
                    <Gem className="w-3.5 h-3.5" /> +{op.recompensaCristais} Cristais
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleIniciarDueloPvp(op)}
                  className={`${layout.spacing.touchTarget} px-4 py-2 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-orbitron font-black text-xs rounded-xl inline-flex items-center gap-1.5 shadow-lg shadow-amber-500/15 transition-all cursor-pointer`}
                >
                  <Swords className="w-3.5 h-3.5" /> Desafiar
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Simulated PvP Duels Recent History */}
      {pvpDuelosHistorico && pvpDuelosHistorico.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-sm font-orbitron text-slate-300 font-bold uppercase tracking-wider flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" /> Histórico de Duelos PvP Simulados
          </h3>
          <div className="space-y-2.5">
            {pvpDuelosHistorico.slice(0, 6).map(item => (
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
                      {item.vitoria ? 'VITÓRIA' : 'DERROTA'} vs {item.oponenteNome} (Rank{' '}
                      {item.oponenteRank})
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {item.oponenteTipo === 'monstro' ? 'Monstro' : 'Caçador Rival'} ·{' '}
                      {item.poderJogador} CP vs {item.poderOponente} CP
                      {item.bonusGiantSlayer ? ' · Bônus Rank Superior!' : ''}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs sm:justify-end">
                  <span className="text-amber-400 font-bold">+{item.xpGanho} XP</span>
                  {item.cristaisGanhos > 0 && (
                    <span className="text-purple-300 font-bold flex items-center gap-1">
                      <Gem className="w-3.5 h-3.5" /> +{item.cristaisGanhos}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Simulated PvP Battle Modal */}
      {batalhaAtiva && (() => {
        const { oponente, resultado } = batalhaAtiva;
        const pctHpJogador = Math.max(
          0,
          Math.min(100, Math.round((hpAtualReplay.jogador / Math.max(1, resultado.hpMaxJogador)) * 100))
        );
        const pctHpOponente = Math.max(
          0,
          Math.min(100, Math.round((hpAtualReplay.oponente / Math.max(1, resultado.hpMaxOponente)) * 100))
        );
        const turnosExibidos = resultado.turnos.slice(0, turnoVisivelCount);

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pvp-duel-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto"
            onClick={() => setBatalhaAtiva(null)}
          >
            <div
              className={`bg-slate-950 border-2 ${
                replayConcluido
                  ? resultado.vitoria
                    ? 'border-emerald-500/70'
                    : 'border-rose-500/60'
                  : 'border-amber-500/60'
              } rounded-3xl w-full max-w-2xl max-h-[92dvh] overflow-y-auto ${layout.spacing.modalPadding} shadow-[0_0_60px_rgba(168,85,247,0.35)] space-y-4 my-auto`}
              onClick={e => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
                    <Swords className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-orbitron font-bold uppercase tracking-widest text-purple-400 block">
                      SIMULAÇÃO DE DUELO PVP · RANK {oponente.rank}
                    </span>
                    <h2
                      id="pvp-duel-modal-title"
                      className="text-base sm:text-lg font-orbitron font-black text-white truncate"
                    >
                      {nome} vs {oponente.nome}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBatalhaAtiva(null)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                  aria-label="Fechar janela de duelo"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Fighter HP Bars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-orbitron font-bold text-emerald-400 truncate">
                      {nome} (Rank {rank})
                    </span>
                    <span className="font-mono text-slate-300 tabular-nums">
                      {hpAtualReplay.jogador}/{resultado.hpMaxJogador} HP
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
                      style={{ width: `${pctHpJogador}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 block">
                    Poder: {resultado.poderJogador.toLocaleString('pt-BR')} CP
                  </span>
                </div>

                <div className="bg-slate-900/90 border border-rose-500/30 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-orbitron font-bold text-rose-400 truncate">
                      {oponente.nome} (Rank {oponente.rank})
                    </span>
                    <span className="font-mono text-slate-300 tabular-nums">
                      {hpAtualReplay.oponente}/{resultado.hpMaxOponente} HP
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-300"
                      style={{ width: `${pctHpOponente}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 block">
                    Poder: {resultado.poderOponente.toLocaleString('pt-BR')} CP
                  </span>
                </div>
              </div>

              {/* Turn-by-turn Combat Log */}
              <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-3.5 space-y-2 max-h-56 overflow-y-auto">
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800">
                  <span className="text-[11px] font-orbitron uppercase tracking-wider text-slate-400">
                    Registro de Combate ({turnosExibidos.length}/{resultado.turnos.length})
                  </span>
                  {!replayConcluido && (
                    <button
                      type="button"
                      onClick={() => setTurnoVisivelCount(resultado.turnos.length)}
                      className="text-[11px] font-orbitron font-bold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FastForward className="w-3.5 h-3.5" /> Pular Animação
                    </button>
                  )}
                </div>
                {turnosExibidos.map(t => (
                  <div
                    key={t.turno}
                    className={`text-xs font-mono px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 ${
                      t.atacante === 'jogador'
                        ? 'bg-emerald-500/10 text-emerald-200'
                        : 'bg-rose-500/10 text-rose-200'
                    }`}
                  >
                    <span className="truncate">
                      <strong className="text-slate-400">T{t.turno}:</strong> {t.acao}
                      {t.critico ? ' (CRÍTICO!)' : ''}
                    </span>
                    <span className="font-bold shrink-0 tabular-nums">
                      {t.esquiva ? 'ESQUIVA' : `-${t.dano} HP`}
                    </span>
                  </div>
                ))}
              </div>

              {/* Final Outcome & Rewards Banner */}
              {replayConcluido && (
                <div
                  className={`rounded-2xl p-4 border space-y-3 ${
                    resultado.vitoria
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-rose-500/10 border-rose-500/35'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {resultado.vitoria ? (
                        <Crown className="w-6 h-6 text-amber-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0" />
                      )}
                      <div>
                        <h3 className="font-orbitron font-black text-base text-white">
                          {resultado.vitoria
                            ? 'VITÓRIA NA ARENA PVP!'
                            : 'DERROTA — TREINE E RETORNE MAIS FORTE'}
                        </h3>
                        {resultado.subiuNivel && (
                          <span className="text-xs font-orbitron font-bold text-amber-300 block">
                            SUBIU DE NÍVEL! Agora Nível {resultado.nivelNovo} (Rank{' '}
                            {resultado.rankNovo})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 font-mono text-sm font-bold">
                      <span className="text-amber-400 flex items-center gap-1">
                        <Zap className="w-4 h-4" /> +{resultado.xpGanho} XP
                      </span>
                      {resultado.cristaisGanhos > 0 && (
                        <span className="text-purple-300 flex items-center gap-1">
                          <Gem className="w-4 h-4" /> +{resultado.cristaisGanhos} Cristais
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setBatalhaAtiva(null)}
                  className={`w-full sm:w-auto ${layout.spacing.touchTarget} px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-orbitron font-bold text-xs rounded-xl cursor-pointer`}
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={() => handleIniciarDueloPvp(oponente)}
                  className={`w-full sm:w-auto ${layout.spacing.touchTarget} px-5 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-orbitron font-black text-xs rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer`}
                >
                  <RotateCcw className="w-4 h-4" /> Revanche
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
