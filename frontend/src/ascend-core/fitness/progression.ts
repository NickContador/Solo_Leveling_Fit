import type { EntryTarget, Exercise, ExerciseMode, ProgressionPolicy, Workout, WorkoutSet } from './types';
import { lastDoneSets, sortWorkouts } from './history';
import { formatKg } from './onerm';

export const DELOAD_AFTER_FAILURES = 3;
export const DELOAD_FACTOR = 0.9;
export const DEFAULT_INCREMENT_KG = 2.5;
export const TIME_INCREMENT_SEC = 5;

export interface ProgressionInput {
  mode: ExerciseMode;
  policy?: ProgressionPolicy;
  target: EntryTarget;
  lastSets: WorkoutSet[];
  consecutiveFailures?: number;
  increment?: number;
  bodyweight?: boolean;
}

export interface ProgressionResult {
  target: EntryTarget;
  reason: string;
  deload: boolean;
  progressed: boolean;
}

export function roundWeight(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value * 2) / 2);
}

function doneSets(sets: WorkoutSet[]): WorkoutSet[] {
  return sets.filter(s => s.done);
}

function firstNumber(...values: Array<number | undefined>): number {
  for (const v of values) {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
  }
  return 0;
}

function heaviestWeight(sets: WorkoutSet[]): number {
  return sets.reduce((max, s) => {
    const w = Number(s.w ?? 0);
    return Number.isFinite(w) && w > max ? w : max;
  }, 0);
}

function deloadTarget(target: EntryTarget, failures: number, mode: ExerciseMode, baseWeight: number): ProgressionResult | null {
  if (failures < DELOAD_AFTER_FAILURES) return null;
  if (mode === 'reps' && baseWeight > 0) {
    const nextWeight = roundWeight(baseWeight * DELOAD_FACTOR);
    return {
      target: { ...target, weight: nextWeight },
      reason: `Deload: ${failures} sessões sem bater a meta. Reduza 10% para ${formatKg(nextWeight)} kg e recupere o ritmo.`,
      deload: true,
      progressed: false,
    };
  }
  if (mode === 'time' && (target.seconds ?? 0) > 0) {
    const nextSec = Math.max(10, Math.round(((target.seconds as number) * DELOAD_FACTOR) / 5) * 5);
    return {
      target: { ...target, seconds: nextSec },
      reason: `Deload: ${failures} sessões sem bater a meta. Reduza para ${nextSec}s e recupere o ritmo.`,
      deload: true,
      progressed: false,
    };
  }
  return null;
}

/**
 * Motor de progressão puro:
 * - linear: bateu todas as reps → +incremento de carga; falhou → mantém; 3 falhas → deload −10%.
 * - double: faixa de reps; bateu o topo → +carga e volta ao mínimo; bateu a base → +1 rep.
 * - time: bateu o tempo em todas as séries → +5s; 3 falhas → deload −10%.
 * - off: sem sugestão automática.
 */
