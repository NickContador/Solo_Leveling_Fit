import React, { useState } from 'react';
import { Shield, Zap, Dumbbell, TrendingUp, Palette, Lock, Check, Sparkles } from 'lucide-react';
import { useJogador } from '../context/JogadorContext';
import {
  RANK_BADGE_COLORS,
  getRankBadgeFrames,
  resolveRankBadgeVisual,
} from '../utils/rankBadgeConfig';

export interface RankTierInfo {
  rank: string;
  titulo: string;
  cor: string;
  proximoRank?: string;
  nivelProximoRank?: number;
}

export function getProximoRankInfo(nivel: number): { proximoRank: string | null; nivelAlvo: number | null } {
  if (nivel < 5) return { proximoRank: 'D', nivelAlvo: 5 };
  if (nivel < 10) return { proximoRank: 'C', nivelAlvo: 10 };
  if (nivel < 20) return { proximoRank: 'B', nivelAlvo: 20 };
  if (nivel < 30) return { proximoRank: 'A', nivelAlvo: 30 };
  if (nivel < 50) return { proximoRank: 'S', nivelAlvo: 50 };
  return { proximoRank: null, nivelAlvo: null };
}

export function calcularXpAcumuladoTotal(nivel: number, xpAtual: number): number {
  const n = Math.max(1, nivel);
  const xpNiveisAnteriores = 150 * ((n - 1) * n) / 2;
  return xpNiveisAnteriores + Math.max(0, xpAtual);
}

export function getVolumeMilestone(volumeKg: number): {
  metaAtualKg: number;
  metaAnteriorKg: number;
  porcentagem: number;
  classeCarga: string;
} {
  const marcos = [0, 5000, 15000, 35000, 75000, 150000, 300000, 600000];
  const nomes = [
    'Iniciado de Ferro',
    'Forjador de Aço',
    'Quebrador de Carga',
    'Titã de Tonelagem',
    'Colosso Monarca',
    'Soberano da Gravidade',
    'Entidade Suprema',
  ];

  for (let i = 1; i < marcos.length; i++) {
    if (volumeKg < marcos[i]) {
      const span = marcos[i] - marcos[i - 1];
      const pct = Math.min(100, Math.max(0, ((volumeKg - marcos[i - 1]) / span) * 100));
      return {
        metaAtualKg: marcos[i],
        metaAnteriorKg: marcos[i - 1],
        porcentagem: pct,
        classeCarga: nomes[i - 1],
      };
    }
  }

  return {
    metaAtualKg: marcos[marcos.length - 1],
    metaAnteriorKg: marcos[marcos.length - 2],
    porcentagem: 100,
    classeCarga: nomes[nomes.length - 1],
  };
}

interface RankBadgeProps {
  compact?: boolean;
  allowCustomize?: boolean;
}

