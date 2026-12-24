import React, { useState, useEffect, useRef } from 'react';
import { useJogador } from '../context/JogadorContext';
import {
  Trophy,
  Zap,
  X,
  Award,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAudioFeedback } from '../hooks/useAudioFeedback';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
  shape: 'circle' | 'diamond';
  rotation: number;
  vRot: number;
}

const LevelUpParticles: React.FC<{ active: boolean; accentColor: string }> = ({
  active,
  accentColor,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const palette = ['#fbbf24', '#f59e0b', '#38bdf8', '#fde68a', accentColor];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2 - 40;

    const particles: Particle[] = [];

    const spawnBurst = (count: number, originX: number, originY: number, speedScale = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = (2.2 + Math.random() * 6.5) * speedScale;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          size: 2.5 + Math.random() * 4.5,
          alpha: 0.95,
          decay: 0.008 + Math.random() * 0.01,
          color: palette[Math.floor(Math.random() * palette.length)],
          shape: Math.random() > 0.45 ? 'diamond' : 'circle',
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.14,
        });
      }
    };

    // Initial epic RPG awakening burst
    spawnBurst(68, cx, cy, 1.15);
    const secondBurstTimer = window.setTimeout(() => {
      spawnBurst(42, window.innerWidth / 2, window.innerHeight / 2 - 60, 0.9);
    }, 320);

    let frame = 0;
    const tick = () => {
      frame += 1;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // Gentle ambient rising mana sparks for the first ~4 seconds
      if (frame < 240 && frame % 6 === 0) {
        particles.push({
          x: window.innerWidth * (0.2 + Math.random() * 0.6),
          y: window.innerHeight * 0.88,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -(1.4 + Math.random() * 2.2),
          size: 2 + Math.random() * 2.8,
          alpha: 0.85,
          decay: 0.006 + Math.random() * 0.005,
          color: palette[Math.floor(Math.random() * palette.length)],
          shape: 'diamond',
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.08,
        });
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045; // subtle gravity on burst sparks
        p.vx *= 0.99;
        p.rotation += p.vRot;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;

        if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.75, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.75, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0 || frame < 240) {
        animId = window.requestAnimationFrame(tick);
      }
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animId);
      window.clearTimeout(secondBurstTimer);
      window.removeEventListener('resize', resize);
    };
  }, [active, accentColor]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
};

