import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  ActiveEntry,
  ActiveWorkout,
  EntryTarget,
  Exercise,
  ExerciseMode,
  FitnessBackup,
  FitnessSettings,
  ProgressionPolicy,
  Routine,
  RoutineExercise,
  Workout,
  WorkoutEntry,
  WorkoutSet,
} from './types';
import { DEFAULT_ROUTINES, defaultTarget } from './catalog';
import { detectPR, type PRKind } from './history';
import { newId } from './id';
import {
  activeDoneSetCount,
  addExerciseToActive,
  createActiveWorkoutFromRoutine,
  createFreestyleWorkout,
  finalizeWorkout,
  isSetFilled,
  nextSetForEntry,
} from './workout';

export const FITNESS_STORAGE_PREFIX = 'ascend-fit-fitness';
export const FITNESS_SCHEMA_VERSION = 'v1';

export function getFitnessStorageKey(uid?: string | null): string {
  const scope = uid && uid.trim().length > 0 ? uid.trim() : 'guest';
  return `${FITNESS_STORAGE_PREFIX}:${FITNESS_SCHEMA_VERSION}:${scope}`;
}

export const CURRENT_FITNESS_GUEST_KEY = getFitnessStorageKey(null);

let activeScopeUid: string | null = null;
const getActiveStorageKey = () => getFitnessStorageKey(activeScopeUid);

const scopedStorage = {
  getItem: (_name: string) => {
    try { return localStorage.getItem(getActiveStorageKey()); } catch { return null; }
  },
  setItem: (_name: string, value: string) => {
    try { localStorage.setItem(getActiveStorageKey(), value); } catch { /* noop */ }
  },
  removeItem: (_name: string) => {
    try { localStorage.removeItem(getActiveStorageKey()); } catch { /* noop */ }
  },
};

function migrateFitnessGuestToUid(uid: string): void {
  try {
    const guestKey = getFitnessStorageKey(null);
    const uidKey = getFitnessStorageKey(uid);
    const guestRaw = localStorage.getItem(guestKey);
    if (guestRaw && !localStorage.getItem(uidKey)) {
      localStorage.setItem(uidKey, guestRaw);
    }
  } catch {
    // noop
  }
}

export interface CustomExerciseInput {
  name: string;
  group: string;
  equipment: string;
  mode: ExerciseMode;
  bodyweight?: boolean;
  perSide?: boolean;
}

export interface CompleteSetResult {
  /** true quando a série foi marcada como concluída; false ao desmarcar ou em entrada inválida. */
  completed: boolean;
  isPR: boolean;
  prKind: PRKind;
  /** true na primeira vez que a série é concluída (evita conceder XP duas vezes). */
  firstTime: boolean;
}

export interface FitnessState {
  workouts: Workout[];
  active: ActiveWorkout | null;
  customExercises: Exercise[];
  routines: Routine[];
  settings: FitnessSettings;
  startRoutine: (routineId: string) => boolean;
  startFreestyle: () => void;
  addExercise: (exercise: Exercise, target?: Partial<EntryTarget>) => void;
  addCustomExercise: (input: CustomExerciseInput) => Exercise | null;
  removeActiveExercise: (entryId: string) => void;
  addSet: (entryId: string) => void;
  removeSet: (entryId: string, setId: string) => void;
  updateSet: (entryId: string, setId: string, patch: Partial<WorkoutSet>) => void;
  completeSet: (entryId: string, setId: string) => CompleteSetResult;
  cancelWorkout: () => void;
  finishWorkout: () => Workout | null;
  updateSettings: (patch: Partial<FitnessSettings>) => void;
  exportFitness: () => FitnessBackup;
  importFitness: (data: unknown) => { ok: boolean; message: string };
}

export const DEFAULT_SETTINGS: FitnessSettings = {
  restSec: 90,
  keepAwake: true,
  sound: true,
};

function clampRest(seconds: number): number {
  if (!Number.isFinite(seconds)) return DEFAULT_SETTINGS.restSec;
  return Math.min(900, Math.max(15, Math.round(seconds)));
}

