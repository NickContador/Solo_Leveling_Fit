import { describe, expect, it } from 'vitest';
import { CATALOG, DEFAULT_ROUTINES, MUSCLE_GROUPS, allExercises, defaultTarget, filterExercises, findExercise, routineSummary } from './catalog';
import type { Workout, WorkoutSet } from './types';
import { createActiveWorkoutFromRoutine, createFreestyleWorkout, finalizeWorkout, isSetFilled } from './workout';
import { useFitnessStore } from './store';

const set = (partial: Partial<WorkoutSet>): WorkoutSet => ({ id: `s-${Math.random()}`, done: true, ...partial });

describe('catálogo e rotinas', () => {
  it('tem ids únicos, grupos válidos e rotinas com exercícios existentes', () => {
    const ids = CATALOG.map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(CATALOG.length).toBeGreaterThanOrEqual(60);
    expect(CATALOG.every(e => (MUSCLE_GROUPS as readonly string[]).includes(e.group))).toBe(true);
    expect(DEFAULT_ROUTINES.length).toBeGreaterThanOrEqual(3);
    for (const routine of DEFAULT_ROUTINES) {
      expect(routine.exercises.length).toBeGreaterThan(0);
      for (const re of routine.exercises) {
        expect(findExercise(re.exerciseId), `${routine.id} -> ${re.exerciseId}`).toBeTruthy();
      }
    }
  });

  it('gera metas padrão por modo e filtra a biblioteca', () => {
    const supino = findExercise('supino-reto-barra')!;
    const prancha = findExercise('prancha')!;
    const esteira = findExercise('esteira')!;
    expect(defaultTarget(supino)).toMatchObject({ sets: 3, reps: 10, policy: 'double' });
    expect(defaultTarget(prancha)).toMatchObject({ sets: 3, seconds: 30, policy: 'time' });
    expect(defaultTarget(esteira)).toMatchObject({ sets: 1, minutes: 20, policy: 'off' });
    expect(filterExercises(allExercises(), 'supino', 'Peito').length).toBeGreaterThanOrEqual(3);
    expect(filterExercises(allExercises(), 'supino', 'Costas')).toHaveLength(0);
    expect(filterExercises(allExercises(), 'triceps', 'Todos').length).toBeGreaterThanOrEqual(4);
  });

  it('resume rotina para os cards', () => {
    const summary = routineSummary(DEFAULT_ROUTINES[0]);
    expect(summary.exerciseCount).toBe(6);
    expect(summary.totalSets).toBe(19);
    expect(summary.minutes).toBeGreaterThan(20);
    expect(summary.groups).toContain('Peito');
  });
});