export const RankBadge: React.FC<RankBadgeProps> = ({
  compact = false,
  allowCustomize = true,
}) => {
  const {
    nivel,
    xp,
    xpProximoNivel,
    porcentagemXP,
    rank,
    tituloRank,
    corRank,
    sessoesHistorico,
    sessaoAtiva,
    totalTreinos,
    rankBadgeConfig,
    atualizarRankBadgeConfig,
  } = useJogador();

  const [mostrarPersonalizador, setMostrarPersonalizador] = useState(false);

  const { corAtiva, corId, molduraAtiva } = resolveRankBadgeVisual({
    config: rankBadgeConfig,
    corRank,
    nivel,
  });
  const framesComStatus = getRankBadgeFrames(nivel);
  const framesDesbloqueadasCount = framesComStatus.filter(f => f.desbloqueada).length;

  const xpAcumuladoTotal = calcularXpAcumuladoTotal(nivel, xp);

  const volumeHistorico = sessoesHistorico.reduce(
    (acc, sessao) => acc + (sessao.volumeTotalKg || 0),
    0
  );
  const volumeSessaoAtual = sessaoAtiva
    ? sessaoAtiva.exercicios.reduce(
        (exAcc, ex) =>
          exAcc +
          ex.series.reduce(
            (sAcc, s) => sAcc + (s.concluida ? (s.cargaKg || 0) * (s.repeticoes || 0) : 0),
            0
          ),
        0
      )
    : 0;
  const volumeTotal = Math.round(volumeHistorico + volumeSessaoAtual);

  const volumeInfo = getVolumeMilestone(volumeTotal);
  const { proximoRank, nivelAlvo } = getProximoRankInfo(nivel);

  // SVG Ring geometry
  const radiusOuter = 58;
  const circumferenceOuter = 2 * Math.PI * radiusOuter;
  const offsetOuter =
    circumferenceOuter - (Math.min(100, Math.max(3, porcentagemXP)) / 100) * circumferenceOuter;

  const radiusInner = 46;
  const circumferenceInner = 2 * Math.PI * radiusInner;
  const offsetInner =
    circumferenceInner - (Math.min(100, Math.max(3, volumeInfo.porcentagem)) / 100) * circumferenceInner;

  if (compact) {
    return (
      <div
        className="inline-flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-slate-950/90 border"
        style={{ borderColor: `${corAtiva}60` }}
      >
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center font-orbitron font-black text-base border"
          style={{
            backgroundColor: `${corAtiva}20`,
            borderColor: corAtiva,
            color: corAtiva,
          }}
        >
          {rank}
        </div>
        <div className="text-left leading-tight">
          <span className="text-xs font-orbitron font-bold text-white block">
            LVL {nivel} · {tituloRank}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-slate-400">
            {xpAcumuladoTotal.toLocaleString('pt-BR')} XP · {volumeTotal.toLocaleString('pt-BR')} kg
          </span>
        </div>
      </div>
    );
  }

  // Frame-specific visual classes & accents
  const isForja = molduraAtiva.id === 'forja_ferro';
  const isCyber = molduraAtiva.id === 'cibernetica';
  const isMonarca = molduraAtiva.id === 'monarca_sombrio';
  const isSoberano = molduraAtiva.id === 'soberano_solar';

  return (
    <div
      data-rank-frame={molduraAtiva.id}
      className={`relative rounded-2xl p-4 sm:p-6 lg:p-8 shadow-2xl overflow-hidden transition-all border-2 ${
        isMonarca
          ? 'bg-gradient-to-br from-slate-950 via-[#120b24] to-slate-950'
          : isSoberano
          ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/30'
          : isCyber
          ? 'bg-slate-950'
          : 'bg-slate-900/95'
      }`}
      style={{
        borderColor: isSoberano ? '#fbbf24' : `${corAtiva}95`,
        boxShadow: isSoberano
          ? `0 25px 60px -15px rgba(251, 191, 36, 0.35), inset 0 0 28px ${corAtiva}20`
          : isMonarca
          ? `0 25px 55px -14px ${corAtiva}45, inset 0 0 24px rgba(168, 85, 247, 0.18)`
          : `0 20px 45px -18px ${corAtiva}35`,
      }}
    >
      {/* Frame Pattern Overlays */}
      {isCyber && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-15"
          style={{
            backgroundImage: `linear-gradient(${corAtiva}33 1px, transparent 1px), linear-gradient(90deg, ${corAtiva}33 1px, transparent 1px)`,
            backgroundSize: '22px 22px',
          }}
        />
      )}

      {isForja && (
        <div
          aria-hidden="true"
          className="absolute inset-2 rounded-xl border border-dashed pointer-events-none opacity-45"
          style={{ borderColor: corAtiva }}
        />
      )}

      {(isCyber || isForja || isMonarca || isSoberano) && (
        <>
          <span
            aria-hidden="true"
            className="absolute top-2.5 left-2.5 w-4 h-4 border-t-2 border-l-2 rounded-tl pointer-events-none"
            style={{ borderColor: corAtiva }}
          />
          <span
            aria-hidden="true"
            className="absolute top-2.5 right-2.5 w-4 h-4 border-t-2 border-r-2 rounded-tr pointer-events-none"
            style={{ borderColor: corAtiva }}
          />
          <span
            aria-hidden="true"
            className="absolute bottom-2.5 left-2.5 w-4 h-4 border-b-2 border-l-2 rounded-bl pointer-events-none"
            style={{ borderColor: corAtiva }}
          />
          <span
            aria-hidden="true"
            className="absolute bottom-2.5 right-2.5 w-4 h-4 border-b-2 border-r-2 rounded-br pointer-events-none"
            style={{ borderColor: corAtiva }}
          />
        </>
      )}

      {isSoberano && (
        <div
          aria-hidden="true"
          className="absolute inset-1.5 rounded-xl border pointer-events-none opacity-60"
          style={{ borderColor: '#fbbf24' }}
        />
      )}

      {/* Subtle Ambient Radial Glow */}
      <div
        className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none opacity-25"
        style={{ backgroundColor: corAtiva }}
      />

      <div className="relative z-10 flex flex-col lg:flex-row items-center gap-5 sm:gap-6 lg:gap-8">
        {/* Left: Dual-Ring Hunter Rank Crest */}
        <div className="relative flex flex-col items-center shrink-0">
          <div className="relative w-32 h-32 sm:w-40 sm:h-40 flex items-center justify-center">
            {isSoberano && (
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full border-2 border-dashed animate-spin-slow opacity-50 pointer-events-none"
                style={{ borderColor: '#fbbf24' }}
              />
            )}
            <svg
              className="w-full h-full -rotate-90"
              viewBox="0 0 140 140"
              aria-label={`Emblema Rank ${rank}, progresso de XP ${porcentagemXP.toFixed(0)}% e volume ${volumeInfo.porcentagem.toFixed(0)}%`}
            >
              {/* Outer Track (XP) */}
              <circle
                cx="70"
                cy="70"
                r={radiusOuter}
                fill="none"
                stroke="#1e293b"
                strokeWidth="7"
              />
              {/* Outer Progress Arc (XP) */}
              <circle
                cx="70"
                cy="70"
                r={radiusOuter}
                fill="none"
                stroke={corAtiva}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumferenceOuter}
                strokeDashoffset={offsetOuter}
                className="transition-all duration-700"
              />

              {/* Inner Track (Volume) */}
              <circle
                cx="70"
                cy="70"
                r={radiusInner}
                fill="none"
                stroke="#0f172a"
                strokeWidth="5"
              />
              {/* Inner Progress Arc (Volume) */}
              <circle
                cx="70"
                cy="70"
                r={radiusInner}
                fill="none"
                stroke="#10b981"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumferenceInner}
                strokeDashoffset={offsetInner}
                className="transition-all duration-700"
              />
            </svg>

            {/* Center Hexagon / Shield Crest */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div
                className={`w-16 h-16 flex flex-col items-center justify-center border-2 shadow-inner transition-all ${
                  isMonarca
                    ? 'rounded-full rotate-3'
                    : isSoberano
                    ? 'rounded-full'
                    : isCyber
                    ? 'rounded-lg'
                    : 'rounded-2xl'
                }`}
                style={{
                  backgroundColor: `${corAtiva}20`,
                  borderColor: isSoberano ? '#fbbf24' : `${corAtiva}90`,
                  boxShadow: isMonarca || isSoberano ? `0 0 22px ${corAtiva}50` : undefined,
                }}
              >
                <span className="text-[9px] font-orbitron font-bold tracking-widest text-slate-300 leading-none">
                  RANK
                </span>
                <span
                  className="text-3xl font-orbitron font-black leading-none mt-0.5"
                  style={{
                    color: corAtiva,
                    textShadow: `0 0 16px ${corAtiva}60`,
                  }}
                >
                  {rank}
                </span>
              </div>
            </div>
          </div>

          {/* Ring Legend */}
          <div className="flex items-center gap-3 mt-2 text-[11px] font-mono text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-1 rounded-full" style={{ backgroundColor: corAtiva }} />
              XP
            </span>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-1 rounded-full bg-emerald-500" />
              Volume
            </span>
          </div>
        </div>

        {/* Right: Rank Identity, XP Bar & Tonnage Volume Milestone */}
        <div className="flex-1 w-full space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-orbitron tracking-wider text-slate-400">
                <Shield className="w-3.5 h-3.5" style={{ color: corAtiva }} />
                <span>Patamar de Caçador</span>
                <span aria-hidden="true">·</span>
                <span>{volumeInfo.classeCarga}</span>
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-mono border"
                  style={{
                    backgroundColor: `${corAtiva}15`,
                    borderColor: `${corAtiva}45`,
                    color: corAtiva,
                  }}
                >
                  Moldura: {molduraAtiva.nome}
                </span>
              </div>
              <h2
                className="text-xl sm:text-3xl font-orbitron font-black text-white mt-1"
                style={{ textShadow: `0 0 20px ${corAtiva}35` }}
              >
                {tituloRank}
              </h2>
            </div>

            <div className="flex flex-col sm:items-end gap-2">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-4xl font-black font-orbitron text-amber-400 tabular-nums">
                  LVL {nivel}
                </span>
                {proximoRank && nivelAlvo && (
                  <span className="text-xs font-mono text-slate-400">
                    Rank {proximoRank} no LVL {nivelAlvo}
                  </span>
                )}
              </div>

              {allowCustomize && (
                <button
                  type="button"
                  onClick={() => setMostrarPersonalizador(v => !v)}
                  className="inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-[11px] font-orbitron font-bold text-slate-200 transition-colors cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" style={{ color: corAtiva }} />
                  {mostrarPersonalizador ? 'Ocultar Estilo' : `Personalizar Estilo (${framesDesbloqueadasCount}/${framesComStatus.length})`}
                </button>
              )}
            </div>
          </div>

          {/* Dual Progress Bars: Accumulated XP + Total Volume */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 border-t border-slate-800/80">
            {/* XP Progress */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-orbitron font-semibold text-slate-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  XP Acumulado
                </span>
                <span className="font-mono tabular-nums font-bold text-amber-400">
                  {xpAcumuladoTotal.toLocaleString('pt-BR')} XP total
                </span>
              </div>

              <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(4, Math.min(100, porcentagemXP))}%`,
                    background: `linear-gradient(90deg, ${corAtiva}, #fbbf24)`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>
                  Nível atual: {xp} / {xpProximoNivel} XP
                </span>
                <span>{porcentagemXP.toFixed(1)}%</span>
              </div>
            </div>

            {/* Volume Progress */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-orbitron font-semibold text-slate-300 flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5 text-emerald-400" />
                  Volume Total Movido
                </span>
                <span className="font-mono tabular-nums font-bold text-emerald-400">
                  {volumeTotal.toLocaleString('pt-BR')} kg
                </span>
              </div>

              <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-emerald-600 to-cyan-400"
                  style={{ width: `${Math.max(4, Math.min(100, volumeInfo.porcentagem))}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>
                  Meta: {volumeInfo.metaAtualKg.toLocaleString('pt-BR')} kg
                </span>
                <span className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-emerald-400" />
                  {totalTreinos} {totalTreinos === 1 ? 'treino' : 'treinos'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Inline RankBadge Color & Unlockable Level Frames Customizer */}
      {allowCustomize && mostrarPersonalizador && (
        <div className="relative z-10 mt-6 pt-5 border-t border-slate-800/90 space-y-5">
          {/* Color Picker */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-orbitron font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5" style={{ color: corAtiva }} />
                Cor do Emblema &amp; Aura
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {RANK_BADGE_COLORS.find(c => c.id === corId)?.nome}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {RANK_BADGE_COLORS.map(colorOpt => {
                const selected = corId === colorOpt.id;
                const swatchColor = colorOpt.hex || corRank;
                return (
                  <button
                    key={colorOpt.id}
                    type="button"
                    onClick={() => atualizarRankBadgeConfig({ corPersonalizada: colorOpt.id })}
                    className={`px-3 py-2 min-h-[40px] rounded-xl border text-xs font-orbitron font-bold flex items-center gap-2 transition-all cursor-pointer ${
                      selected
                        ? 'bg-slate-800 border-white text-white shadow-md'
                        : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/30"
                      style={{ backgroundColor: swatchColor }}
                    />
                    <span>{colorOpt.nome}</span>
                    {selected && <Check className="w-3 h-3 text-emerald-400" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Level-Unlocked Frames Grid */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-orbitron font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Molduras Desbloqueáveis por Nível do Caçador
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {framesDesbloqueadasCount}/{framesComStatus.length} desbloqueadas
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {framesComStatus.map(frame => {
                const selected = molduraAtiva.id === frame.id;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    disabled={!frame.desbloqueada}
                    onClick={() => {
                      if (frame.desbloqueada) {
                        atualizarRankBadgeConfig({ molduraId: frame.id });
                      }
                    }}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5 ${
                      !frame.desbloqueada
                        ? 'bg-slate-950/50 border-slate-800/70 opacity-55 cursor-not-allowed'
                        : selected
                        ? 'bg-slate-800/90 border-amber-400 shadow-lg shadow-amber-500/10 cursor-pointer'
                        : 'bg-slate-950/85 border-slate-800 hover:border-slate-600 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                        {frame.badgeStyleTag}
                      </span>
                      {frame.desbloqueada ? (
                        selected ? (
                          <Check className="w-3.5 h-3.5 text-amber-400" />
                        ) : (
                          <span className="text-[10px] font-mono text-emerald-400">Aberta</span>
                        )
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500">
                          <Lock className="w-3 h-3" /> Nv {frame.nivelMinimo}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-xs font-orbitron font-bold text-white block">
                        {frame.nome}
                      </span>
                      <span className="text-[10px] text-slate-400 leading-snug block mt-0.5">
                        {frame.descricao}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
