import type { EntryTarget, Exercise, Routine, RoutineExercise } from './types';

export const MUSCLE_GROUPS = [
  'Peito',
  'Costas',
  'Pernas',
  'Ombros',
  'Braços',
  'Core',
  'Cardio',
  'Corpo inteiro',
  'Mobilidade',
] as const;

export const CATALOG: Exercise[] = [
  // Peito
  { id: 'supino-reto-barra', name: 'Supino reto com barra', group: 'Peito', equipment: 'Barra', mode: 'reps' },
  { id: 'supino-inclinado-halteres', name: 'Supino inclinado com halteres', group: 'Peito', equipment: 'Halteres', mode: 'reps' },
  { id: 'supino-reto-halteres', name: 'Supino reto com halteres', group: 'Peito', equipment: 'Halteres', mode: 'reps' },
  { id: 'crucifixo-halteres', name: 'Crucifixo com halteres', group: 'Peito', equipment: 'Halteres', mode: 'reps' },
  { id: 'crossover-cabo', name: 'Crossover no cabo', group: 'Peito', equipment: 'Cabo', mode: 'reps' },
  { id: 'peck-deck', name: 'Voador na máquina', group: 'Peito', equipment: 'Máquina', mode: 'reps' },
  { id: 'flexao-braco', name: 'Flexão de braço', group: 'Peito', equipment: 'Peso corporal', mode: 'reps', bodyweight: true },

  // Costas
  { id: 'barra-fixa', name: 'Barra fixa', group: 'Costas', equipment: 'Peso corporal', mode: 'reps', bodyweight: true },
  { id: 'puxada-frontal', name: 'Puxada frontal', group: 'Costas', equipment: 'Cabo', mode: 'reps' },
  { id: 'remada-curvada-barra', name: 'Remada curvada com barra', group: 'Costas', equipment: 'Barra', mode: 'reps' },
  { id: 'remada-unilateral-halter', name: 'Remada unilateral com halter', group: 'Costas', equipment: 'Halteres', mode: 'reps', perSide: true },
  { id: 'remada-baixa-cabo', name: 'Remada baixa no cabo', group: 'Costas', equipment: 'Cabo', mode: 'reps' },
  { id: 'levantamento-terra', name: 'Levantamento terra', group: 'Costas', equipment: 'Barra', mode: 'reps' },
  { id: 'remada-invertida', name: 'Remada invertida', group: 'Costas', equipment: 'Peso corporal', mode: 'reps', bodyweight: true },
  { id: 'extensao-lombar', name: 'Extensão lombar', group: 'Costas', equipment: 'Peso corporal', mode: 'reps', bodyweight: true },

  // Pernas
  { id: 'agachamento-livre', name: 'Agachamento livre', group: 'Pernas', equipment: 'Barra', mode: 'reps' },
  { id: 'agachamento-goblet', name: 'Agachamento goblet', group: 'Pernas', equipment: 'Halteres', mode: 'reps' },
  { id: 'agachamento-bulgaro', name: 'Agachamento búlgaro', group: 'Pernas', equipment: 'Halteres', mode: 'reps', perSide: true },
  { id: 'agachamento-sumo', name: 'Agachamento sumô', group: 'Pernas', equipment: 'Halteres', mode: 'reps' },
  { id: 'leg-press', name: 'Leg press', group: 'Pernas', equipment: 'Máquina', mode: 'reps' },
  { id: 'cadeira-extensora', name: 'Cadeira extensora', group: 'Pernas', equipment: 'Máquina', mode: 'reps' },
  { id: 'cadeira-flexora', name: 'Cadeira flexora', group: 'Pernas', equipment: 'Máquina', mode: 'reps' },
  { id: 'stiff', name: 'Levantamento stiff', group: 'Pernas', equipment: 'Barra', mode: 'reps' },
  { id: 'afundo-halteres', name: 'Afundo com halteres', group: 'Pernas', equipment: 'Halteres', mode: 'reps', perSide: true },
  { id: 'elevacao-pelvica', name: 'Elevação pélvica', group: 'Pernas', equipment: 'Barra', mode: 'reps' },
  { id: 'panturrilha-em-pe', name: 'Panturrilha em pé', group: 'Pernas', equipment: 'Máquina', mode: 'reps' },
  { id: 'step-up', name: 'Step-up', group: 'Pernas', equipment: 'Halteres', mode: 'reps', perSide: true },

  // Ombros
  { id: 'desenvolvimento-militar', name: 'Desenvolvimento militar', group: 'Ombros', equipment: 'Barra', mode: 'reps' },
  { id: 'desenvolvimento-halteres', name: 'Desenvolvimento com halteres', group: 'Ombros', equipment: 'Halteres', mode: 'reps' },
  { id: 'desenvolvimento-arnold', name: 'Desenvolvimento Arnold', group: 'Ombros', equipment: 'Halteres', mode: 'reps' },
  { id: 'elevacao-lateral', name: 'Elevação lateral', group: 'Ombros', equipment: 'Halteres', mode: 'reps', perSide: true },
  { id: 'elevacao-frontal', name: 'Elevação frontal', group: 'Ombros', equipment: 'Halteres', mode: 'reps', perSide: true },
  { id: 'remada-alta', name: 'Remada alta', group: 'Ombros', equipment: 'Barra', mode: 'reps' },
  { id: 'face-pull', name: 'Face pull', group: 'Ombros', equipment: 'Cabo', mode: 'reps' },
  { id: 'encolhimento-ombros', name: 'Encolhimento de ombros', group: 'Ombros', equipment: 'Halteres', mode: 'reps' },

  // Braços
  { id: 'rosca-direta', name: 'Rosca direta', group: 'Braços', equipment: 'Barra', mode: 'reps' },
  { id: 'rosca-alternada', name: 'Rosca alternada', group: 'Braços', equipment: 'Halteres', mode: 'reps' },
  { id: 'rosca-martelo', name: 'Rosca martelo', group: 'Braços', equipment: 'Halteres', mode: 'reps' },
  { id: 'rosca-scott', name: 'Rosca Scott', group: 'Braços', equipment: 'Máquina', mode: 'reps' },
  { id: 'triceps-pulley', name: 'Tríceps pulley', group: 'Braços', equipment: 'Cabo', mode: 'reps' },
  { id: 'triceps-corda', name: 'Tríceps com corda', group: 'Braços', equipment: 'Cabo', mode: 'reps' },
  { id: 'triceps-testa', name: 'Tríceps testa', group: 'Braços', equipment: 'Barra', mode: 'reps' },
  { id: 'triceps-frances', name: 'Tríceps francês', group: 'Braços', equipment: 'Halteres', mode: 'reps' },
  { id: 'triceps-banco', name: 'Tríceps no banco', group: 'Braços', equipment: 'Peso corporal', mode: 'reps', bodyweight: true },

  // Core
  { id: 'prancha', name: 'Prancha abdominal', group: 'Core', equipment: 'Peso corporal', mode: 'time', bodyweight: true },
  { id: 'prancha-lateral', name: 'Prancha lateral', group: 'Core', equipment: 'Peso corporal', mode: 'time', bodyweight: true, perSide: true },
  { id: 'abdominal-supra', name: 'Abdominal supra', group: 'Core', equipment: 'Peso corporal', mode: 'reps', bodyweight: true },
  { id: 'elevacao-pernas', name: 'Elevação de pernas', group: 'Core', equipment: 'Peso corporal', mode: 'reps', bodyweight: true },
  { id: 'abdominal-bicicleta', name: 'Abdominal bicicleta', group: 'Core', equipment: 'Peso corporal', mode: 'reps', bodyweight: true },
  { id: 'ab-wheel', name: 'Ab wheel', group: 'Core', equipment: 'Peso corporal', mode: 'reps', bodyweight: true },
  { id: 'russian-twist', name: 'Russian twist', group: 'Core', equipment: 'Halteres', mode: 'reps' },
  { id: 'pallof-press', name: 'Pallof press', group: 'Core', equipment: 'Cabo', mode: 'reps', perSide: true },

  // Cardio
  { id: 'esteira', name: 'Esteira', group: 'Cardio', equipment: 'Máquina', mode: 'cardio' },
  { id: 'bike-ergometrica', name: 'Bike ergométrica', group: 'Cardio', equipment: 'Máquina', mode: 'cardio' },
  { id: 'eliptico', name: 'Elíptico', group: 'Cardio', equipment: 'Máquina', mode: 'cardio' },
  { id: 'escada', name: 'Escada', group: 'Cardio', equipment: 'Máquina', mode: 'cardio' },
  { id: 'remo-ergometro', name: 'Remo ergômetro', group: 'Cardio', equipment: 'Máquina', mode: 'cardio' },
  { id: 'corrida-rua', name: 'Corrida na rua', group: 'Cardio', equipment: 'Peso corporal', mode: 'cardio', bodyweight: true },
  { id: 'pular-corda', name: 'Pular corda', group: 'Cardio', equipment: 'Corda', mode: 'time' },
  { id: 'burpee', name: 'Burpee', group: 'Cardio', equipment: 'Peso corporal', mode: 'reps', bodyweight: true },

  // Corpo inteiro
  { id: 'kb-swing', name: 'Swing com kettlebell', group: 'Corpo inteiro', equipment: 'Kettlebell', mode: 'reps' },
  { id: 'thruster', name: 'Thruster', group: 'Corpo inteiro', equipment: 'Halteres', mode: 'reps' },
  { id: 'farmer-walk', name: 'Caminhada do fazendeiro', group: 'Corpo inteiro', equipment: 'Halteres', mode: 'time' },

  // Mobilidade
  { id: 'gato-camelo', name: 'Gato-camelo', group: 'Mobilidade', equipment: 'Peso corporal', mode: 'time', bodyweight: true },
  { id: 'alongamento-peitoral', name: 'Alongamento peitoral', group: 'Mobilidade', equipment: 'Peso corporal', mode: 'time', bodyweight: true, perSide: true },
  { id: 'alongamento-hamstrings', name: 'Alongamento de posterior', group: 'Mobilidade', equipment: 'Peso corporal', mode: 'time', bodyweight: true },
  { id: 'alongamento-quadril', name: 'Alongamento de quadril', group: 'Mobilidade', equipment: 'Peso corporal', mode: 'time', bodyweight: true },
  { id: 'mobilidade-ombro', name: 'Mobilidade de ombro', group: 'Mobilidade', equipment: 'Peso corporal', mode: 'time', bodyweight: true },
  { id: 'alongamento-panturrilha', name: 'Alongamento de panturrilha', group: 'Mobilidade', equipment: 'Peso corporal', mode: 'time', bodyweight: true, perSide: true },
];

