/** Beep curto via WebAudio (sem arquivos externos). */
export function playBeep(): void {
  try {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [0, 0.22].forEach((offset, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = index === 0 ? 880 : 1175;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.22, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => { /* noop */ });
    }, 700);
  } catch {
    // áudio indisponível (bloqueado pelo navegador etc.) — segue sem som
  }
}

export function vibrate(pattern: number | number[] = [180, 80, 180]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // noop
  }
}

export function notifyRestDone(soundEnabled: boolean): void {
  if (soundEnabled) playBeep();
  vibrate([180, 80, 180]);
}
