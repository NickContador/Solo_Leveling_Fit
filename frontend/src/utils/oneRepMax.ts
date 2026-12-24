/**
 * One Rep Max (1RM) estimation algorithms and percentage breakdowns
 */

export interface Formula1RMResult {
  epley: number;
  brzycki: number;
  lombardi: number;
  mediaEstimada: number;
}

export interface PercentualCarga {
  percentual: number;
  cargaKg: number;
  repsEstimadas: string;
  zonaTreino: 'Força Máxima' | 'Força & Potência' | 'Hipertrofia Ideal' | 'Resistência Muscular';
}

export function calcular1RM(pesoKg: number, repeticoes: number): Formula1RMResult {
  if (pesoKg <= 0 || repeticoes <= 0) {
    return { epley: 0, brzycki: 0, lombardi: 0, mediaEstimada: 0 };
  }

  if (repeticoes === 1) {
    return {
      epley: Math.round(pesoKg),
      brzycki: Math.round(pesoKg),
      lombardi: Math.round(pesoKg),
      mediaEstimada: Math.round(pesoKg),
    };
  }

  // Epley formula: 1RM = peso * (1 + reps / 30)
  const epley = pesoKg * (1 + repeticoes / 30);

  // Brzycki formula: 1RM = peso / (1.0278 - 0.0278 * reps) (or peso * 36 / (37 - reps))
  const brzycki = repeticoes < 37 ? (pesoKg * 36) / (37 - repeticoes) : epley;

  // Lombardi formula: 1RM = peso * reps^0.10
  const lombardi = pesoKg * Math.pow(repeticoes, 0.10);

  const media = (epley + brzycki + lombardi) / 3;

  return {
    epley: Math.round(epley * 10) / 10,
    brzycki: Math.round(brzycki * 10) / 10,
    lombardi: Math.round(lombardi * 10) / 10,
    mediaEstimada: Math.round(media),
  };
}

export function gerarTabelaPercentuais(estimativa1RM: number): PercentualCarga[] {
  if (estimativa1RM <= 0) return [];

  const percentuais = [
    { p: 100, reps: '1 rep', zona: 'Força Máxima' as const },
    { p: 95, reps: '1-2 reps', zona: 'Força Máxima' as const },
    { p: 90, reps: '3-4 reps', zona: 'Força & Potência' as const },
    { p: 85, reps: '5-6 reps', zona: 'Força & Potência' as const },
    { p: 80, reps: '7-8 reps', zona: 'Hipertrofia Ideal' as const },
    { p: 75, reps: '9-10 reps', zona: 'Hipertrofia Ideal' as const },
    { p: 70, reps: '11-12 reps', zona: 'Hipertrofia Ideal' as const },
    { p: 65, reps: '13-15 reps', zona: 'Resistência Muscular' as const },
    { p: 60, reps: '16-20 reps', zona: 'Resistência Muscular' as const },
    { p: 50, reps: '20+ reps', zona: 'Resistência Muscular' as const },
  ];

  return percentuais.map(item => ({
    percentual: item.p,
    cargaKg: Math.round((estimativa1RM * item.p) / 100 * 2) / 2, // Rounded to nearest 0.5kg
    repsEstimadas: item.reps,
    zonaTreino: item.zona,
  }));
}
