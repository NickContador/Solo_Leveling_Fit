import React from 'react';
import { useJogador } from '../context/JogadorContext';
import {
  Clock,
  Play,
  Pause,
  Plus,
  Minus,
  X,
  Maximize2,
  Minimize2,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';

export const RestTimer: React.FC = () => {
  const {
    restTimer,
    pausarRestTimer,
    retomarRestTimer,
    ajustarTempoRestTimer,
    pararRestTimer,
    iniciarRestTimer,
    toggleMinimizarRestTimer,
    audioManager,
  } = useJogador();

  if (!restTimer.ativo && restTimer.segundosRestantes <= 0) {
    return null;
  }

  const formatarTempo = (segundos: number) => {
    const mins = Math.floor(segundos / 60);
    const segs = segundos % 60;
    return `${mins}:${segs < 10 ? '0' : ''}${segs}`;
  };

  const progresso = restTimer.segundosTotais > 0
    ? ((restTimer.segundosTotais - restTimer.segundosRestantes) / restTimer.segundosTotais) * 100
    : 0;

  const presets = [30, 60, 90, 120, 180];

  // Minimized floating bubble
  if (restTimer.minimizado) {
    return (
      <div className="fixed bottom-[calc(7.75rem+env(safe-area-inset-bottom))] right-3 sm:bottom-6 sm:right-6 z-50 max-w-[calc(100vw-24px)] flex items-center gap-2 sm:gap-3 bg-slate-900/95 border-2 border-emerald-500 shadow-2xl backdrop-blur-md px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full animate-pulse-gentle">
        <div
          role="timer"
          aria-live="polite"
          aria-atomic="true"
          className="flex items-center gap-2"
        >
          <Clock className="w-5 h-5 text-emerald-400 animate-spin-slow" />
          <span className="font-mono text-lg font-bold text-emerald-400">
            {formatarTempo(restTimer.segundosRestantes)}
          </span>
        </div>

        <button
          onClick={restTimer.pausado ? retomarRestTimer : pausarRestTimer}
          className="touch-target hover:bg-slate-800 rounded-full text-slate-300 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
          title={restTimer.pausado ? 'Retomar' : 'Pausar'}
          aria-label={restTimer.pausado ? 'Retomar cronômetro' : 'Pausar cronômetro'}
        >
          {restTimer.pausado ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4 text-amber-400" />}
        </button>

        <button
          onClick={() => ajustarTempoRestTimer(15)}
          className="min-h-[44px] px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-full font-medium cursor-pointer"
          title="+15 segundos"
        >
          +15s
        </button>

        <button
          onClick={toggleMinimizarRestTimer}
          className="touch-target hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
          title="Expandir"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        <button
          onClick={pararRestTimer}
          className="p-1.5 hover:bg-red-500/20 rounded-full text-red-400 hover:text-red-300 transition-colors"
          title="Fechar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Expanded floating modal
  return (
    <div className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:w-80 max-w-[calc(100vw-24px)] max-h-[80dvh] overflow-y-auto bg-slate-950/95 border border-slate-800 rounded-2xl shadow-2xl backdrop-blur-xl p-4 sm:p-5 transition-all duration-300 animate-in fade-in slide-in-from-bottom-5">
      {/* Background Accent glow */}
      <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full blur-3xl pointer-events-none opacity-20 bg-amber-500" />

      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            {restTimer.exercicioNome ? `Descanso: ${restTimer.exercicioNome}` : 'Cronômetro de Descanso'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleMinimizarRestTimer}
            aria-label="Minimizar cronômetro de descanso"
            className="touch-target text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors flex items-center justify-center cursor-pointer"
            title="Minimizar"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
          <button
            onClick={pararRestTimer}
            aria-label="Fechar cronômetro de descanso"
            className="touch-target text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors flex items-center justify-center cursor-pointer"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Countdown & Progress */}
      <div className="py-5 text-center">
        <div
          role="timer"
          aria-live="polite"
          aria-atomic="true"
          className="font-mono text-4xl sm:text-5xl font-black text-white tracking-wider flex items-center justify-center gap-1"
        >
          <span className={restTimer.segundosRestantes <= 5 ? 'text-rose-500 animate-bounce' : 'text-amber-400'}>
            {formatarTempo(restTimer.segundosRestantes)}
          </span>
        </div>
        <button
          type="button"
          onClick={audioManager.toggleMute}
          aria-pressed={audioManager.isMuted}
          aria-label={audioManager.isMuted ? 'Ativar alertas sonoros do timer' : 'Silenciar alertas sonoros do timer'}
          className="text-xs text-slate-400 hover:text-white mt-1 mx-auto flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          {audioManager.isMuted ? (
            <>
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              <span className="text-rose-300">Áudio silenciado (toque para ativar)</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Bips sonoros automáticos nos últimos 3s</span>
            </>
          )}
        </button>

        {/* Progress Bar */}
        <div className="w-full bg-slate-800/80 h-2 rounded-full overflow-hidden mt-4 p-0.5 border border-slate-700/50">
          <div
            className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-amber-600 to-amber-400"
            style={{ width: `${Math.min(100, progresso)}%` }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-2 mb-4">
        <button
          onClick={() => ajustarTempoRestTimer(-15)}
          className="min-h-[44px] flex items-center gap-1 text-xs bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white px-3 rounded-lg transition-colors active:scale-95 cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" /> 15s
        </button>

        <button
          onClick={restTimer.pausado ? retomarRestTimer : pausarRestTimer}
          className={`flex items-center gap-2 px-5 py-2 rounded-xl font-bold text-sm shadow-lg transition-transform active:scale-95 ${
            restTimer.pausado
              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
          }`}
        >
          {restTimer.pausado ? (
            <>
              <Play className="w-4 h-4 fill-current" /> Retomar
            </>
          ) : (
            <>
              <Pause className="w-4 h-4 fill-current" /> Pausar
            </>
          )}
        </button>

        <button
          onClick={() => ajustarTempoRestTimer(15)}
          className="min-h-[44px] flex items-center gap-1 text-xs bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white px-3 rounded-lg transition-colors active:scale-95 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> 15s
        </button>
      </div>

      {/* Quick Presets */}
      <div>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block mb-1.5 text-center">
          Ajustes Rápidos
        </span>
        <div className="grid grid-cols-5 gap-1.5">
          {presets.map(sec => (
            <button
              key={sec}
              onClick={() => iniciarRestTimer(sec, restTimer.exercicioNome)}
              className={`min-h-[44px] rounded-lg text-xs font-mono font-medium border transition-colors cursor-pointer ${
                restTimer.segundosTotais === sec
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {sec}s
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
