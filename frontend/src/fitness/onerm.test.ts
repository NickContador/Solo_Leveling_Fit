import { describe, expect, it } from 'vitest';
import { MAX_1RM_REPS, bestSet1RM, brzycki, epley, estimate1RM, estimateSet1RM, format1RM, formatKg, lombardi } from './onerm';

describe('onerm', () => {
  it('calcula Epley, Brzycki e Lombardi', () => {
    expect(estimate1RM(100, 5, 'epley')).toBe(116.7);
    expect(estimate1RM(100, 5, 'brzycki')).toBe(112.5);
    expect(estimate1RM(100, 5, 'lombardi')).toBe(117.5);
    expect(epley(100, 5)).toBeCloseTo(116.666, 2);
    expect(brzycki(100, 5)).toBe(112.5);
    expect(lombardi(100, 5)).toBeCloseTo(117.46, 1);
  });

  it('retorna a própria carga para 1 repetição', () => {
    expect(estimate1RM(120, 1, 'epley')).toBe(120);
    expect(estimate1RM(120, 1, 'brzycki')).toBe(120);
    expect(estimate1RM(120, 1, 'lombardi')).toBe(120);
  });

  it('ignora valores inválidos e repetições acima do limite', () => {
    expect(MAX_1RM_REPS).toBe(12);
    expect(estimate1RM(100, 0)).toBe(0);
    expect(estimate1RM(0, 5)).toBe(0);
    expect(estimate1RM(-10, 5)).toBe(0);
    expect(estimate1RM(100, 13)).toBe(0);
    expect(estimate1RM(100, Number.NaN)).toBe(0);
    expect(estimateSet1RM({})).toBe(0);
    expect(estimateSet1RM({ w: 80, r: 8 })).toBeGreaterThan(0);
  });

  it('encontra a melhor série elegível', () => {
    const best = bestSet1RM([
      { w: 100, r: 5 },
      { w: 90, r: 10 },
      { w: 150, r: 15 },
      { r: 10 },
    ]);
    expect(best).not.toBeNull();
    expect(best?.value).toBe(120);
    expect(best?.weight).toBe(90);
    expect(best?.reps).toBe(10);
    expect(bestSet1RM([])).toBeNull();
  });

  it('formata kg e 1RM em pt-BR', () => {
    expect(formatKg(100)).toBe('100');
    expect(formatKg(32.5)).toBe('32,5');
    expect(formatKg(32.04)).toBe('32');
    expect(format1RM(116.7)).toBe('116,7 kg');
  });
});