const r = (
  exerciseId: string,
  sets: number,
  opts: Omit<RoutineExercise, 'exerciseId' | 'sets'>,
): RoutineExercise => ({ exerciseId, sets, ...opts });

export const DEFAULT_ROUTINES: Routine[] = [
  {
    id: 'upper-forca',
    name: 'Upper body: força',
    description: 'Peito, costas e braços para construir força e massa.',
    exercises: [
      r('supino-reto-barra', 4, { reps: 8, weight: 30, policy: 'linear' }),
      r('puxada-frontal', 3, { reps: 10, weight: 35, policy: 'double', repsMin: 8, repsMax: 12 }),
      r('remada-curvada-barra', 3, { reps: 10, weight: 25, policy: 'double', repsMin: 8, repsMax: 12 }),
      r('desenvolvimento-halteres', 3, { reps: 10, weight: 10, policy: 'linear' }),
      r('rosca-direta', 3, { reps: 12, weight: 12, policy: 'double', repsMin: 8, repsMax: 12 }),
      r('triceps-pulley', 3, { reps: 12, weight: 15, policy: 'double', repsMin: 8, repsMax: 12 }),
    ],
  },
  {
    id: 'cardio-masmorra',
    name: 'Cardio da masmorra',
    description: 'Resistência e HIIT para acelerar o metabolismo.',
    exercises: [
      r('esteira', 1, { minutes: 20, speed: 8, policy: 'off' }),
      r('bike-ergometrica', 1, { minutes: 15, speed: 20, policy: 'off' }),
      r('pular-corda', 3, { seconds: 60, policy: 'time' }),
      r('burpee', 3, { reps: 12, policy: 'double', repsMin: 8, repsMax: 15 }),
      r('prancha', 3, { seconds: 30, policy: 'time' }),
    ],
  },
  {
    id: 'mobilidade-cacador',
    name: 'Mobilidade do caçador',
    description: 'Recuperação, alongamento e mobilidade para todo o corpo.',
    exercises: [
      r('gato-camelo', 2, { seconds: 45, policy: 'time' }),
      r('alongamento-peitoral', 2, { seconds: 30, policy: 'time' }),
      r('alongamento-hamstrings', 2, { seconds: 30, policy: 'time' }),
      r('alongamento-quadril', 2, { seconds: 30, policy: 'time' }),
      r('mobilidade-ombro', 2, { seconds: 30, policy: 'time' }),
      r('prancha-lateral', 2, { seconds: 25, policy: 'time' }),
    ],
  },
];

