import { describe, expect, it } from 'vitest';
import type { EntryTarget, Exercise, Workout, WorkoutEntry, WorkoutSet } from './types';
import {
  computeVolume,
  detectPR,
  formatClock,
  formatDurationMinutes,
  lastDoneSets,
  lastWeight,
  prefillSets,
  setSummary,
  sortWorkouts,
} from './history';

const set = (partial: Partial<WorkoutSet>): WorkoutSet => ({ id: `s-${Math.random()}`, done: true, ...partial });

const entry = (exerciseId: string, sets: WorkoutSet[], mode: Exercise['mode'] = 'reps'): WorkoutEntry => ({
  exerciseId,
  name: exerciseId,
  group: 'Peito',
  mode,
  target: { sets: sets.length, reps: 8, weight: 40 },
  sets,
});

const workout = (id: string, finishedAt: number, entries: WorkoutEntry[]): Workout => ({
  id,
  name: 'Treino',
  routineId: null,
  startedAt: finishedAt - 3_600_000,
  finishedAt,
  durationMin: 60,
  totalVolumeKg: computeVolume(entries),
  entries,
});

describe('prefillSets', () => {
  it('pré-preenche séries de repetições com a carga da última sessão', () => {
    const target: EntryTarget = { sets: 3, reps: 8, weight: 40, policy: 'off' };
    const sets = prefillSets('reps', target, [set({ w: 35, r: 8 }), set({ w: 35, r: 7 })]);
    expect(sets).toHaveLength(3);
    expect(sets.every(s => !s.done)).toBe(true);
    expect(sets.map(s => s.w)).toEqual([35, 35, 35]);
    expect(sets.map(s => s.r)).toEqual([8, 8, 8]);

    const prescribed = prefillSets('reps', { ...target, policy: 'linear', weight: 42.5 }, [set({ w: 40, r: 8 })]);
    expect(prescribed.map(s => s.w)).toEqual([42.5, 42.5, 42.5]);
  });

  it('usa a meta quando não há histórico e limita a quantidade de séries', () => {
    const sets = prefillSets('reps', { sets: 2, reps: 10, weight: 25 }, []);
    expect(sets).toHaveLength(2);
    expect(sets[0].w).toBe(25);
    expect(sets[0].r).toBe(10);
    expect(prefillSets('reps', { sets: 99, reps: 5, weight: 10 }, [])).toHaveLength(12);
  });

  it('pré-preenche séries de tempo e cardio', () => {
    const time = prefillSets('time', { sets: 2, seconds: 45, policy: 'time' }, [set({ sec: 40, done: true })]);
    expect(time.map(s => s.sec)).toEqual([45, 45]);
    const cardio = prefillSets('cardio', { sets: 1, minutes: 20, speed: 8, policy: 'off' }, [set({ min: 25, speed: 10 })]);
    expect(cardio[0]).toMatchObject({ min: 25, speed: 10, done: false });
  });

  it('sem progressão automática mantém o peso realizado na última sessão', () => {
    const sets = prefillSets('reps', { sets: 2, reps: 10, weight: 30, policy: 'off' }, [set({ w: 36, r: 10 })]);
    expect(sets.map(s => s.w)).toEqual([36, 36]);
  });
});

