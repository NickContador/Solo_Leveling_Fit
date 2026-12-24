import type {
  ActiveEntry,
  ActiveWorkout,
  EntryTarget,
  Exercise,
  ExerciseMode,
  Routine,
  Workout,
  WorkoutEntry,
  WorkoutSet,
} from './types';
import { defaultTarget, findExercise, targetFromRoutineExercise } from './catalog';
import { computeVolume, lastDoneSets, prefillSets } from './history';
import { suggestForExercise } from './progression';
import { newId } from './id';

export function isSetFilled(mode: ExerciseMode, set: WorkoutSet): boolean {
  if (mode === 'time') return Number(set.sec ?? 0) > 0;
  if (mode === 'cardio') return Number(set.min ?? 0) > 0;
  return Number(set.r ?? 0) > 0 && Number(set.w ?? 0) >= 0 && set.w !== undefined;
}

export function createSet(mode: ExerciseMode, init: Partial<WorkoutSet> = {}): WorkoutSet {
  const base: WorkoutSet = { id: newId('set'), done: false };
  if (mode === 'time') base.sec = 30;
  else if (mode === 'cardio') {
    base.min = 20;
    base.speed = 8;
  } else {
    base.w = 0;
    base.r = 10;
  }
  const merged: WorkoutSet = { ...base, ...init, id: init.id ?? base.id, done: false };
  return merged;
}

export function buildActiveEntry(
  exercise: Exercise,
  baseTarget: EntryTarget,
  workouts: Workout[],
): ActiveEntry {
  const suggestion = suggestForExercise(workouts, exercise, baseTarget);
  const sets = prefillSets(exercise.mode, suggestion.target, lastDoneSets(workouts, exercise.id));
  return {
    id: newId('entry'),
    exercise,
    target: suggestion.target,
    reason: suggestion.reason,
    sets,
  };
}

export function createActiveWorkoutFromRoutine(
  routine: Routine,
  customExercises: Exercise[],
  workouts: Workout[],
): ActiveWorkout {
  const entries: ActiveEntry[] = [];
  for (const re of routine.exercises) {
    const exercise = findExercise(re.exerciseId, customExercises);
    if (!exercise) continue;
    entries.push(buildActiveEntry(exercise, targetFromRoutineExercise(re), workouts));
  }
  return {
    id: newId('workout'),
    name: routine.name,
    routineId: routine.id,
    startedAt: Date.now(),
    entries,
  };
}

export function createFreestyleWorkout(): ActiveWorkout {
  return {
    id: newId('workout'),
    name: 'Treino livre',
    routineId: null,
    startedAt: Date.now(),
    entries: [],
  };
}

export function addExerciseToActive(
  active: ActiveWorkout,
  exercise: Exercise,
  workouts: Workout[],
  targetOverride?: Partial<EntryTarget>,
): ActiveWorkout {
  const baseTarget: EntryTarget = { ...defaultTarget(exercise), ...(targetOverride ?? {}) };
  const entry = buildActiveEntry(exercise, baseTarget, workouts);
  return { ...active, entries: [...active.entries, entry] };
}

export function nextSetForEntry(entry: ActiveEntry): WorkoutSet {
  const last = entry.sets[entry.sets.length - 1];
  const { mode, bodyweight } = entry.exercise;
  if (mode === 'time') {
    return createSet(mode, { sec: last?.sec ?? entry.target.seconds ?? 30, w: last?.w });
  }
  if (mode === 'cardio') {
    return createSet(mode, {
      min: last?.min ?? entry.target.minutes ?? 20,
      speed: last?.speed ?? entry.target.speed ?? 8,
    });
  }
  return createSet(mode, {
    w: last?.w ?? entry.target.weight ?? 0,
    r: last?.r ?? entry.target.reps ?? (bodyweight ? 10 : 10),
  });
}

export function activeDoneSetCount(active: ActiveWorkout | null): number {
  if (!active) return 0;
  return active.entries.reduce((sum, entry) => sum + entry.sets.filter(s => s.done).length, 0);
}

export function finalizeWorkout(active: ActiveWorkout, now: number = Date.now()): Workout | null {
  const entries: WorkoutEntry[] = active.entries
    .map(entry => {
      const done = entry.sets.filter(s => s.done && isSetFilled(entry.exercise.mode, s));
      return {
        exerciseId: entry.exercise.id,
        name: entry.exercise.name,
        group: entry.exercise.group,
        mode: entry.exercise.mode,
        bodyweight: entry.exercise.bodyweight,
        perSide: entry.exercise.perSide,
        target: entry.target,
        sets: done,
      };
    })
    .filter(entry => entry.sets.length > 0);

  if (entries.length === 0) return null;

  const durationMin = Math.max(1, Math.round((now - active.startedAt) / 60000));
  return {
    id: active.id,
    name: active.name,
    routineId: active.routineId,
    startedAt: active.startedAt,
    finishedAt: now,
    durationMin,
    totalVolumeKg: computeVolume(entries),
    entries,
  };
}

export function targetLabel(target: EntryTarget, mode: ExerciseMode, bodyweight = false, perSide = false): string {
  const side = perSide ? ' (por lado)' : '';
  if (mode === 'time') return `${target.sets} × ${target.seconds ?? 30}s${side}`;
  if (mode === 'cardio') {
    const speed = target.speed ? ` · ${target.speed} km/h` : '';
    return `${target.sets} × ${target.minutes ?? 20} min${speed}`;
  }
  const reps = target.reps ?? 10;
  const weight = target.weight;
  const load = weight && weight > 0 ? ` · ${weight} kg` : bodyweight ? ' · peso corporal' : '';
  return `${target.sets} × ${reps} reps${load}${side}`;
}