export const LevelUpModal: React.FC = () => {
  const {
    subiuDeNivel,
    resetSubiuDeNivel,
    nivel,
    tituloRank,
    rank,
    corRank,
    xp,
    xpProximoNivel,
    porcentagemXP,
    notificacaoHunter,
    fecharNotificacaoHunter,
  } = useJogador();
  const {
    isMuted: somMutado,
    toggleMute: alternarSomMutado,
    playLevelUpSound,
    playXPGainSound,
  } = useAudioFeedback();

  const [mostrarCalculo, setMostrarCalculo] = useState(false);
  const modalAberto = subiuDeNivel || !!notificacaoHunter;
  const wasOpenRef = useRef(false);

  const handleFechar = () => {
    fecharNotificacaoHunter();
    resetSubiuDeNivel();
  };

  useEffect(() => {
    if (modalAberto && !wasOpenRef.current) {
      const levelUpTriggered = subiuDeNivel || !!notificacaoHunter?.subiuDeNivel;
      if (levelUpTriggered) {
        playLevelUpSound();
      } else {
        playXPGainSound();
      }
    }
    wasOpenRef.current = modalAberto;
  }, [modalAberto, subiuDeNivel, notificacaoHunter?.subiuDeNivel, playLevelUpSound, playXPGainSound]);

  useEffect(() => {
    if (!modalAberto) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        fecharNotificacaoHunter();
        resetSubiuDeNivel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalAberto, fecharNotificacaoHunter, resetSubiuDeNivel]);

  // If neither level-up nor hunter workout notification is active, don't render anything
  if (!modalAberto) return null;

  const isLevelUp = subiuDeNivel || !!notificacaoHunter?.subiuDeNivel;
  const recompensa = notificacaoHunter;

  const currentRank = recompensa?.novoRank || rank;
  const currentRankColor = recompensa?.corRank || corRank;
  const currentTitle = recompensa?.tituloRank || tituloRank;
  const currentLevel = recompensa?.novoNivel || nivel;
  const xpGanho = recompensa?.xpGanho || (isLevelUp ? 350 : 150);
  const currentXp = recompensa?.xpAtual ?? xp;
  const currentXpProximo = recompensa?.xpProximoNivel ?? xpProximoNivel;
  const currentXpPercent = recompensa?.porcentagemXP ?? porcentagemXP;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isLevelUp ? 'Subida de Nível' : 'Ganho de XP'}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleFechar();
        }
      }}
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in overflow-y-auto"
    >
      {/* RPG Particle Burst Overlay when achieving a new level */}
      <LevelUpParticles active={isLevelUp} accentColor={currentRankColor} />

      <div
        className="bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border-2 rounded-2xl sm:rounded-3xl p-4 sm:p-8 max-w-lg w-full max-h-[92dvh] overflow-y-auto shadow-2xl text-center space-y-5 sm:space-y-6 relative my-auto z-10"
        style={{
          borderColor: isLevelUp ? '#f59e0b' : currentRankColor,
          boxShadow: isLevelUp
            ? '0 25px 60px -12px rgba(245, 158, 11, 0.35), 0 0 35px rgba(245, 158, 11, 0.15)'
            : `0 25px 50px -12px ${currentRankColor}30`,
        }}
      >
        {/* Ambient background glow */}
        <div
          className="absolute -top-16 -right-16 w-48 h-48 rounded-full blur-3xl pointer-events-none"
          style={{ backgroundColor: `${currentRankColor}25` }}
        />
        <div
          className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full blur-3xl pointer-events-none"
          style={{ backgroundColor: isLevelUp ? '#f59e0b20' : '#06b6d420' }}
        />

        {/* Audio Mute Toggle & Close Button */}
        <button
          type="button"
          onClick={alternarSomMutado}
          className="absolute top-4 left-4 text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer z-20"
          aria-label={somMutado ? 'Ativar áudio' : 'Silenciar áudio'}
          title={somMutado ? 'Ativar áudio' : 'Silenciar áudio'}
        >
          {somMutado ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-amber-400" />}
        </button>

        <button
          onClick={handleFechar}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer z-20"
          aria-label="Fechar notificação"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Badge & Title */}
        <div className="space-y-3 pt-8 sm:pt-2 relative z-10">
          {isLevelUp ? (
            <>
              {/* Level Up Top Badge with RPG Shockwave Rings & Rotating Aura */}
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-1 rounded-full border-2 border-amber-400/70 animate-levelup-shockwave pointer-events-none"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-1 rounded-full border border-cyan-400/50 animate-levelup-shockwave-delayed pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full opacity-40 animate-levelup-rays pointer-events-none"
                  style={{
                    background:
                      'conic-gradient(from 0deg, transparent 0deg, rgba(251,191,36,0.45) 25deg, transparent 60deg, rgba(56,189,248,0.35) 140deg, transparent 180deg, rgba(251,191,36,0.45) 250deg, transparent 300deg)',
                  }}
                />
                <div className="relative w-20 h-20 bg-gradient-to-br from-amber-500/25 via-amber-400/15 to-slate-900 border-2 border-amber-400 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-400/35 animate-levelup-crest">
                  <Trophy className="w-10 h-10 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.8)]" />
                </div>
              </div>

              <div>
                <span className="text-xs font-orbitron font-bold text-amber-400 tracking-widest uppercase block mb-1">
                  ⚡ SISTEMA DE DESPERTAR &bull; SUBIDA DE NÍVEL
                </span>
                <h2 className="text-xl sm:text-3xl font-orbitron font-black text-white tracking-wide">
                  PARABÉNS, CAÇADOR!
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-sm mx-auto">
                  Seu esforço na academia quebrou seus limites biológicos e despertou um novo patamar de poder.
                </p>
              </div>
            </>
          ) : (
            <>
              {/* XP Gain Top Badge */}
              <div
                className="w-20 h-20 rounded-2xl mx-auto flex items-center justify-center shadow-xl border-2"
                style={{
                  backgroundColor: `${currentRankColor}15`,
                  borderColor: currentRankColor,
                  boxShadow: `0 10px 25px -5px ${currentRankColor}30`,
                }}
              >
                <Zap className="w-10 h-10" style={{ color: currentRankColor }} />
              </div>

              <div>
                <span className="text-xs font-orbitron font-bold tracking-widest uppercase block mb-1" style={{ color: currentRankColor }}>
                  ⚔️ MISSÃO CONCLUÍDA &bull; RECOMPENSA DE CAÇADOR
                </span>
                <h2 className="text-xl sm:text-3xl font-orbitron font-black text-white tracking-wide">
                  +{xpGanho} XP COLETADOS!
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-sm mx-auto">
                  Treino validado pelo Sistema. Seus atributos e sua reputação de caçador foram aprimorados.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Rank Promotion Banner if rank changed */}
        {recompensa?.subiuDeRank && (
          <div className="bg-gradient-to-r from-amber-500/20 via-yellow-500/30 to-amber-500/20 border-2 border-amber-400/70 rounded-2xl p-3 text-center shadow-lg shadow-amber-500/20 animate-pulse">
            <span className="text-[11px] font-orbitron font-bold uppercase tracking-wider text-amber-300 flex items-center justify-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-300" /> PROMOÇÃO DE RANK CONQUISTADA!
            </span>
            <p className="text-sm font-orbitron font-extrabold text-white mt-0.5">
              RANK {recompensa.rankAnterior} <ArrowRight className="w-4 h-4 inline text-amber-400 mx-1" /> RANK {recompensa.novoRank}
            </p>
          </div>
        )}

        {/* Hunter Status / Level Display Card */}
        <div
          className="bg-slate-900/90 border rounded-2xl p-4 sm:p-5 text-left relative overflow-hidden space-y-3"
          style={{ borderColor: `${currentRankColor}40` }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-orbitron font-black text-base border"
                style={{
                  backgroundColor: `${currentRankColor}20`,
                  borderColor: currentRankColor,
                  color: currentRankColor,
                }}
              >
                {currentRank}
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-orbitron font-semibold block">
                  PATAMAR DE CAÇADOR
                </span>
                <span className="text-sm font-bold text-white font-orbitron">
                  {currentTitle}
                </span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-slate-400 uppercase font-orbitron font-semibold block">
                NÍVEL
              </span>
              <span
                className="text-xl sm:text-2xl font-black font-orbitron"
                style={{ color: isLevelUp ? '#f59e0b' : currentRankColor }}
              >
                LVL {currentLevel}
              </span>
            </div>
          </div>

          {/* XP Progress Bar */}
          <div className="pt-2 border-t border-slate-800 space-y-1.5">
            <div className="flex justify-between items-center text-xs font-orbitron">
              <span className="text-slate-400">Progresso até o Próximo Nível</span>
              <span className="font-bold text-amber-400 font-mono">
                {currentXp} / {currentXpProximo} XP ({currentXpPercent.toFixed(0)}%)
              </span>
            </div>
            <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-800">
              <div
                className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300 shadow-md"
                style={{ width: `${Math.max(5, Math.min(100, currentXpPercent))}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400 text-right font-mono">
              Faltam {Math.max(0, currentXpProximo - currentXp)} XP para o Nível {currentLevel + 1}
            </p>
          </div>
        </div>

        {/* Boosted Attributes Row */}
        <div className="space-y-2 text-left">
          <span className="text-[11px] font-orbitron text-slate-400 uppercase tracking-wider block font-semibold flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-amber-400" /> Atributos Físicos Aprimorados
          </span>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-slate-950/70 border border-rose-500/30 p-2.5 rounded-xl text-center">
              <span className="text-[10px] text-rose-400 uppercase font-semibold block">FORÇA</span>
              <span className="text-lg font-bold text-white font-orbitron">
                +{recompensa?.atributosGanhos.forca || (isLevelUp ? 2 : 1)}
              </span>
            </div>
            <div className="bg-slate-950/70 border border-blue-500/30 p-2.5 rounded-xl text-center">
              <span className="text-[10px] text-blue-400 uppercase font-semibold block">RESISTÊNCIA</span>
              <span className="text-lg font-bold text-white font-orbitron">
                +{recompensa?.atributosGanhos.resistencia || 1}
              </span>
            </div>
            <div className="bg-slate-950/70 border border-emerald-500/30 p-2.5 rounded-xl text-center">
              <span className="text-[10px] text-emerald-400 uppercase font-semibold block">VITALIDADE</span>
              <span className="text-lg font-bold text-white font-orbitron">
                +{recompensa?.atributosGanhos.vitalidade || 1}
              </span>
            </div>
          </div>
        </div>

        {/* PRs Broken Celebration Alert */}
        {recompensa?.prsBatidos && recompensa.prsBatidos.length > 0 && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3.5 text-left space-y-1">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold font-orbitron">
              <Award className="w-4 h-4 text-amber-400" />
              RECORDES PESSOAIS QUEBRADOS (+{recompensa.prsBatidos.length * 150} XP BÔNUS):
            </div>
            <ul className="space-y-1 text-xs text-amber-200 font-mono">
              {recompensa.prsBatidos.map((pr, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                  <span>{pr}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Detailed XP Calculation Breakdown Accordion */}
        {recompensa?.detalhesCalculoXP && (
          <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/50 text-left">
            <button
              onClick={() => setMostrarCalculo(!mostrarCalculo)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs text-slate-400 hover:text-slate-200 transition-colors font-orbitron cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Detalhamento do Cálculo de XP (Solo Legends)
              </span>
              {mostrarCalculo ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {mostrarCalculo && (
              <div className="px-4 pb-3 pt-1 border-t border-slate-800 space-y-1.5 text-xs font-mono text-slate-300">
                <div className="flex justify-between">
                  <span>Conclusão da Sessão:</span>
                  <span className="text-amber-400 font-bold">+{recompensa.detalhesCalculoXP.base} XP</span>
                </div>
                <div className="flex justify-between">
                  <span>Séries Concluídas ({recompensa.totalSeries} séries):</span>
                  <span className="text-emerald-400 font-bold">+{recompensa.detalhesCalculoXP.series} XP</span>
                </div>
                <div className="flex justify-between">
                  <span>Sobrecarga de Volume ({recompensa.volumeTotalKg.toLocaleString()}kg):</span>
                  <span className="text-indigo-400 font-bold">+{recompensa.detalhesCalculoXP.volume} XP</span>
                </div>
                {recompensa.detalhesCalculoXP.prs > 0 && (
                  <div className="flex justify-between">
                    <span>Bônus de Novos PRs:</span>
                    <span className="text-amber-300 font-bold">+{recompensa.detalhesCalculoXP.prs} XP</span>
                  </div>
                )}
                {recompensa.detalhesCalculoXP.bonusIntensidade > 0 && (
                  <div className="flex justify-between">
                    <span>Intensidade Máxima (RPE &ge; 8.5):</span>
                    <span className="text-rose-400 font-bold">+{recompensa.detalhesCalculoXP.bonusIntensidade} XP</span>
                  </div>
                )}
                {(recompensa.detalhesCalculoXP.bonusSoldiersXp || 0) > 0 && (
                  <div className="flex justify-between">
                    <span>Bônus Passivo (Shadow Soldiers):</span>
                    <span className="text-purple-400 font-bold">+{recompensa.detalhesCalculoXP.bonusSoldiersXp} XP</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-slate-800 font-bold text-white text-sm">
                  <span>Total Acumulado:</span>
                  <span className="text-amber-400">+{recompensa.detalhesCalculoXP.total} XP</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Primary Action Button */}
        <button
          onClick={handleFechar}
          className="w-full py-4 font-orbitron font-black rounded-xl shadow-xl transition-all cursor-pointer text-sm sm:text-base flex items-center justify-center gap-2 active:scale-95"
          style={{
            backgroundColor: isLevelUp ? '#f59e0b' : currentRankColor,
            color: '#020617',
            boxShadow: `0 10px 25px -5px ${isLevelUp ? '#f59e0b' : currentRankColor}40`,
          }}
        >
          {isLevelUp ? (
            <>
              <Trophy className="w-5 h-5" /> RECLAMAR PODER & CONTINUAR
            </>
          ) : (
            <>
              <Zap className="w-5 h-5" /> CONTINUAR CAÇADA NO SISTEMA
            </>
          )}
        </button>
      </div>
    </div>
  );
};
