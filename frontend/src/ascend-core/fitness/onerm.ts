import type { WorkoutSet } from './types';

export const MAX_1RM_REPS = 12;

export type OneRMFormula = 'epley' | 'brzycki' | 'lombardi';

function isValid(weight: number, reps: number): boolean {
  return Number.isFinite(weight) && Number.isFinite(reps) && weight > 0 && reps >= 1 && reps <= MAX_1RM_REPS;
}

/** Epley: peso × (1 + reps / 30). */
export function epley(weight: number, reps: number): number {
  if (!isValid(weight, reps)) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

/** Brzycki: peso × 36 / (37 − reps). */
export function brzycki(weight: number, reps: number): number {
  if (!isValid(weight, reps)) return 0;
  if (reps === 1) return weight;
  return (weight * 36) / (37 - reps);
}

/** Lombardi: peso × reps^0,1. */
export function lombardi(weight: number, reps: number): number {
  if (!isValid(weight, reps)) return 0;
  if (reps === 1) return weight;
  return weight * Math.pow(reps, 0.1);
}

export function estimate1RM(weight: number, reps: number, formula: OneRMFormula = 'epley'): number {
  const raw = formula === 'brzycki' ? brzycki(weight, reps) : formula === 'lombardi' ? lombardi(weight, reps) : epley(weight, reps);
  return Math.round(raw * 10) / 10;
}

export function estimateSet1RM(set: Pick<WorkoutSet, 'w' | 'r'>, formula: OneRMFormula = 'epley'): number {
  return estimate1RM(Number(set.w ?? 0), Number(set.r ?? 0), formula);
}

export interface Best1RM {
  value: number;
  weight: number;
  reps: number;
}

/** Melhor 1RM estimado entre as séries informadas (ignora reps acima do limite de 12). */
export function bestSet1RM(sets: Array<Pick<WorkoutSet, 'w' | 'r'>>, formula: OneRMFormula = 'epley'): Best1RM | null {
  let best: Best1RM | null = null;
  for (const set of sets) {
    const weight = Number(set.w ?? 0);
    const reps = Number(set.r ?? 0);
    const value = estimate1RM(weight, reps, formula);
    if (value <= 0) continue;
    if (!best || value > best.value) {
      best = { value, weight, reps };
    }
  }
  return best;
}

export function format1RM(value: number): string {
  return `${formatKg(value)} kg`;
}

export function formatKg(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
}