describe('histórico', () => {
  const older = workout('w1', 1_000, [entry('supino', [set({ w: 30, r: 8 }), set({ w: 30, r: 8, done: false })])]);
  const newer = workout('w2', 2_000, [entry('supino', [set({ w: 32, r: 8 })]), entry('prancha', [set({ sec: 45 })], 'time')]);

  it('ordena por data de finalização e pega o treino mais recente', () => {
    expect(sortWorkouts([newer, older]).map(w => w.id)).toEqual(['w2', 'w1']);
    const last = lastDoneSets([older, newer], 'supino');
    expect(last).toHaveLength(1);
    expect(last[0].w).toBe(32);
    expect(lastWeight([older, newer], 'supino')).toBe(32);
    expect(lastDoneSets([older, newer], 'inexistente')).toEqual([]);
  });

  it('detecta PR de carga por 1RM estimado (primeira sessão é base)', () => {
    const supino: Pick<Exercise, 'id' | 'mode' | 'bodyweight'> = { id: 'supino', mode: 'reps' };
    const base = workout('base', 1_000, [entry('supino', [set({ w: 100, r: 5 })])]);

    expect(detectPR([], supino, set({ w: 100, r: 5 })).isPR).toBe(false);
    expect(detectPR([base], supino, set({ w: 100, r: 5 })).isPR).toBe(false);
    const pr = detectPR([base], supino, set({ w: 102.5, r: 5 }));
    expect(pr.isPR).toBe(true);
    expect(pr.kind).toBe('weight');
    expect(pr.previous).toBe(116.7);
    // repetições acima de 12 não entram no cálculo de 1RM
    expect(detectPR([base], supino, set({ w: 100, r: 13 })).isPR).toBe(false);
  });

  it('detecta PR de repetições no peso corporal', () => {
    const flexao: Pick<Exercise, 'id' | 'mode' | 'bodyweight'> = { id: 'flexao', mode: 'reps', bodyweight: true };
    const base = workout('base', 1_000, [entry('flexao', [set({ w: 0, r: 10 })])]);
    const pr = detectPR([base], flexao, set({ w: 0, r: 12 }));
    expect(pr.isPR).toBe(true);
    expect(pr.kind).toBe('reps');
    expect(pr.value).toBe(12);
    expect(detectPR([base], flexao, set({ w: 0, r: 10 })).isPR).toBe(false);
  });

  it('detecta PR de tempo e cardio', () => {
    const prancha: Pick<Exercise, 'id' | 'mode' | 'bodyweight'> = { id: 'prancha', mode: 'time', bodyweight: true };
    const esteira: Pick<Exercise, 'id' | 'mode' | 'bodyweight'> = { id: 'esteira', mode: 'cardio' };
    const base = workout('base', 1_000, [entry('prancha', [set({ sec: 30 })], 'time'), entry('esteira', [set({ min: 20, speed: 8 })], 'cardio')]);

    expect(detectPR([base], prancha, set({ sec: 35 }))).toMatchObject({ isPR: true, kind: 'time', value: 35, previous: 30 });
    expect(detectPR([base], prancha, set({ sec: 30 })).isPR).toBe(false);
    expect(detectPR([base], esteira, set({ min: 25, speed: 9 }))).toMatchObject({ isPR: true, kind: 'cardio', value: 25, previous: 20 });
    expect(detectPR([], prancha, set({ sec: 35 })).isPR).toBe(false);
  });
});

describe('resumos e utilitários', () => {
  it('resume séries por modo', () => {
    expect(setSummary(set({ w: 60, r: 10 }), 'reps')).toBe('60 kg × 10');
    expect(setSummary(set({ w: 0, r: 12 }), 'reps', true)).toBe('12 reps');
    expect(setSummary(set({ sec: 45 }), 'time', true)).toBe('45 s');
    expect(setSummary(set({ min: 20, speed: 8 }), 'cardio')).toBe('20 min · 8 km/h');
  });

  it('calcula volume apenas de séries concluídas com carga e reps', () => {
    const entries = [
      { sets: [set({ w: 40, r: 10 }), set({ w: 40, r: 5, done: false }), set({ sec: 30 })] },
      { sets: [set({ w: 20, r: 8 })] },
    ];
    expect(computeVolume(entries)).toBe(560);
    expect(computeVolume([])).toBe(0);
  });

  it('formata relógio e duração', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(65)).toBe('01:05');
    expect(formatClock(3661)).toBe('1:01:01');
    expect(formatDurationMinutes(42)).toBe('42 min');
    expect(formatDurationMinutes(75)).toBe('1h 15min');
  });
});