export function suggestProgression(input: ProgressionInput): ProgressionResult {
  const { mode, target, lastSets, bodyweight } = input;
  const policy: ProgressionPolicy = input.policy ?? target.policy ?? 'off';
  const sets = doneSets(lastSets);

  if (policy === 'off') {
    return { target, reason: 'Progressão manual: ajuste a carga conforme se sentir confortável.', deload: false, progressed: false };
  }
  if (sets.length === 0) {
    return { target, reason: 'Primeira sessão: registre suas séries para gerar sugestões na próxima vez.', deload: false, progressed: false };
  }

  const failures = input.consecutiveFailures ?? 0;
  const lastWeight = heaviestWeight(sets);
  const baseWeight = lastWeight > 0 ? lastWeight : firstNumber(target.weight, 0);

  if (mode === 'time') {
    if (policy !== 'double') {
      const deload = deloadTarget(target, failures, mode, baseWeight);
      if (deload) return deload;
    }
    const targetSec = Math.max(1, Math.round(firstNumber(target.seconds, sets[0]?.sec, 30)));
    const allHit = sets.every(s => Number(s.sec ?? 0) >= targetSec);
    if (allHit) {
      const seconds = targetSec + TIME_INCREMENT_SEC;
      return {
        target: { ...target, seconds },
        reason: `Todas as séries bateram ${targetSec}s: +${TIME_INCREMENT_SEC}s na próxima sessão.`,
        deload: false,
        progressed: true,
      };
    }
    return {
      target: { ...target, seconds: targetSec },
      reason: `Mantenha ${targetSec}s por série até completar todas as séries.`,
      deload: false,
      progressed: false,
    };
  }

  if (mode === 'cardio') {
    return { target, reason: 'Registre tempo e velocidade; ajuste a intensidade conforme a sua evolução.', deload: false, progressed: false };
  }

  const increment = input.increment ?? DEFAULT_INCREMENT_KG;

  if (policy === 'linear') {
    const deload = deloadTarget(target, failures, mode, baseWeight);
    if (deload) return deload;
    const targetReps = Math.max(1, Math.round(firstNumber(target.reps, sets[0]?.r, 10)));
    const allHit = sets.every(s => Number(s.r ?? 0) >= targetReps);
    if (!allHit) {
      return {
        target: { ...target, reps: targetReps, weight: baseWeight },
        reason: `Mantenha a carga (${formatKg(baseWeight)} kg) e busque ${targetReps} reps em todas as séries.`,
        deload: false,
        progressed: false,
      };
    }
    if (bodyweight || baseWeight <= 0) {
      const reps = targetReps + 1;
      return {
        target: { ...target, reps, weight: baseWeight },
        reason: `Todas as séries bateram ${targetReps} reps: suba para ${reps} reps na próxima sessão.`,
        deload: false,
        progressed: true,
      };
    }
    const weight = roundWeight(baseWeight + increment);
    return {
      target: { ...target, weight, reps: targetReps },
      reason: `Todas as séries bateram ${targetReps} reps: +${formatKg(increment)} kg na próxima sessão (${formatKg(weight)} kg).`,
      deload: false,
      progressed: true,
    };
  }

  // double progression
  const repsMin = Math.max(1, Math.round(firstNumber(target.repsMin, target.reps, 8)));
  const repsMax = Math.max(repsMin, Math.round(firstNumber(target.repsMax, repsMin + 4)));
  const baseReps = Math.min(repsMax, Math.max(repsMin, Math.round(firstNumber(target.reps, repsMin))));

  const deload = deloadTarget(target, failures, mode, baseWeight);
  if (deload) return deload;

  const allHitMax = sets.every(s => Number(s.r ?? 0) >= repsMax);
  if (allHitMax) {
    if (bodyweight || baseWeight <= 0) {
      const nextMin = repsMin + 1;
      const nextMax = repsMax + 1;
      return {
        target: { ...target, reps: nextMin, repsMin: nextMin, repsMax: nextMax, weight: baseWeight },
        reason: `Bateu ${repsMax} reps em todas as séries: suba a faixa para ${nextMin}–${nextMax} reps.`,
        deload: false,
        progressed: true,
      };
    }
    const weight = roundWeight(baseWeight + increment);
    return {
      target: { ...target, weight, reps: repsMin, repsMin, repsMax },
      reason: `Bateu o topo da faixa (${repsMax} reps): +${formatKg(increment)} kg (${formatKg(weight)} kg) e volte para ${repsMin} reps.`,
      deload: false,
      progressed: true,
    };
  }

  const allHitBase = sets.every(s => Number(s.r ?? 0) >= baseReps);
  if (allHitBase && baseReps < repsMax) {
    const reps = baseReps + 1;
    return {
      target: { ...target, reps, repsMin, repsMax, weight: baseWeight },
      reason: `Você bateu ${baseReps} reps em todas as séries: suba para ${reps} reps mantendo a carga (${formatKg(baseWeight)} kg).`,
      deload: false,
      progressed: true,
    };
  }

  return {
    target: { ...target, reps: baseReps, repsMin, repsMax, weight: baseWeight },
    reason: `Mantenha a carga (${formatKg(baseWeight)} kg) e complete ${baseReps} reps em todas as séries.`,
    deload: false,
    progressed: false,
  };
}

/** Conta quantas sessões seguidas o exercício não bateu a meta (reps ou tempo). */
export function sessionsMissedTarget(workouts: Workout[], exerciseId: string, target: EntryTarget): number {
  const targetReps = firstNumber(target.reps, target.repsMin, 0);
  const targetSec = firstNumber(target.seconds, 0);
  if (targetReps <= 0 && targetSec <= 0) return 0;

  let misses = 0;
  for (const workout of sortWorkouts(workouts)) {
    const entries = workout.entries.filter(e => e.exerciseId === exerciseId);
    if (entries.length === 0) continue;
    const sets = entries.flatMap(e => doneSets(e.sets));
    if (sets.length === 0) continue;
    const mode = entries[0].mode;
    const hit = sets.every(s => {
      if (mode === 'time') return Number(s.sec ?? 0) >= targetSec;
      if (mode === 'cardio') return true;
      return Number(s.r ?? 0) >= targetReps;
    });
    if (hit) break;
    misses++;
    if (misses >= 10) break;
  }
  return misses;
}

export function suggestForExercise(workouts: Workout[], exercise: Exercise, target: EntryTarget): ProgressionResult {
  const lastSets = lastDoneSets(workouts, exercise.id);
  const consecutiveFailures = sessionsMissedTarget(workouts, exercise.id, target);
  return suggestProgression({
    mode: exercise.mode,
    policy: target.policy,
    target,
    lastSets,
    consecutiveFailures,
    bodyweight: exercise.bodyweight,
  });
}
