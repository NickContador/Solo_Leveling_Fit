// Web Audio API helper for rest timer, epic RPG level-up, set completion, challenge success, and Shadow Quest audio

interface OscillatorNote {
  freq: number;
  delay?: number;
  duration: number;
  type: OscillatorType;
  vol: number;
  attack?: number;
}

export class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastPlayedAt: Record<string, number> = {};

  setMuted(muted: boolean) {
    this.muted = Boolean(muted);
  }

  isMuted(): boolean {
    return this.muted;
  }

  private canPlay(key: string, cooldownMs = 120): boolean {
    if (this.muted) return false;
    const now = Date.now();
    const prev = this.lastPlayedAt[key] || 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayedAt[key] = now;
    return true;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playSequence(cooldownKey: string, cooldownMs: number, notes: OscillatorNote[]) {
    try {
      if (!this.canPlay(cooldownKey, cooldownMs)) return;
      const ctx = this.getContext();
      if (!ctx) return;

      notes.forEach(note => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + (note.delay ?? 0);
        const end = start + note.duration;

        osc.type = note.type;
        osc.frequency.setValueAtTime(note.freq, start);

        if (note.attack) {
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.linearRampToValueAtTime(note.vol, start + note.attack);
        } else {
          gain.gain.setValueAtTime(note.vol, start);
        }
        gain.gain.exponentialRampToValueAtTime(0.001, end);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        osc.stop(end);
      });
    } catch {
      // Audio not permitted or unavailable
    }
  }

  // Gentle countdown tick (3, 2, 1)
  playTick() {
    this.playSequence('tick', 200, [{ freq: 600, duration: 0.12, type: 'sine', vol: 0.08 }]);
  }

  // Cheerful chime when rest period is complete
  playFinishedChime() {
    this.playSequence(
      'finished',
      300,
      [523.25, 659.25, 783.99, 1046.5].map((freq, idx) => ({
        freq,
        delay: idx * 0.1,
        duration: 0.35,
        type: 'sine',
        vol: 0.12,
      }))
    );
  }

  // Triumphant sound on new Personal Record (PR)
  playPRCelebration() {
    this.playSequence(
      'pr',
      300,
      [587.33, 739.99, 880.0, 1174.66].map((freq, i) => ({
        freq,
        delay: i * 0.08,
        duration: 0.6,
        type: 'triangle',
        vol: 0.15,
      }))
    );
  }

  // Epic RPG Level-Up Fanfare (7 harmonic voices with bass punch & triumphant resolve)
  playClassicRpgLevelUp() {
    this.playSequence('levelup', 350, [
      { freq: 196.0, delay: 0.0, duration: 0.32, type: 'sawtooth', vol: 0.08, attack: 0.015 },
      { freq: 392.0, delay: 0.0, duration: 0.14, type: 'triangle', vol: 0.11, attack: 0.015 },
      { freq: 523.25, delay: 0.1, duration: 0.14, type: 'triangle', vol: 0.12, attack: 0.015 },
      { freq: 659.25, delay: 0.2, duration: 0.14, type: 'triangle', vol: 0.13, attack: 0.015 },
      { freq: 783.99, delay: 0.3, duration: 0.24, type: 'sawtooth', vol: 0.11, attack: 0.015 },
      { freq: 1046.5, delay: 0.46, duration: 0.85, type: 'triangle', vol: 0.17, attack: 0.015 },
      { freq: 523.25, delay: 0.46, duration: 0.85, type: 'sawtooth', vol: 0.09, attack: 0.015 },
    ]);
  }

  // Alias preserved for existing callers
  playLevelUp() {
    this.playClassicRpgLevelUp();
  }

  // Punchy impact + ascending power chime when completing a workout set
  playSetComplete() {
    this.playSequence('set_complete', 160, [
      { freq: 130.81, delay: 0.0, duration: 0.14, type: 'triangle', vol: 0.14, attack: 0.01 },
      { freq: 523.25, delay: 0.02, duration: 0.11, type: 'sine', vol: 0.11, attack: 0.01 },
      { freq: 783.99, delay: 0.08, duration: 0.14, type: 'triangle', vol: 0.13, attack: 0.01 },
      { freq: 1046.5, delay: 0.14, duration: 0.28, type: 'sine', vol: 0.14, attack: 0.01 },
    ]);
  }

  // Challenge / Quest / Bounty Success chime
  playChallengeSuccess() {
    this.playSequence('challenge_success', 300, [
      { freq: 523.25, delay: 0.0, duration: 0.12, type: 'triangle', vol: 0.11, attack: 0.015 },
      { freq: 659.25, delay: 0.08, duration: 0.12, type: 'triangle', vol: 0.12, attack: 0.015 },
      { freq: 783.99, delay: 0.16, duration: 0.14, type: 'triangle', vol: 0.13, attack: 0.015 },
      { freq: 1046.5, delay: 0.25, duration: 0.42, type: 'sine', vol: 0.15, attack: 0.015 },
      { freq: 1318.51, delay: 0.25, duration: 0.42, type: 'triangle', vol: 0.08, attack: 0.015 },
    ]);
  }

  // Hacker Access / Cyber-Log Decryption Granted sound
  playHackerAccess() {
    this.playSequence('hacker_access', 300, [
      ...[987.77, 1318.51, 1567.98, 1975.53].map((freq, idx) => ({
        freq,
        delay: idx * 0.045,
        duration: 0.07,
        type: 'sawtooth' as OscillatorType,
        vol: 0.07,
      })),
      { freq: 880.0, delay: 0.22, duration: 0.16, type: 'triangle', vol: 0.13 },
      { freq: 1318.51, delay: 0.31, duration: 0.38, type: 'triangle', vol: 0.13 },
    ]);
  }

  // Epic "ARISE!" Shadow Quest Victory fanfare
  playShadowQuestVictory() {
    this.playSequence('shadow_victory', 350, [
      { freq: 110.0, delay: 0.0, duration: 0.55, type: 'sawtooth', vol: 0.09, attack: 0.02 },
      { freq: 164.81, delay: 0.0, duration: 0.45, type: 'triangle', vol: 0.11, attack: 0.02 },
      { freq: 440.0, delay: 0.08, duration: 0.16, type: 'triangle', vol: 0.12, attack: 0.02 },
      { freq: 523.25, delay: 0.17, duration: 0.16, type: 'triangle', vol: 0.13, attack: 0.02 },
      { freq: 659.25, delay: 0.26, duration: 0.18, type: 'triangle', vol: 0.14, attack: 0.02 },
      { freq: 880.0, delay: 0.36, duration: 0.24, type: 'sawtooth', vol: 0.1, attack: 0.02 },
      { freq: 1108.73, delay: 0.48, duration: 0.85, type: 'triangle', vol: 0.16, attack: 0.02 },
      { freq: 880.0, delay: 0.48, duration: 0.85, type: 'sine', vol: 0.12, attack: 0.02 },
    ]);
  }

  // Video-game XP reward charging chime
  playXPGain() {
    this.playSequence(
      'xp_gain',
      250,
      [440.0, 554.37, 659.25, 880.0].map((freq, i) => ({
        freq,
        delay: i * 0.06,
        duration: 0.35,
        type: 'sine',
        vol: 0.12,
      }))
    );
  }
}

export const soundManager = new SoundManager();
