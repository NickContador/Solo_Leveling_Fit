import React, { useEffect, useState } from 'react';
import {
  Ghost,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Terminal,
  Timer,
  X,
  Zap,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useJogador } from '../context/JogadorContext';
import { CyberLogChallenge } from '../types';
import { HIGH_VOLUME_SET_THRESHOLD_KG } from '../utils/shadowExtractionLogic';
import { useAudioFeedback } from '../hooks/useAudioFeedback';

interface ShadowExtractionProps {
  challenge: CyberLogChallenge;
  variant?: 'inline' | 'modal';
  confirmLabel?: string;
  allowRetryOnTimeout?: boolean;
  onClose?: () => void;
  onResolved?: (result: { extractionPoints: number; novoBonusPct: number }) => void;
  onSubmitDecryption?: (answer: string) => {
    sucesso: boolean;
    motivo?: string;
    extractionPoints?: number;
    novoBonusPct?: number;
  };
}

export const ShadowExtraction: React.FC<ShadowExtractionProps> = ({
  challenge,
  variant = 'inline',
  confirmLabel = 'Continuar Treino',
  allowRetryOnTimeout = false,
  onClose,
  onResolved,
  onSubmitDecryption,
}) => {
  const {
    rank,
    tituloRank,
    bonusPassivoShadowPct,
    extractionPoints,
    concluirExtracaoCyberLog,
  } = useJogador();
  const {
    isMuted: somMutado,
    toggleMute: alternarSomMutado,
    playHackerAccessSound,
    playShadowQuestVictorySound,
  } = useAudioFeedback();

  const [inputValue, setInputValue] = useState('');
  const [timeLeft, setTimeLeft] = useState(challenge.expiresInSeconds);
  const [showHint, setShowHint] = useState(false);
  const [result, setResult] = useState<{
    sucesso: boolean;
    texto: string;
    novoBonusPct?: number;
  } | null>(null);

  useEffect(() => {
    setInputValue('');
    setTimeLeft(challenge.expiresInSeconds);
    setShowHint(false);
    setResult(null);
  }, [challenge.id, challenge.expiresInSeconds]);

  useEffect(() => {
    if (result?.sucesso) return;
    const timer = window.setInterval(() => {
      setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [result?.sucesso, challenge.id]);

  useEffect(() => {
    if (variant !== 'modal' || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [variant, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (timeLeft <= 0 || result?.sucesso) return;

    const res = onSubmitDecryption
      ? onSubmitDecryption(inputValue)
      : concluirExtracaoCyberLog(challenge, inputValue);
    if (res.sucesso) {
      if (onSubmitDecryption) {
        playShadowQuestVictorySound();
      } else {
        playHackerAccessSound();
      }
      const bonusAtualizado = res.novoBonusPct ?? bonusPassivoShadowPct + challenge.bonusPassivePct;
      const ptsAtualizados = res.extractionPoints ?? extractionPoints;
      setResult({
        sucesso: true,
        texto: `ARISE! Decriptação Cyber-Log concluída! Seu Rank ${rank} (${tituloRank}) agora possui +${bonusAtualizado}% de XP Passivo permanente.`,
        novoBonusPct: bonusAtualizado,
      });
      if (onResolved) {
        onResolved({ extractionPoints: ptsAtualizados, novoBonusPct: bonusAtualizado });
      }
    } else {
      setResult({
        sucesso: false,
        texto: res.motivo || 'Entrada de Cyber-Log incorreta. Verifique o texto decodificado.',
      });
    }
  };

  const cardContent = (
    <div
      className={`bg-slate-950 border-2 border-purple-500/60 rounded-3xl w-full p-4 sm:p-6 shadow-[0_0_50px_rgba(168,85,247,0.3)] space-y-4 relative overflow-hidden text-left ${
        variant === 'modal' ? 'max-w-lg max-h-[92dvh] overflow-y-auto my-auto' : ''
      }`}
      onClick={variant === 'modal' ? e => e.stopPropagation() : undefined}
    >
      <div className="absolute -top-20 -right-20 w-52 h-52 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-start justify-between gap-3 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-purple-500/20 border border-purple-400/50 flex items-center justify-center text-purple-300 shrink-0">
            <Terminal className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-orbitron font-bold uppercase tracking-widest text-purple-400 block">
              SHADOW EXTRACTION &bull; ALTO VOLUME ({challenge.setVolumeKg.toLocaleString('pt-BR')} kg)
            </span>
            <h3
              id="cyberlog-extraction-title"
              className="text-base sm:text-lg font-orbitron font-black text-white"
            >
              {challenge.titulo}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={alternarSomMutado}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label={somMutado ? 'Ativar áudio' : 'Silenciar áudio'}
            title={somMutado ? 'Ativar áudio' : 'Silenciar áudio'}
          >
            {somMutado ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Fechar desafio de Shadow Extraction"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Countdown Timer & Soldier / Rank Reward Preview */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2 relative z-10">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-purple-300 font-bold flex items-center gap-1.5">
            <Ghost className="w-4 h-4" /> {challenge.soldierName} (Rank {challenge.soldierRank})
          </span>
          <span
            className={`inline-flex items-center gap-1 font-bold tabular-nums ${
              timeLeft <= 10 ? 'text-rose-400 animate-pulse' : 'text-cyan-300'
            }`}
          >
            <Timer className="w-3.5 h-3.5" /> {timeLeft}s
          </span>
        </div>

        <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              timeLeft <= 10 ? 'bg-rose-500' : 'bg-gradient-to-r from-purple-500 to-cyan-400'
            }`}
            style={{
              width: `${Math.max(0, Math.min(100, (timeLeft / challenge.expiresInSeconds) * 100))}%`,
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
          <span>Origem: {challenge.exercicioNome}</span>
          <span className="text-emerald-400 font-bold inline-flex items-center gap-1">
            <Zap className="w-3 h-3" /> +{challenge.bonusPassivePct}% XP Passivo (Atual: +{bonusPassivoShadowPct}% · {extractionPoints} pts)
          </span>
        </div>
      </div>

      {/* Encrypted Cyber-Log Payload */}
      <div className="space-y-2 relative z-10">
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{challenge.prompt}</p>
        <div className="bg-black/80 border border-cyan-500/35 rounded-xl p-3 font-mono text-sm text-cyan-300 tracking-wider select-all break-all">
          {challenge.encodedLog}
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowHint(v => !v)}
            className="text-[11px] font-mono text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            {showHint ? 'Ocultar dica de decodificação' : 'Mostrar dica rápida'}
          </button>
        </div>

        {showHint && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 text-xs font-mono text-amber-200">
            {challenge.cipherHint}
          </div>
        )}
      </div>

      {/* Result Feedback or Input Form */}
      {result?.sucesso ? (
        <div className="space-y-3 relative z-10">
          <div className="bg-emerald-500/15 border border-emerald-500/40 rounded-2xl p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="text-xs font-orbitron font-black text-emerald-300 block uppercase">
                Extração de Sombra Concluída!
              </span>
              <p className="text-xs sm:text-sm text-emerald-100 mt-0.5">{result.texto}</p>
            </div>
          </div>
          {variant === 'modal' && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-orbitron font-black text-xs rounded-xl cursor-pointer"
            >
              {confirmLabel}
            </button>
          )}
        </div>
      ) : timeLeft <= 0 ? (
        <div className="space-y-3 relative z-10">
          <div className="bg-rose-500/15 border border-rose-500/35 rounded-xl p-3.5 text-xs text-rose-200 font-mono">
            Janela de extração rápida encerrada (0s). Complete outra série ou treino de alto volume (&ge; {HIGH_VOLUME_SET_THRESHOLD_KG} kg/série) para nova tentativa.
          </div>
          <div className="flex items-center gap-2">
            {(variant === 'inline' || allowRetryOnTimeout) && (
              <button
                type="button"
                onClick={() => {
                  setTimeLeft(challenge.expiresInSeconds);
                  setResult(null);
                }}
                className="flex-1 py-2.5 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 font-orbitron font-bold text-xs rounded-xl cursor-pointer"
              >
                Reiniciar Desafio ({challenge.expiresInSeconds}s)
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-orbitron font-bold text-xs rounded-xl cursor-pointer"
              >
                Fechar
              </button>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3 relative z-10">
          <div>
            <label
              htmlFor={`cyberlog-input-${challenge.id}`}
              className="text-[11px] font-orbitron text-slate-400 block mb-1 uppercase"
            >
              Entrada de Cyber-Log Decodificada
            </label>
            <input
              id={`cyberlog-input-${challenge.id}`}
              type="text"
              autoFocus={variant === 'modal'}
              placeholder="Digite o texto decodificado..."
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 focus:border-purple-400 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white placeholder-slate-500 focus:outline-none"
            />
          </div>

          {result && !result.sucesso && (
            <p className="text-xs font-mono text-rose-400">{result.texto}</p>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
            {variant === 'modal' && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-orbitron font-bold text-xs rounded-xl cursor-pointer"
              >
                Ignorar
              </button>
            )}
            <button
              type="submit"
              className="flex-1 py-2.5 bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-orbitron font-black text-xs rounded-xl shadow-lg shadow-purple-500/25 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" /> Decodificar &amp; Extrair (+{challenge.bonusPassivePct}% XP)
            </button>
          </div>
        </form>
      )}
    </div>
  );

  if (variant === 'modal') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cyberlog-extraction-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto"
        onClick={onClose}
      >
        {cardContent}
      </div>
    );
  }

  return cardContent;
};