function sanitizeSettings(raw: unknown): FitnessSettings {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<FitnessSettings>;
  return {
    restSec: clampRest(Number(p.restSec ?? DEFAULT_SETTINGS.restSec)),
    keepAwake: p.keepAwake === undefined ? DEFAULT_SETTINGS.keepAwake : Boolean(p.keepAwake),
    sound: p.sound === undefined ? DEFAULT_SETTINGS.sound : Boolean(p.sound),
  };
}

function asNumber(value: unknown): number | undefined {
  if (value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function sanitizeSet(raw: unknown): WorkoutSet | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const set: WorkoutSet = {
    id: typeof r.id === 'string' && r.id ? r.id : newId('set'),
    done: Boolean(r.done),
  };
  const w = asNumber(r.w);
  const reps = asNumber(r.r);
  const sec = asNumber(r.sec);
  const min = asNumber(r.min);
  const speed = asNumber(r.speed);
  if (w !== undefined) set.w = w;
  if (reps !== undefined) set.r = reps;
  if (sec !== undefined) set.sec = sec;
  if (min !== undefined) set.min = min;
  if (speed !== undefined) set.speed = speed;
  if (r.pr) set.pr = true;
  if (r.rewarded) set.rewarded = true;
  return set;
}

function sanitizeExercise(raw: unknown): Exercise | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id.trim() : '';
  const name = typeof r.name === 'string' ? r.name.trim() : '';
  if (!id || !name) return null;
  const mode: ExerciseMode = r.mode === 'time' || r.mode === 'cardio' ? r.mode : 'reps';
  return {
    id,
    name,
    group: typeof r.group === 'string' && r.group.trim() ? r.group.trim() : 'Outros',
    equipment: typeof r.equipment === 'string' && r.equipment.trim() ? r.equipment.trim() : 'Livre',
    mode,
    bodyweight: Boolean(r.bodyweight),
    perSide: Boolean(r.perSide),
    custom: Boolean(r.custom),
  };
}

function sanitizeTarget(raw: unknown): EntryTarget {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const policy = r.policy === 'linear' || r.policy === 'double' || r.policy === 'time' ? r.policy : 'off';
  const target: EntryTarget = {
    sets: Math.min(20, Math.max(1, Math.round(asNumber(r.sets) ?? 3))),
    policy: policy as ProgressionPolicy,
  };
  const reps = asNumber(r.reps);
  const weight = asNumber(r.weight);
  const seconds = asNumber(r.seconds);
  const minutes = asNumber(r.minutes);
  const speed = asNumber(r.speed);
  const repsMin = asNumber(r.repsMin);
  const repsMax = asNumber(r.repsMax);
  if (reps !== undefined) target.reps = reps;
  if (weight !== undefined) target.weight = weight;
  if (seconds !== undefined) target.seconds = seconds;
  if (minutes !== undefined) target.minutes = minutes;
  if (speed !== undefined) target.speed = speed;
  if (repsMin !== undefined) target.repsMin = repsMin;
  if (repsMax !== undefined) target.repsMax = repsMax;
  return target;
}

function sanitizeActiveEntry(raw: unknown): ActiveEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const exercise = sanitizeExercise(r.exercise);
  if (!exercise) return null;
  const sets = Array.isArray(r.sets)
    ? (r.sets.map(sanitizeSet).filter(Boolean) as WorkoutSet[])
    : [];
  return {
    id: typeof r.id === 'string' && r.id ? r.id : newId('entry'),
    exercise,
    target: sanitizeTarget(r.target),
    reason: typeof r.reason === 'string' ? r.reason : undefined,
    sets,
  };
}

