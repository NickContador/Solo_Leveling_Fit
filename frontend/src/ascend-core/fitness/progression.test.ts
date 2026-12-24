import { describe, expect, it } from 'vitest';
import type { EntryTarget, Exercise, Workout, WorkoutEntry, WorkoutSet } from './types';
import { roundWeight, sessionsMissedTarget, suggestForExercise, suggestProgression } from './progression';

const set = (partial: Partial<WorkoutSet>): WorkoutSet => ({ id: `s-${Math.random()}`, done: true, ...partial });
const reps = (weight: number, r: number, count = 3) => Array.from({ length: count }, () => set({ w: weight, r }));

const entry = (exerciseId: string, sets: WorkoutSet[], mode: Exercise['mode'] = 'reps', target?: Partial<EntryTarget>): WorkoutEntry => ({
  exerciseId,
  name: exerciseId,
  group: 'Peito',
  mode,
  target: { sets: sets.length, reps: 8, weight: 30, ...target },
  sets,
});

const workout = (id: string, finishedAt: number, entries: WorkoutEntry[]): Workout => ({
  id,
  name: 'Treino',
  routineId: null,
  startedAt: finishedAt - 1_800_000,
  finishedAt,
  durationMin: 30,
  totalVolumeKg: 0,
  entries,
});

describe('suggestProgression — linear', () => {
  const target: EntryTarget = { sets: 3, reps: 8, weight: 30, policy: 'linear' };

  it('aumenta a carga quando todas as séries batem as repetições', () => {
    const res = suggestProgression({ mode: 'reps', target, lastSets: reps(30, 8) });
    expect(res.progressed).toBe(true);
    expect(res.deload).toBe(false);
    expect(res.target.weight).toBe(32.5);
    expect(res.target.reps).toBe(8);
    expect(res.reason).toContain('32,5 kg');
  });

  it('usa a carga realmente levantada, não a carga antiga da rotina', () => {
    const res = suggestProgression({ mode: 'reps', target, lastSets: reps(35, 8) });
    expect(res.target.weight).toBe(37.5);
  });

  it('mantém a carga quando não bate as repetições', () => {
    const res = suggestProgression({ mode: 'reps', target, lastSets: reps(32, 7) });
    expect(res.progressed).toBe(false);
    expect(res.target.weight).toBe(32);
    expect(res.target.reps).toBe(8);
  });

  it('aplica deload de 10% após 3 falhas seguidas', () => {
    const res = suggestProgression({ mode: 'reps', target: { ...target, weight: 40 }, lastSets: reps(40, 5), consecutiveFailures: 3 });
    expect(res.deload).toBe(true);
    expect(res.target.weight).toBe(36);
    expect(res.reason).toContain('Deload');
  });

  it('em peso corporal aumenta a meta de repetições', () => {
    const res = suggestProgression({ mode: 'reps', target: { sets: 3, reps: 10, weight: 0, policy: 'linear' }, lastSets: reps(0, 10), bodyweight: true });
    expect(res.progressed).toBe(true);
    expect(res.target.reps).toBe(11);
  });
});

describe('suggestProgression — double', () => {
  const target: EntryTarget = { sets: 3, reps: 8, weight: 35, policy: 'double', repsMin: 8, repsMax: 12 };

  it('bateu o topo da faixa: sobe carga e volta ao mínimo', () => {
    const res = suggestProgression({ mode: 'reps', target, lastSets: reps(35, 12) });
    expect(res.progressed).toBe(true);
    expect(res.target.weight).toBe(37.5);
    expect(res.target.reps).toBe(8);
  });

  it('bateu a base: sobe 1 repetição mantendo a carga', () => {
    const res = suggestProgression({ mode: 'reps', target, lastSets: reps(35, 8) });
    expect(res.progressed).toBe(true);
    expect(res.target.reps).toBe(9);
    expect(res.target.weight).toBe(35);
  });

  it('não bateu a base: mantém a meta e a carga', () => {
    const res = suggestProgression({ mode: 'reps', target, lastSets: reps(35, 7) });
    expect(res.progressed).toBe(false);
    expect(res.target.reps).toBe(8);
    expect(res.target.weight).toBe(35);
  });

  it('aplica deload após 3 falhas', () => {
    const res = suggestProgression({ mode: 'reps', target, lastSets: reps(35, 6), consecutiveFailures: 3 });
    expect(res.deload).toBe(true);
    expect(res.target.weight).toBe(31.5);
  });

  it('em peso corporal expande a faixa de repetições', () => {
    const res = suggestProgression({
      mode: 'reps',
      target: { sets: 3, reps: 8, weight: 0, policy: 'double', repsMin: 8, repsMax: 12 },
      lastSets: reps(0, 12),
      bodyweight: true,
    });
    expect(res.target.repsMin).toBe(9);
    expect(res.target.repsMax).toBe(13);
    expect(res.target.reps).toBe(9);
  });
});

