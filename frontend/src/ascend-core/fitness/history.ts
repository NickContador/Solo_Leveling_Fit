import type { EntryTarget, Exercise, ExerciseMode, Workout, WorkoutEntry, WorkoutSet } from './types';
import { bestSet1RM, estimateSet1RM, formatKg, type Best1RM } from './onerm';
import { newId } from './id';

export function sortWorkouts(workouts: Workout[]): Workout[] {
  return [...workouts].sort((a, b) => b.finishedAt - a.finishedAt);
}

export function isDoneSet(set: WorkoutSet): boolean {
  return Boolean(set.done);
}

export function exerciseEntries(workouts: Workout[], exerciseId: string): Array<{ workout: Workout; entry: WorkoutEntry }> {
  const result: Array<{ workout: Workout; entry: WorkoutEntry }> = [];
  for (const workout of sortWorkouts(workouts)) {
    for (const entry of workout.entries) {
      if (entry.exerciseId === exerciseId && entry.sets.some(isDoneSet)) {
        result.push({ workout, entry });
      }
    }
  }
  return result;
}

/** Entrada do treino finalizado mais recente que contém séries concluídas do exercício. */
export function findLastEntry(workouts: Workout[], exerciseId: string): WorkoutEntry | null {
  return exerciseEntries(workouts, exerciseId)[0]?.entry ?? null;
}

/** Séries concluídas do exercício no treino finalizado mais recente. */
export function lastDoneSets(workouts: Workout[], exerciseId: string): WorkoutSet[] {
  const entry = findLastEntry(workouts, exerciseId);
  return entry ? entry.sets.filter(isDoneSet) : [];
}

/** Todas as séries concluídas do exercício em todos os treinos finalizados. */
export function allDoneSets(workouts: Workout[], exerciseId: string): WorkoutSet[] {
  return exerciseEntries(workouts, exerciseId).flatMap(({ entry }) => entry.sets.filter(isDoneSet));
}

export function lastWeight(workouts: Workout[], exerciseId: string): number | null {
  const sets = lastDoneSets(workouts, exerciseId).filter(s => typeof s.w === 'number' && Number.isFinite(s.w) && (s.w as number) > 0);
  if (sets.length === 0) return null;
  return Math.max(...sets.map(s => s.w as number));
}

export function bestPerformance(workouts: Workout[], exerciseId: string): Best1RM | null {
  const sets = allDoneSets(workouts, exerciseId);
  return bestSet1RM(sets);
}

/** Pré-preenche as séries com base no último treino e na meta sugerida. */
export function prefillSets(mode: ExerciseMode, target: EntryTarget, lastSets: WorkoutSet[] = []): WorkoutSet[] {
  const count = Math.min(12, Math.max(1, Math.round(target.sets || 1)));
  const fallback = lastSets[lastSets.length - 1];
  const sets: WorkoutSet[] = [];
  const autoProgress = Boolean(target.policy && target.policy !== 'off');
  for (let i = 0; i < count; i++) {
    const prev = lastSets[i] ?? fallback;
    const base: WorkoutSet = { id: newId('set'), done: false };
    if (mode === 'time') {
      base.sec = autoProgress
        ? target.seconds ?? prev?.sec ?? 30
        : prev?.sec ?? target.seconds ?? 30;
    } else if (mode === 'cardio') {
      base.min = prev?.min ?? target.minutes ?? 20;
      base.speed = prev?.speed ?? target.speed ?? 8;
    } else {
      // Com progressão automática, target.weight já é a carga prescrita para a próxima sessão
      // (igual à última sessão ou ajustada por progressão/deload). Sem progressão, usa a última carga.
      base.w = autoProgress
        ? (typeof target.weight === 'number' ? target.weight : prev?.w ?? 0)
        : prev?.w ?? target.weight ?? 0;
      base.r = target.reps ?? prev?.r ?? 10;
    }
    sets.push(base);
  }
  return sets;
}

export type PRKind = 'weight' | 'reps' | 'time' | 'cardio' | 'none';

export interface PRResult {
  isPR: boolean;
  kind: PRKind;
  value: number;
  previous: number | null;
}

const noPR = (value = 0, previous: number | null = null): PRResult => ({ isPR: false, kind: 'none', value, previous });

/**
 * Detecta recorde pessoal comparando a série com o histórico de treinos finalizados.
 * A primeira sessão de um exercício estabelece a base (não conta como PR).
 */