function sanitizeActiveWorkout(raw: unknown): ActiveWorkout | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const entries = Array.isArray(r.entries)
    ? (r.entries.map(sanitizeActiveEntry).filter(Boolean) as ActiveEntry[])
    : [];
  return {
    id: typeof r.id === 'string' && r.id ? r.id : newId('workout'),
    name: typeof r.name === 'string' && r.name ? r.name : 'Treino livre',
    routineId: typeof r.routineId === 'string' ? r.routineId : null,
    startedAt: asNumber(r.startedAt) ?? Date.now(),
    entries,
  };
}

function sanitizeWorkoutEntry(raw: unknown): WorkoutEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const exerciseId = typeof r.exerciseId === 'string' ? r.exerciseId : '';
  const name = typeof r.name === 'string' ? r.name : '';
  if (!exerciseId || !name) return null;
  const mode: ExerciseMode = r.mode === 'time' || r.mode === 'cardio' ? r.mode : 'reps';
  const sets = Array.isArray(r.sets)
    ? (r.sets.map(sanitizeSet).filter(Boolean) as WorkoutSet[])
    : [];
  return {
    exerciseId,
    name,
    group: typeof r.group === 'string' ? r.group : 'Outros',
    mode,
    bodyweight: Boolean(r.bodyweight),
    perSide: Boolean(r.perSide),
    target: sanitizeTarget(r.target),
    sets,
  };
}

function sanitizeWorkout(raw: unknown): Workout | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const entries = Array.isArray(r.entries)
    ? (r.entries.map(sanitizeWorkoutEntry).filter(Boolean) as WorkoutEntry[])
    : [];
  const finishedAt = asNumber(r.finishedAt) ?? Date.now();
  const startedAt = asNumber(r.startedAt) ?? finishedAt;
  return {
    id: typeof r.id === 'string' && r.id ? r.id : newId('workout'),
    name: typeof r.name === 'string' && r.name ? r.name : 'Treino',
    routineId: typeof r.routineId === 'string' ? r.routineId : null,
    startedAt,
    finishedAt,
    durationMin: Math.max(1, Math.round(asNumber(r.durationMin) ?? (finishedAt - startedAt) / 60000)),
    totalVolumeKg: Math.max(0, Math.round((asNumber(r.totalVolumeKg) ?? 0) * 10) / 10),
    entries,
  };
}

function sanitizeRoutineExercise(raw: unknown): RoutineExercise | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const exerciseId = typeof r.exerciseId === 'string' ? r.exerciseId : '';
  if (!exerciseId) return null;
  const re: RoutineExercise = {
    exerciseId,
    sets: Math.min(20, Math.max(1, Math.round(asNumber(r.sets) ?? 3))),
  };
  const reps = asNumber(r.reps);
  const weight = asNumber(r.weight);
  const seconds = asNumber(r.seconds);
  const minutes = asNumber(r.minutes);
  const speed = asNumber(r.speed);
  const repsMin = asNumber(r.repsMin);
  const repsMax = asNumber(r.repsMax);
  if (reps !== undefined) re.reps = reps;
  if (weight !== undefined) re.weight = weight;
  if (seconds !== undefined) re.seconds = seconds;
  if (minutes !== undefined) re.minutes = minutes;
  if (speed !== undefined) re.speed = speed;
  if (repsMin !== undefined) re.repsMin = repsMin;
  if (repsMax !== undefined) re.repsMax = repsMax;
  if (r.policy === 'off' || r.policy === 'linear' || r.policy === 'double' || r.policy === 'time') {
    re.policy = r.policy;
  }
  return re;
}

function sanitizeRoutine(raw: unknown): Routine | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id : '';
  const name = typeof r.name === 'string' ? r.name.trim() : '';
  if (!id || !name) return null;
  const exercises = Array.isArray(r.exercises)
    ? (r.exercises.map(sanitizeRoutineExercise).filter(Boolean) as RoutineExercise[])
    : [];
  return {
    id,
    name,
    description: typeof r.description === 'string' ? r.description : '',
    exercises,
  };
}