describe('sessão de treino', () => {
  const history: Workout[] = [
    {
      id: 'w1',
      name: 'Upper body: força',
      routineId: 'upper-forca',
      startedAt: 1_000,
      finishedAt: 2_000,
      durationMin: 40,
      totalVolumeKg: 0,
      entries: [
        {
          exerciseId: 'supino-reto-barra',
          name: 'Supino reto com barra',
          group: 'Peito',
          mode: 'reps',
          target: { sets: 4, reps: 8, weight: 30, policy: 'linear' },
          sets: [set({ w: 40, r: 8 }), set({ w: 40, r: 8 }), set({ w: 40, r: 8 })],
        },
      ],
    },
  ];

  it('cria treino a partir da rotina com pré-preenchimento e progressão', () => {
    const active = createActiveWorkoutFromRoutine(DEFAULT_ROUTINES[0], [], []);
    expect(active.name).toBe('Upper body: força');
    expect(active.entries).toHaveLength(6);
    const supino = active.entries[0];
    expect(supino.exercise.id).toBe('supino-reto-barra');
    expect(supino.target).toMatchObject({ sets: 4, reps: 8, weight: 30 });
    expect(supino.sets).toHaveLength(4);
    expect(supino.sets.every(s => s.w === 30 && s.r === 8 && !s.done)).toBe(true);

    const next = createActiveWorkoutFromRoutine(DEFAULT_ROUTINES[0], [], history);
    const nextSupino = next.entries[0];
    // linear: bateu 8 reps com 40 kg -> próximo peso 42,5 kg já pré-preenchido
    expect(nextSupino.target.weight).toBe(42.5);
    expect(nextSupino.sets.every(s => s.w === 42.5 && s.r === 8)).toBe(true);
  });

  it('cria treino livre vazio', () => {
    const free = createFreestyleWorkout();
    expect(free.routineId).toBeNull();
    expect(free.entries).toEqual([]);
  });

  it('valida séries preenchidas', () => {
    expect(isSetFilled('reps', set({ w: 20, r: 8 }))).toBe(true);
    expect(isSetFilled('reps', set({ r: 8 }))).toBe(false);
    expect(isSetFilled('reps', set({ w: 20, r: 0 }))).toBe(false);
    expect(isSetFilled('time', set({ sec: 30 }))).toBe(true);
    expect(isSetFilled('time', set({ sec: 0 }))).toBe(false);
    expect(isSetFilled('cardio', set({ min: 10 }))).toBe(true);
    expect(isSetFilled('cardio', set({ speed: 8 }))).toBe(false);
  });

  it('finaliza somente séries concluídas e calcula volume/duração', () => {
    const active = createActiveWorkoutFromRoutine(DEFAULT_ROUTINES[0], [], []);
    expect(finalizeWorkout(active)).toBeNull();

    active.entries[0].sets[0] = { ...active.entries[0].sets[0], done: true, w: 30, r: 8 };
    active.entries[0].sets[1] = { ...active.entries[0].sets[1], done: false };
    const finished = finalizeWorkout(active, active.startedAt + 25 * 60_000);
    expect(finished).not.toBeNull();
    expect(finished?.entries).toHaveLength(1);
    expect(finished?.entries[0].sets).toHaveLength(1);
    expect(finished?.totalVolumeKg).toBe(240);
    expect(finished?.durationMin).toBe(25);
  });
});

