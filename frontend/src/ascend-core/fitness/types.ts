export type ExerciseMode = 'reps' | 'time' | 'cardio';

export type ProgressionPolicy = 'off' | 'linear' | 'double' | 'time';

export interface Exercise {
  id: string;
  name: string;
  group: string;
  equipment: string;
  mode: ExerciseMode;
  bodyweight?: boolean;
  perSide?: boolean;
  custom?: boolean;
}

export interface RoutineExercise {
  exerciseId: string;
  sets: number;
  reps?: number;
  weight?: number;
  seconds?: number;
  minutes?: number;
  speed?: number;
  policy?: ProgressionPolicy;
  repsMin?: number;
  repsMax?: number;
}

export interface Routine {
  id: string;
  name: string;
  description: string;
  exercises: RoutineExercise[];
}

export interface EntryTarget {
  sets: number;
  reps?: number;
  weight?: number;
  seconds?: number;
  minutes?: number;
  speed?: number;
  policy?: ProgressionPolicy;
  repsMin?: number;
  repsMax?: number;
}

export interface WorkoutSet {
  id: string;
  done: boolean;
  /** Carga em kg (séries de repetições). */
  w?: number;
  /** Repetições (séries de repetições). */
  r?: number;
  /** Duração em segundos (séries por tempo). */
  sec?: number;
  /** Duração em minutos (cardio). */
  min?: number;
  /** Velocidade em km/h (cardio). */
  speed?: number;
  /** Marca de recorde pessoal detectado ao concluir a série. */
  pr?: boolean;
  /** XP já concedido por esta série (evita conceder duas vezes). */
  rewarded?: boolean;
}

export interface ActiveEntry {
  id: string;
  exercise: Exercise;
  target: EntryTarget;
  reason?: string;
  sets: WorkoutSet[];
}

export interface ActiveWorkout {
  id: string;
  name: string;
  routineId: string | null;
  startedAt: number;
  entries: ActiveEntry[];
}

export interface WorkoutEntry {
  exerciseId: string;
  name: string;
  group: string;
  mode: ExerciseMode;
  bodyweight?: boolean;
  perSide?: boolean;
  target: EntryTarget;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  name: string;
  routineId: string | null;
  startedAt: number;
  finishedAt: number;
  durationMin: number;
  totalVolumeKg: number;
  entries: WorkoutEntry[];
}

export interface FitnessSettings {
  restSec: number;
  keepAwake: boolean;
  sound: boolean;
}

export interface FitnessBackup {
  version: number;
  exportedAt: string;
  workouts: Workout[];
  active: ActiveWorkout | null;
  customExercises: Exercise[];
  routines: Routine[];
  settings: FitnessSettings;
}
