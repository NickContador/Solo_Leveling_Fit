import React, { useMemo, useState } from 'react';
import { Trophy, Swords, Ghost, Flame, Dumbbell, Calendar, ChevronDown, ChevronUp, Layers } from 'lucide-react';
import { useJogador } from '../context/JogadorContext';
import {
  LeaderboardEntrada,
  calcularResumoSemanalSessoes,
  construirLeaderboardSemanal,
} from '../utils/duelLogic';
import { ShadowGhost } from '../types';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

const RANK_COLORS: Record<string, string> = {
  E: '#94a3b8',
  D: '#38bdf8',
  C: '#a855f7',
  B: '#ec4899',
  A: '#f97316',
  S: '#f59e0b',
};

interface DuelLeaderboardProps {
  onDesafiarFantasma: (ghost: ShadowGhost, entry: LeaderboardEntrada) => void;
  ghostEmComparacaoId?: string | null;
}

export const DuelLeaderboard: React.FC<DuelLeaderboardProps> = ({
  onDesafiarFantasma,
  ghostEmComparacaoId,
}) => {
  const layout = useResponsiveLayout();
  const { sessoesHistorico, sessaoAtiva, nivel, nome, rank } = useJogador();
  const [mostrarSessoesSemana, setMostrarSessoesSemana] = useState(false);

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

  const maxVolumeSemanal = Math.max(
    1,
    ...rankingSemanal.map(item => item.volumeSemanalKg)
  );

  const entradaUsuario = rankingSemanal.find(item => item.isUsuario);
  const posicaoUsuario = rankingSemanal.findIndex(item => item.isUsuario) + 1;

  return (
    <div
      className={`bg-slate-900 border border-slate-800 rounded-2xl ${layout.spacing.cardPadding} shadow-xl ${
        layout.isCompact ? 'space-y-4' : 'space-y-5'
      }`}
    >
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between ${layout.spacing.sectionGap} border-b border-slate-800 pb-4`}>
        <div className="min-w-0">
          <div className={`flex items-center gap-2 text-amber-400 ${layout.typography.microLabel} font-orbitron tracking-widest uppercase mb-1`}>
            <Trophy className="w-4 h-4 shrink-0" /> PLACAR DE DUELOS &bull; VOLUME SEMANAL
          </div>
          <h2 className={`${layout.typography.sectionTitle} font-orbitron font-black text-white`}>
            RANKING SEMANAL DE TONELAGEM
          </h2>
          <p className={`${layout.typography.bodyText} text-slate-400 mt-1`}>
            Calculado a partir do seu histórico de sessões dos últimos 7 dias. Clique em{' '}
            <strong className="text-purple-300">Challenge Shadow Ghost</strong> para abrir o overlay de comparação em tempo real contra o desempenho histórico do competidor.
          </p>
        </div>

        {entradaUsuario && (
          <div className={`bg-slate-950 border border-emerald-500/35 ${layout.spacing.subCardPadding} rounded-xl flex items-center gap-3 shrink-0`}>
            <Flame className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <span className="text-[10px] font-orbitron text-slate-400 uppercase block">
                Sua Posição Semanal
              </span>
              <span className="text-base font-orbitron font-black text-emerald-400 tabular-nums">
                #{posicaoUsuario} · {entradaUsuario.volumeSemanalKg.toLocaleString('pt-BR')} kg
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Weekly Session History Aggregation Summary */}
      <div className={`bg-slate-950/75 border border-slate-800/90 rounded-xl ${layout.spacing.subCardPadding} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`${layout.typography.microLabel} font-orbitron font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5`}>
            <Layers className="w-3.5 h-3.5" /> Resumo Agregado das Sessões (Últimos 7 dias)
          </span>
          <button
            type="button"
            onClick={() => setMostrarSessoesSemana(v => !v)}
            className="text-[11px] font-orbitron text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            {mostrarSessoesSemana ? 'Ocultar sessões' : `Ver sessões (${resumoSemana.sessoesSemana.length})`}
            {mostrarSessoesSemana ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className={`grid grid-cols-2 sm:grid-cols-4 ${layout.spacing.compactGap} text-xs font-mono`}>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
            <span className="text-[10px] text-slate-400 uppercase block">Volume 7d</span>
            <span className="text-sm sm:text-base font-black text-emerald-400 tabular-nums">
              {resumoSemana.volumeSemanalKg.toLocaleString('pt-BR')} kg
            </span>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
            <span className="text-[10px] text-slate-400 uppercase block">Séries / Reps</span>
            <span className="text-sm sm:text-base font-black text-white tabular-nums">
              {resumoSemana.seriesSemana}s · {resumoSemana.repsSemana}r
            </span>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
            <span className="text-[10px] text-slate-400 uppercase block">Média / Sessão</span>
            <span className="text-sm sm:text-base font-black text-cyan-300 tabular-nums">
              {resumoSemana.mediaVolumeSessaoKg.toLocaleString('pt-BR')} kg
            </span>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
            <span className="text-[10px] text-slate-400 uppercase block">Recorde Pessoal</span>
            <span className="text-sm sm:text-base font-black text-amber-400 tabular-nums">
              {resumoSemana.melhorSessaoKg.toLocaleString('pt-BR')} kg
            </span>
          </div>
        </div>

        {mostrarSessoesSemana && (
          <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
            {resumoSemana.sessoesSemana.length === 0 && !sessaoAtiva ? (
              <p className="text-xs text-slate-400 font-mono">
                Nenhuma sessão finalizada nos últimos 7 dias. Finalize um treino para somar volume semanal no ranking.
              </p>
            ) : (
              <>
                {sessaoAtiva && (
                  <div className="flex items-center justify-between text-xs font-mono bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                    <span className="text-emerald-300 font-bold truncate">
                      [AO VIVO] {sessaoAtiva.nome}
                    </span>
                    <span className="text-emerald-400 font-bold shrink-0">Em andamento</span>
                  </div>
                )}
                {resumoSemana.sessoesSemana.map(s => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between text-xs font-mono bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2 gap-2"
                  >
                    <span className="text-slate-200 truncate">{s.nome}</span>
                    <span className="text-emerald-400 font-bold tabular-nums shrink-0">
                      {Math.round(s.volumeTotalKg).toLocaleString('pt-BR')} kg · {s.totalSeries} séries
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Leaderboard Rows */}
      <div className="space-y-2.5">
        {rankingSemanal.map((entry, index) => {
          const pos = index + 1;
          const rColor = RANK_COLORS[entry.rank] || '#94a3b8';
          const barPct = Math.min(100, Math.max(3, (entry.volumeSemanalKg / maxVolumeSemanal) * 100));
          const emComparacao = !!entry.ghostRef && ghostEmComparacaoId === entry.ghostRef.id;

          return (
            <div
              key={entry.id}
              className={`rounded-xl border ${layout.spacing.subCardPadding} transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 ${
                entry.isUsuario
                  ? 'bg-emerald-500/10 border-emerald-500/45'
                  : emComparacao
                  ? 'bg-purple-500/15 border-purple-400 shadow-lg shadow-purple-500/10'
                  : 'bg-slate-950/75 border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Left: Rank Position + Identity */}
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center font-orbitron font-black text-xs shrink-0 ${
                    pos === 1
                      ? 'bg-amber-400/20 text-amber-300 border border-amber-400/50'
                      : pos === 2
                      ? 'bg-slate-300/15 text-slate-200 border border-slate-400/40'
                      : pos === 3
                      ? 'bg-orange-500/15 text-orange-300 border border-orange-500/40'
                      : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  #{pos}
                </div>

                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center font-orbitron font-black text-sm border shrink-0"
                  style={{
                    backgroundColor: `${rColor}18`,
                    borderColor: `${rColor}60`,
                    color: rColor,
                  }}
                >
                  {entry.rank}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-orbitron font-bold text-sm text-white truncate">
                      {entry.codinome}
                    </span>
                    {entry.isUsuario && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-orbitron font-bold border border-emerald-500/40">
                        VOCÊ
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-slate-400">LVL {entry.nivel}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400 mt-0.5 flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      {entry.sessoesSemana} {entry.sessoesSemana === 1 ? 'sessão' : 'sessões'}/sem
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Dumbbell className="w-3 h-3 text-cyan-400" />
                      Melhor treino: <strong className="text-slate-200">{entry.melhorSessaoKg.toLocaleString('pt-BR')} kg</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Center/Right: Volume Progress Bar + Challenge Action */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:w-[48%] justify-end">
                <div className="flex-1 min-w-0 sm:min-w-[160px] space-y-1">
                  <div className="flex justify-between text-xs font-mono tabular-nums">
                    <span className="text-slate-400">Volume Semanal</span>
                    <span
                      className={`font-bold ${
                        entry.isUsuario ? 'text-emerald-400' : 'text-purple-300'
                      }`}
                    >
                      {entry.volumeSemanalKg.toLocaleString('pt-BR')} kg
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        entry.isUsuario
                          ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                          : 'bg-gradient-to-r from-purple-600 to-indigo-400'
                      }`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>

                {entry.ghostRef ? (
                  <button
                    type="button"
                    onClick={() => onDesafiarFantasma(entry.ghostRef!, entry)}
                    className={`w-full sm:w-auto ${layout.spacing.touchTarget} px-3.5 py-2 rounded-xl font-orbitron font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                      emComparacao
                        ? 'bg-purple-500 text-slate-950 font-black shadow-lg shadow-purple-500/25'
                        : 'bg-slate-800 hover:bg-purple-500 hover:text-white text-purple-300 border border-purple-500/40'
                    }`}
                  >
                    {emComparacao ? (
                      <>
                        <Ghost className="w-3.5 h-3.5" /> Comparando Agora
                      </>
                    ) : (
                      <>
                        <Swords className="w-3.5 h-3.5" /> Challenge Shadow Ghost
                      </>
                    )}
                  </button>
                ) : (
                  <span className="text-[11px] font-mono text-slate-500 px-3">
                    Sem registro ainda
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