export function detectPR(
  workouts: Workout[],
  exercise: Pick<Exercise, 'id' | 'mode' | 'bodyweight'>,
  set: WorkoutSet,
): PRResult {
  const previousSets = allDoneSets(workouts, exercise.id);

  if (exercise.mode === 'time') {
    const value = Number(set.sec ?? 0);
    if (!Number.isFinite(value) || value <= 0) return noPR();
    const previous = previousSets.reduce((max, s) => Math.max(max, Number(s.sec ?? 0)), 0);
    if (previous <= 0) return noPR(value, null);
    return value > previous ? { isPR: true, kind: 'time', value, previous } : noPR(value, previous);
  }

  if (exercise.mode === 'cardio') {
    const value = Number(set.min ?? 0);
    if (!Number.isFinite(value) || value <= 0) return noPR();
    const previous = previousSets.reduce((max, s) => Math.max(max, Number(s.min ?? 0)), 0);
    if (previous <= 0) return noPR(value, null);
    return value > previous ? { isPR: true, kind: 'cardio', value, previous } : noPR(value, previous);
  }

  const reps = Number(set.r ?? 0);
  if (!Number.isFinite(reps) || reps <= 0) return noPR();
  const weight = Number(set.w ?? 0);

  if (weight > 0) {
    const value = estimateSet1RM(set);
    if (value <= 0) return noPR();
    const previousBest = bestSet1RM(previousSets.filter(s => Number(s.w ?? 0) > 0));
    if (!previousBest) return noPR(value, null);
    if (value > previousBest.value + 0.05) {
      return { isPR: true, kind: 'weight', value, previous: previousBest.value };
    }
    return noPR(value, previousBest.value);
  }

  // Séries com peso corporal (ou sem carga): compara repetições.
  const eligible = exercise.bodyweight ? previousSets.filter(s => Number(s.w ?? 0) <= 0) : previousSets;
  const previous = eligible.reduce((max, s) => Math.max(max, Number(s.r ?? 0)), 0);
  if (previous <= 0) return noPR(reps, null);
  return reps > previous
    ? { isPR: true, kind: 'reps', value: reps, previous }
    : noPR(reps, previous);
}

export function setSummary(set: WorkoutSet, mode: ExerciseMode, bodyweight = false): string {
  if (mode === 'time') {
    const sec = Number(set.sec ?? 0);
    if (bodyweight && !set.w) return `${formatKg(sec)} s`;
    return set.w ? `${formatKg(sec)} s · +${formatKg(set.w)} kg` : `${formatKg(sec)} s`;
  }
  if (mode === 'cardio') {
    const min = Number(set.min ?? 0);
    const speed = Number(set.speed ?? 0);
    return speed > 0 ? `${formatKg(min)} min · ${formatKg(speed)} km/h` : `${formatKg(min)} min`;
  }
  const reps = Number(set.r ?? 0);
  const weight = Number(set.w ?? 0);
  if (bodyweight && weight <= 0) return `${formatKg(reps)} reps`;
  if (weight <= 0) return `${formatKg(reps)} reps`;
  return `${formatKg(weight)} kg × ${formatKg(reps)}`;
}

export function computeVolume(entries: Array<{ sets: WorkoutSet[] }>): number {
  let total = 0;
  for (const entry of entries) {
    for (const set of entry.sets) {
      if (!set.done) continue;
      const w = Number(set.w ?? 0);
      const r = Number(set.r ?? 0);
      if (w > 0 && r > 0) total += w * r;
    }
  }
  return Math.round(total * 10) / 10;
}

export function doneSetCount(workout: Workout): number {
  return workout.entries.reduce((sum, entry) => sum + entry.sets.filter(isDoneSet).length, 0);
}

export function totalVolume(workouts: Workout[]): number {
  return Math.round(workouts.reduce((sum, w) => sum + (Number(w.totalVolumeKg) || 0), 0) * 10) / 10;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

export function formatDurationMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe >= 60) {
    const h = Math.floor(safe / 60);
    const m = safe % 60;
    return `${h}h ${String(m).padStart(2, '0')}min`;
  }
  return `${safe} min`;
}

export function formatWorkoutDate(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  } catch {
    return new Date(timestamp).toISOString().slice(0, 10);
  }
}

export function formatWorkoutDateTime(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  } catch {
    return new Date(timestamp).toISOString().slice(0, 16).replace('T', ' ');
  }
}