describe('store de treinos', () => {
  it('inicia rotina, conclui série com PR, desmarca sem perder rewarded e finaliza', () => {
    // estado limpo para o teste (sem localStorage em ambiente node)
    useFitnessStore.setState({
      workouts: [],
      active: null,
      customExercises: [],
      routines: DEFAULT_ROUTINES,
      settings: { restSec: 90, keepAwake: true, sound: true },
    });

    expect(useFitnessStore.getState().startRoutine('upper-forca')).toBe(true);
    const active = useFitnessStore.getState().active!;
    expect(active.entries.length).toBe(6);

    const entryId = active.entries[0].id;
    const setId = active.entries[0].sets[0].id;

    // preenche e conclui a primeira série
    useFitnessStore.getState().updateSet(entryId, setId, { w: 40, r: 8 });
    const first = useFitnessStore.getState().completeSet(entryId, setId);
    expect(first).toMatchObject({ completed: true, isPR: false, firstTime: true });
    let doneSet = useFitnessStore.getState().active!.entries[0].sets[0];
    expect(doneSet.done).toBe(true);
    expect(doneSet.rewarded).toBe(true);
    expect(useFitnessStore.getState().active!.entries[0].sets[1].w).toBe(30);

    // desmarcar e marcar de novo não concede XP de novo
    const undo = useFitnessStore.getState().completeSet(entryId, setId);
    expect(undo.completed).toBe(false);
    doneSet = useFitnessStore.getState().active!.entries[0].sets[0];
    expect(doneSet.done).toBe(false);
    expect(doneSet.rewarded).toBe(true);
    const again = useFitnessStore.getState().completeSet(entryId, setId);
    expect(again).toMatchObject({ completed: true, firstTime: false });

    // conclui todas as séries do supino para criar base de PR
    const current = useFitnessStore.getState().active!;
    const sets = current.entries[0].sets;
    for (const s of sets.slice(1)) {
      useFitnessStore.getState().updateSet(entryId, s.id, { w: 40, r: 8 });
      useFitnessStore.getState().completeSet(entryId, s.id);
    }

    // adiciona série extra e bate recorde de 1RM (45 kg x 8 > 40 kg x 8)
    useFitnessStore.getState().addSet(entryId);
    const extraSets = useFitnessStore.getState().active!.entries[0].sets;
    const extraId = extraSets[extraSets.length - 1].id;
    useFitnessStore.getState().updateSet(entryId, extraId, { w: 45, r: 8 });
    const pr = useFitnessStore.getState().completeSet(entryId, extraId);
    // primeira sessão do exercício: não há PR ainda (estabelece base)
    expect(pr.isPR).toBe(false);

    const finished = useFitnessStore.getState().finishWorkout();
    expect(finished).not.toBeNull();
    expect(finished?.totalVolumeKg).toBe(40 * 8 * 4 + 45 * 8);
    expect(useFitnessStore.getState().active).toBeNull();
    expect(useFitnessStore.getState().workouts).toHaveLength(1);

    // segunda sessão: progressão linear aumenta o peso e 45.5 kg x 8 vira PR
    useFitnessStore.getState().startRoutine('upper-forca');
    const second = useFitnessStore.getState().active!;
    const e2 = second.entries[0].id;
    const firstSet = second.entries[0].sets[0];
    expect(firstSet.w).toBe(47.5);
    useFitnessStore.getState().updateSet(e2, firstSet.id, { w: 47.5, r: 8 });
    const secondPr = useFitnessStore.getState().completeSet(e2, firstSet.id);
    expect(secondPr.isPR).toBe(true);
    expect(secondPr.prKind).toBe('weight');

    useFitnessStore.getState().cancelWorkout();
    expect(useFitnessStore.getState().active).toBeNull();
  });

  it('adiciona exercício personalizado e exporta/importa backup', () => {
    useFitnessStore.setState({
      workouts: [],
      active: null,
      customExercises: [],
      routines: DEFAULT_ROUTINES,
      settings: { restSec: 90, keepAwake: true, sound: true },
    });
    useFitnessStore.getState().startFreestyle();
    const custom = useFitnessStore.getState().addCustomExercise({
      name: 'Rosca inversa na polia',
      group: 'Braços',
      equipment: 'Cabo',
      mode: 'reps',
    });
    expect(custom?.id).toMatch(/^custom-rosca-inversa-na-polia-/);
    expect(useFitnessStore.getState().customExercises).toHaveLength(1);
    useFitnessStore.getState().addExercise(custom!);
    expect(useFitnessStore.getState().active?.entries).toHaveLength(1);
    // não duplica o mesmo exercício na sessão
    useFitnessStore.getState().addExercise(custom!);
    expect(useFitnessStore.getState().active?.entries).toHaveLength(1);

    const entryId = useFitnessStore.getState().active!.entries[0].id;
    const setId = useFitnessStore.getState().active!.entries[0].sets[0].id;
    useFitnessStore.getState().updateSet(entryId, setId, { w: 12.5, r: 10 });
    useFitnessStore.getState().completeSet(entryId, setId);
    useFitnessStore.getState().finishWorkout();

    const backup = useFitnessStore.getState().exportFitness();
    expect(backup.version).toBe(1);
    expect(backup.workouts).toHaveLength(1);

    useFitnessStore.setState({ workouts: [], active: null, customExercises: [], routines: DEFAULT_ROUTINES });
    const res = useFitnessStore.getState().importFitness(backup);
    expect(res.ok).toBe(true);
    expect(useFitnessStore.getState().workouts).toHaveLength(1);
    expect(useFitnessStore.getState().customExercises).toHaveLength(1);

    expect(useFitnessStore.getState().importFitness(null).ok).toBe(false);
    expect(useFitnessStore.getState().importFitness({ foo: 'bar' }).ok).toBe(false);
  });
});
