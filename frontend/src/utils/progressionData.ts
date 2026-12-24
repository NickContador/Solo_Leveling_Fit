import { RegistroProgressoDia } from '../types';

/**
 * Generates or synchronizes progression records (up to 90 days or custom range) leading up to the current
 * hunter stats: Strength (Força), Agility (Velocidade/Agilidade), and Endurance (Resistência).
 */
export function gerarHistorico30Dias(
  currentForca: number,
  currentAgilidade: number,
  currentResistencia: number,
  diasAtras: number = 90
): RegistroProgressoDia[] {
  const lista: RegistroProgressoDia[] = [];
  const hoje = new Date();

  // Define realistic starting baselines roughly 30-40% lower than current stats
  const baseForca = Math.max(3, Math.floor(currentForca * 0.45));
  const baseAgilidade = Math.max(3, Math.floor(currentAgilidade * 0.45));
  const baseResistencia = Math.max(3, Math.floor(currentResistencia * 0.45));

  const totalDeltaForca = Math.max(1, currentForca - baseForca);
  const totalDeltaAgilidade = Math.max(1, currentAgilidade - baseAgilidade);
  const totalDeltaResistencia = Math.max(1, currentResistencia - baseResistencia);

  // Training day pattern (e.g. 4-5 days of training per week)
  const destaquesTreino = [
    'Descanso & Recuperação Bioenergética',
    'Treino A: Peitoral Pesado & Supino PR',
    'Treino B: Levantamento Terra & Dorsal',
    'Sessão HIIT & Agilidade de Combate',
    'Treino C: Agachamento Livre & Pernas',
    'Desafio CTF + Calistenia Tática',
    'Treino Superior Completo & Hipertrofia',
    'Circuito de Resistência & Core',
    'Treino de Velocidade e Sprint 100m',
    'Supino Reto & Desenvolvimento Militar',
  ];

  let acumuladoForca = baseForca;
  let acumuladoAgilidade = baseAgilidade;
  let acumuladoResistencia = baseResistencia;

  for (let i = diasAtras - 1; i >= 0; i--) {
    const dataObj = new Date(hoje);
    dataObj.setDate(hoje.getDate() - i);

    const diaNumero = diasAtras - i;
    const diaMes = dataObj.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    const isoData = dataObj.toISOString().split('T')[0];

    // Progression ratio from 0 to 1 with slight natural sigmoid/step curve
    const progressoRatio = (diaNumero - 1) / (diasAtras - 1);
    
    // Determine target values for this day
    let alvoForca = Math.round(baseForca + totalDeltaForca * Math.pow(progressoRatio, 0.95));
    let alvoAgilidade = Math.round(baseAgilidade + totalDeltaAgilidade * Math.pow(progressoRatio, 1.05));
    let alvoResistencia = Math.round(baseResistencia + totalDeltaResistencia * Math.pow(progressoRatio, 1.0));

    // Ensure last day strictly equals the current values
    if (i === 0) {
      alvoForca = currentForca;
      alvoAgilidade = currentAgilidade;
      alvoResistencia = currentResistencia;
    }

    // Daily gains
    const ganhoF = Math.max(0, alvoForca - acumuladoForca);
    const ganhoA = Math.max(0, alvoAgilidade - acumuladoAgilidade);
    const ganhoR = Math.max(0, alvoResistencia - acumuladoResistencia);

    acumuladoForca = alvoForca;
    acumuladoAgilidade = alvoAgilidade;
    acumuladoResistencia = alvoResistencia;

    const ehDiaTreino = (ganhoF + ganhoA + ganhoR > 0) || (diaNumero % 3 !== 0);
    const treinosCount = ehDiaTreino ? (diaNumero % 5 === 0 ? 2 : 1) : 0;
    const xpGanho = treinosCount * 120 + (ganhoF + ganhoA + ganhoR) * 35;

    const destaqueIdx = ehDiaTreino
      ? (diaNumero % (destaquesTreino.length - 1)) + 1
      : 0;

    lista.push({
      data: isoData,
      diaRotulo: diaMes.replace('.', ''),
      diaNumero,
      forca: acumuladoForca,
      agilidade: acumuladoAgilidade,
      resistencia: acumuladoResistencia,
      ganhoForca: ganhoF,
      ganhoAgilidade: ganhoA,
      ganhoResistencia: ganhoR,
      treinosRealizados: treinosCount,
      xpGanho,
      destaque: destaquesTreino[destaqueIdx],
    });
  }

  return lista;
}