function cloneDefaults(): Pick<FitnessState, 'workouts' | 'active' | 'customExercises' | 'routines' | 'settings'> {
  return {
    workouts: [],
    active: null,
    customExercises: [],
    routines: DEFAULT_ROUTINES.map(r => ({ ...r, exercises: r.exercises.map(e => ({ ...e })) })),
    settings: { ...DEFAULT_SETTINGS },
  };
}

export const useFitnessStore = create<FitnessState>()(
  persist(
    (set, get) => ({
      ...cloneDefaults(),

      startRoutine: (routineId) => {
        const state = get();
        const routine = state.routines.find(r => r.id === routineId);
        if (!routine) return false;
        const active = createActiveWorkoutFromRoutine(routine, state.customExercises, state.workouts);
        set({ active });
        return true;
      },

      startFreestyle: () => {
        set({ active: createFreestyleWorkout() });
      },

      addExercise: (exercise, target) => {
        const state = get();
        if (!state.active) return;
        if (state.active.entries.some(e => e.exercise.id === exercise.id)) return;
        set({ active: addExerciseToActive(state.active, exercise, state.workouts, target) });
      },

      addCustomExercise: (input) => {
        const name = input.name.trim();
        if (!name) return null;
        const slug = name
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'exercicio';
        const exercise: Exercise = {
          id: `custom-${slug}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          group: input.group.trim() || 'Outros',
          equipment: input.equipment.trim() || 'Livre',
          mode: input.mode,
          bodyweight: Boolean(input.bodyweight),
          perSide: Boolean(input.perSide),
          custom: true,
        };
        set(state => ({ customExercises: [...state.customExercises, exercise] }));
        return exercise;
      },

      removeActiveExercise: (entryId) => {
        const state = get();
        if (!state.active) return;
        set({
          active: {
            ...state.active,
            entries: state.active.entries.filter(e => e.id !== entryId),
          },
        });
      },

      addSet: (entryId) => {
        const state = get();
        if (!state.active) return;
        set({
          active: {
            ...state.active,
            entries: state.active.entries.map(entry => (
              entry.id === entryId ? { ...entry, sets: [...entry.sets, nextSetForEntry(entry)] } : entry
            )),
          },
        });
      },

      removeSet: (entryId, setId) => {
        const state = get();
        if (!state.active) return;
        set({
          active: {
            ...state.active,
            entries: state.active.entries.map(entry => (
              entry.id === entryId ? { ...entry, sets: entry.sets.filter(s => s.id !== setId) } : entry
            )),
          },
        });
      },

      updateSet: (entryId, setId, patch) => {
        const state = get();
        if (!state.active) return;
        set({
          active: {
            ...state.active,
            entries: state.active.entries.map(entry => {
              if (entry.id !== entryId) return entry;
              return {
                ...entry,
                sets: entry.sets.map(set => {
                  if (set.id !== setId || set.done) return set;
                  const next: WorkoutSet = { ...set };
                  for (const key of ['w', 'r', 'sec', 'min', 'speed'] as const) {
                    if (!(key in patch)) continue;
                    const value = patch[key];
                    if (value === undefined || !Number.isFinite(value)) delete next[key];
                    else next[key] = value;
                  }
                  return next;
                }),
              };
            }),
          },
        });
      },

      completeSet: (entryId, setId) => {
        const state = get();
        const fallback: CompleteSetResult = { completed: false, isPR: false, prKind: 'none', firstTime: false };
        if (!state.active) return fallback;
        let result: CompleteSetResult = fallback;

        const entries = state.active.entries.map(entry => {
          if (entry.id !== entryId) return entry;
          const sets = entry.sets.map(set => {
            if (set.id !== setId) return set;
            if (set.done) {
              result = fallback;
              return { ...set, done: false };
            }
            if (!isSetFilled(entry.exercise.mode, set)) {
              result = fallback;
              return set;
            }
            const pr = detectPR(state.workouts, entry.exercise, set);
            const firstTime = !set.rewarded;
            result = { completed: true, isPR: pr.isPR, prKind: pr.kind, firstTime };
            return { ...set, done: true, pr: set.pr || pr.isPR, rewarded: set.rewarded || firstTime };
          });
          return { ...entry, sets };
        });

        set({ active: { ...state.active, entries } });
        return result;
      },

      cancelWorkout: () => set({ active: null }),

      finishWorkout: () => {
        const state = get();
        if (!state.active) return null;
        const finished = finalizeWorkout(state.active);
        if (!finished) return null;
        set({
          workouts: [finished, ...state.workouts].slice(0, 500),
          active: null,
        });
        return finished;
      },

      updateSettings: (patch) => {
        const state = get();
        const next = sanitizeSettings({ ...state.settings, ...patch });
        set({ settings: next });
      },

      exportFitness: () => {
        const s = get();
        return {
          version: 1,
          exportedAt: new Date().toISOString(),
          workouts: s.workouts,
          active: s.active,
          customExercises: s.customExercises,
          routines: s.routines,
          settings: s.settings,
        };
      },

      importFitness: (data) => {
        try {
          if (!data || typeof data !== 'object') {
            return { ok: false, message: 'Backup de treinos inválido.' };
          }
          const p = data as Record<string, unknown>;
          if (!Array.isArray(p.workouts) && !Array.isArray(p.routines) && !Array.isArray(p.customExercises)) {
            return { ok: false, message: 'Backup de treinos inválido.' };
          }
          const workouts = Array.isArray(p.workouts)
            ? (p.workouts.map(sanitizeWorkout).filter(Boolean) as Workout[])
            : [];
          const active = p.active ? sanitizeActiveWorkout(p.active) : null;
          const customExercises = Array.isArray(p.customExercises)
            ? (p.customExercises.map(sanitizeExercise).filter(Boolean) as Exercise[]).map(e => ({ ...e, custom: true }))
            : [];
          const routinesSan = Array.isArray(p.routines)
            ? (p.routines.map(sanitizeRoutine).filter(Boolean) as Routine[])
            : [];
          const settings = sanitizeSettings(p.settings);
          set(state => ({
            workouts,
            active,
            customExercises,
            routines: routinesSan.length > 0
              ? routinesSan
              : state.routines.length > 0
                ? state.routines
                : cloneDefaults().routines,
            settings,
          }));
          return { ok: true, message: `${workouts.length} treino(s) importado(s).` };
        } catch {
          return { ok: false, message: 'Não foi possível importar os treinos.' };
        }
      },
    }),
    {
      name: CURRENT_FITNESS_GUEST_KEY,
      version: 1,
      storage: createJSONStorage(() => scopedStorage),
      partialize: (state) => ({
        workouts: state.workouts,
        active: state.active,
        customExercises: state.customExercises,
        routines: state.routines,
        settings: state.settings,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<FitnessState> | undefined;
        if (!p) return current;
        return {
          ...current,
          workouts: Array.isArray(p.workouts) ? p.workouts : current.workouts,
          active: p.active && typeof p.active === 'object' ? p.active : null,
          customExercises: Array.isArray(p.customExercises) ? p.customExercises : [],
          routines: Array.isArray(p.routines) && p.routines.length > 0 ? p.routines : current.routines,
          settings: sanitizeSettings({ ...current.settings, ...(p.settings ?? {}) }),
        };
      },
    },
  ),
);

/** Troca o escopo de persistência dos treinos (guest -> uid) e reidrata. */
export async function setFitnessAuthScope(uid?: string | null) {
  const nextUid = uid ?? null;
  if (nextUid) {
    try { migrateFitnessGuestToUid(nextUid); } catch { /* noop */ }
  }
  activeScopeUid = nextUid;
  try {
    const key = getFitnessStorageKey(nextUid);
    const raw = localStorage.getItem(key);
    if (raw) {
      await useFitnessStore.persist.rehydrate();
    } else {
      useFitnessStore.persist.setOptions({ name: key });
      useFitnessStore.setState(s => ({ ...s }));
    }
  } catch {
    // noop
  }
}

export { activeDoneSetCount, defaultTarget };