describe('suggestProgression — time, off e casos sem histórico', () => {
  it('aumenta 5s quando todas as séries batem o tempo', () => {
    const target: EntryTarget = { sets: 3, seconds: 30, policy: 'time' };
    const res = suggestProgression({ mode: 'time', target, lastSets: [set({ sec: 30 }), set({ sec: 32 })] });
    expect(res.progressed).toBe(true);
    expect(res.target.seconds).toBe(35);
  });

  it('mantém o tempo quando falha e faz deload após 3 falhas', () => {
    const target: EntryTarget = { sets: 3, seconds: 60, policy: 'time' };
    const fail = suggestProgression({ mode: 'time', target, lastSets: [set({ sec: 40 })] });
    expect(fail.progressed).toBe(false);
    expect(fail.target.seconds).toBe(60);

    const deload = suggestProgression({ mode: 'time', target, lastSets: [set({ sec: 40 })], consecutiveFailures: 3 });
    expect(deload.deload).toBe(true);
    expect(deload.target.seconds).toBe(55);
  });

  it('não sugere nada para política off ou sem histórico', () => {
    const target: EntryTarget = { sets: 3, reps: 10, weight: 20, policy: 'off' };
    const off = suggestProgression({ mode: 'reps', target, lastSets: reps(20, 10) });
    expect(off.target).toEqual(target);
    expect(off.reason).toContain('manual');

    const linear: EntryTarget = { ...target, policy: 'linear' };
    const empty = suggestProgression({ mode: 'reps', target: linear, lastSets: [] });
    expect(empty.target).toEqual(linear);
    expect(empty.reason).toContain('Primeira sessão');
  });

  it('arredonda cargas para múltiplos de 0,5 kg', () => {
    expect(roundWeight(31.26)).toBe(31.5);
    expect(roundWeight(-3)).toBe(0);
  });
});

describe('sessionsMissedTarget e suggestForExercise', () => {
  const target: EntryTarget = { sets: 3, reps: 8, weight: 30, policy: 'linear' };

  it('conta falhas consecutivas a partir do treino mais recente', () => {
    const w1 = workout('w1', 1_000, [entry('supino', reps(30, 8))]);
    const w2 = workout('w2', 2_000, [entry('supino', reps(30, 6))]);
    const w3 = workout('w3', 3_000, [entry('supino', reps(30, 7))]);
    expect(sessionsMissedTarget([w1, w2, w3], 'supino', target)).toBe(2);
    expect(sessionsMissedTarget([w1, w2, w3], 'inexistente', target)).toBe(0);
    // último treino bateu a meta -> zera falhas
    const w4 = workout('w4', 4_000, [entry('supino', reps(30, 8))]);
    expect(sessionsMissedTarget([w1, w2, w3, w4], 'supino', target)).toBe(0);
  });

  it('integra histórico + progressão para um exercício', () => {
    const exercise: Exercise = { id: 'supino', name: 'Supino', group: 'Peito', equipment: 'Barra', mode: 'reps' };
    const history = [workout('w1', 1_000, [entry('supino', reps(40, 8))])];
    const res = suggestForExercise(history, exercise, target);
    expect(res.target.weight).toBe(42.5);
    expect(res.progressed).toBe(true);
  });
});