export function allExercises(customExercises: Exercise[] = []): Exercise[] {
  return [...CATALOG, ...customExercises];
}

export function findExercise(id: string, customExercises: Exercise[] = []): Exercise | undefined {
  return CATALOG.find(e => e.id === id) ?? customExercises.find(e => e.id === id);
}

export function defaultTarget(exercise: Exercise): EntryTarget {
  if (exercise.mode === 'time') {
    return { sets: 3, seconds: 30, policy: 'time' };
  }
  if (exercise.mode === 'cardio') {
    return { sets: 1, minutes: 20, speed: 8, policy: 'off' };
  }
  return {
    sets: 3,
    reps: 10,
    weight: exercise.bodyweight ? 0 : 0,
    policy: 'double',
    repsMin: 8,
    repsMax: 12,
  };
}

export function targetFromRoutineExercise(re: RoutineExercise): EntryTarget {
  return {
    sets: Math.max(1, re.sets),
    reps: re.reps,
    weight: re.weight,
    seconds: re.seconds,
    minutes: re.minutes,
    speed: re.speed,
    policy: re.policy,
    repsMin: re.repsMin,
    repsMax: re.repsMax,
  };
}

export function estimateRoutineMinutes(routine: Routine): number {
  let minutes = 0;
  for (const re of routine.exercises) {
    if (re.minutes) {
      minutes += re.minutes * Math.max(1, re.sets);
    } else {
      minutes += Math.max(1, re.sets) * 2.5;
    }
  }
  return Math.max(5, Math.round(minutes));
}

export function routineSummary(routine: Routine, customExercises: Exercise[] = []) {
  const groups = new Set<string>();
  for (const re of routine.exercises) {
    const ex = findExercise(re.exerciseId, customExercises);
    if (ex) groups.add(ex.group);
  }
  return {
    exerciseCount: routine.exercises.length,
    totalSets: routine.exercises.reduce((sum, re) => sum + Math.max(1, re.sets), 0),
    minutes: estimateRoutineMinutes(routine),
    groups: [...groups].slice(0, 3).join(' · ') || 'Treino livre',
  };
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterExercises(exercises: Exercise[], query: string, group: string): Exercise[] {
  const q = normalizeText(query);
  return exercises.filter(ex => {
    if (group !== 'Todos' && ex.group !== group) return false;
    if (!q) return true;
    return normalizeText(ex.name).includes(q) || normalizeText(ex.group).includes(q) || normalizeText(ex.equipment).includes(q);
  });
}
