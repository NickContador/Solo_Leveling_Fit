import { ShadowGhost, SessaoTreino } from '../types';

export const SHADOW_GHOSTS: ShadowGhost[] = [
  {
    id: 'ghost_e_7f2a',
    codinome: 'Sombra #7F2A',
    hashAnonimo: 'usr_anon_8e19a4',
    rank: 'E',
    nivel: 3,
    tituloRank: 'Iniciante (E-Rank)',
    especialidade: 'Treino de Base & Adaptação',
    rotinaSugeridaId: 'rotina_full_body',
    duracaoAlvoSegundos: 30 * 60, // 30 min
    volumeAlvoKg: 3200,
    seriesAlvo: 12,
    xpBonusVitoria: 150,
    notaDesempenho: 'Ritmo cadenciado: séries lineares de adaptação com foco em técnica.',
    checkpoints: [
      { progressoTempo: 0, fracaoVolume: 0, label: 'Início' },
      { progressoTempo: 0.2, fracaoVolume: 0.14, label: 'Aquecimento' },
      { progressoTempo: 0.45, fracaoVolume: 0.42, label: 'Compostos' },
      { progressoTempo: 0.75, fracaoVolume: 0.78, label: 'Acessórios' },
      { progressoTempo: 1, fracaoVolume: 1, label: 'Final' },
    ],
  },
  {
    id: 'ghost_d_409b',
    codinome: 'Espectro #409B',
    hashAnonimo: 'usr_anon_3c91f0',
    rank: 'D',
    nivel: 8,
    tituloRank: 'Atleta (D-Rank)',
    especialidade: 'Push Hipertrofia (Peito & Ombros)',
    rotinaSugeridaId: 'rotina_ppl_push',
    duracaoAlvoSegundos: 38 * 60, // 38 min
    volumeAlvoKg: 5400,
    seriesAlvo: 16,
    xpBonusVitoria: 220,
    notaDesempenho: 'Aceleração progressiva na metade do treino com drop-set final.',
    checkpoints: [
      { progressoTempo: 0, fracaoVolume: 0, label: 'Início' },
      { progressoTempo: 0.18, fracaoVolume: 0.12, label: 'Aquecimento' },
      { progressoTempo: 0.45, fracaoVolume: 0.48, label: 'Pico Supino' },
      { progressoTempo: 0.78, fracaoVolume: 0.84, label: 'Ombros/Tríceps' },
      { progressoTempo: 1, fracaoVolume: 1, label: 'Final' },
    ],
  },
  {
    id: 'ghost_c_k81x',
    codinome: 'Fantasma #K81X',
    hashAnonimo: 'usr_anon_b52d11',
    rank: 'C',
    nivel: 15,
    tituloRank: 'Guerreiro (C-Rank)',
    especialidade: 'Pull Densidade (Costas & Bíceps)',
    rotinaSugeridaId: 'rotina_ppl_pull',
    duracaoAlvoSegundos: 45 * 60, // 45 min
    volumeAlvoKg: 8200,
    seriesAlvo: 18,
    xpBonusVitoria: 320,
    notaDesempenho: 'Alto volume em remadas e puxadas pesadas sem perda de cadência.',
    checkpoints: [
      { progressoTempo: 0, fracaoVolume: 0, label: 'Início' },
      { progressoTempo: 0.15, fracaoVolume: 0.13, label: 'Ativação' },
      { progressoTempo: 0.42, fracaoVolume: 0.46, label: 'Terra/Remada' },
      { progressoTempo: 0.72, fracaoVolume: 0.79, label: 'Puxadas' },
      { progressoTempo: 1, fracaoVolume: 1, label: 'Final' },
    ],
  },
  {
    id: 'ghost_b_m03z',
    codinome: 'Vulto #M03Z',
    hashAnonimo: 'usr_anon_7a04c9',
    rank: 'B',
    nivel: 24,
    tituloRank: 'Campeão (B-Rank)',
    especialidade: 'Lower Body Volume Brutal',
    rotinaSugeridaId: 'rotina_ppl_legs',
    duracaoAlvoSegundos: 50 * 60, // 50 min
    volumeAlvoKg: 11200,
    seriesAlvo: 20,
    xpBonusVitoria: 450,
    notaDesempenho: 'Explosão massiva de tonelagem em agachamento e leg press.',
    checkpoints: [
      { progressoTempo: 0, fracaoVolume: 0, label: 'Início' },
      { progressoTempo: 0.16, fracaoVolume: 0.15, label: 'Mobilidade' },
      { progressoTempo: 0.44, fracaoVolume: 0.52, label: 'Agachamento' },
      { progressoTempo: 0.75, fracaoVolume: 0.85, label: 'Leg/Cadeira' },
      { progressoTempo: 1, fracaoVolume: 1, label: 'Final' },
    ],
  },
  {
    id: 'ghost_a_994q',
    codinome: 'Valquíria #994Q',
    hashAnonimo: 'usr_anon_f12e88',
    rank: 'A',
    nivel: 37,
    tituloRank: 'Mestre (A-Rank)',
    especialidade: 'Sobrecarga Extrema Superior',
    rotinaSugeridaId: 'rotina_upper',
    duracaoAlvoSegundos: 52 * 60,
    volumeAlvoKg: 14800,
    seriesAlvo: 22,
    xpBonusVitoria: 600,
    notaDesempenho: 'Densidade de elite com descansos curtos e cargas acima de 85% 1RM.',
    checkpoints: [
      { progressoTempo: 0, fracaoVolume: 0, label: 'Início' },
      { progressoTempo: 0.14, fracaoVolume: 0.14, label: 'Preparação' },
      { progressoTempo: 0.4, fracaoVolume: 0.45, label: 'Força Máxima' },
      { progressoTempo: 0.72, fracaoVolume: 0.8, label: 'Hipertrofia' },
      { progressoTempo: 1, fracaoVolume: 1, label: 'Final' },
    ],
  },
  {
    id: 'ghost_s_001',
    codinome: 'Monarca #S001',
    hashAnonimo: 'usr_anon_0000s1',
    rank: 'S',
    nivel: 58,
    tituloRank: 'Lenda Suprema (S-Rank)',
    especialidade: 'Protocolo Titã Total',
    rotinaSugeridaId: 'rotina_ppl_legs',
    duracaoAlvoSegundos: 58 * 60,
    volumeAlvoKg: 19500,
    seriesAlvo: 25,
    xpBonusVitoria: 900,
    notaDesempenho: 'Registro anônimo topo de ranking: volume constante do primeiro ao último minuto.',
    checkpoints: [
      { progressoTempo: 0, fracaoVolume: 0, label: 'Início' },
      { progressoTempo: 0.2, fracaoVolume: 0.2, label: 'Bloco I' },
      { progressoTempo: 0.5, fracaoVolume: 0.54, label: 'Bloco II' },
      { progressoTempo: 0.8, fracaoVolume: 0.86, label: 'Bloco III' },
      { progressoTempo: 1, fracaoVolume: 1, label: 'Final' },
    ],
  },
];

/**
 * Gera um Shadow Ghost dinâmico baseado na melhor sessão do próprio histórico do usuário.
 */
export function criarGhostProprioMelhorSessao(
  sessoesHistorico: SessaoTreino[],
  nivelAtual: number
): ShadowGhost | null {
  const finalizadas = sessoesHistorico.filter(s => s.finalizado && s.volumeTotalKg > 0);
  if (finalizadas.length === 0) return null;

  const melhor = [...finalizadas].sort((a, b) => b.volumeTotalKg - a.volumeTotalKg)[0];
  const volumeMeta = Math.round(melhor.volumeTotalKg * 1.05); // +5% overload challenge
  const duracao = Math.max(20 * 60, melhor.tempoTotalSegundos || 40 * 60);

  return {
    id: `ghost_self_${melhor.id}`,
    codinome: 'Seu Eco #PR-MAX',
    hashAnonimo: 'self_shadow_record',
    rank: nivelAtual >= 50 ? 'S' : nivelAtual >= 30 ? 'A' : nivelAtual >= 20 ? 'B' : nivelAtual >= 10 ? 'C' : nivelAtual >= 5 ? 'D' : 'E',
    nivel: nivelAtual,
    tituloRank: 'Seu Melhor Histórico (+5%)',
    especialidade: melhor.nome,
    rotinaSugeridaId: melhor.rotinaId,
    duracaoAlvoSegundos: duracao,
    volumeAlvoKg: volumeMeta,
    seriesAlvo: Math.max(8, melhor.totalSeries || 15),
    xpBonusVitoria: Math.max(180, Math.round(volumeMeta / 35)),
    notaDesempenho: `Baseado na sua melhor sessão (${melhor.volumeTotalKg.toLocaleString('pt-BR')} kg) com +5% de sobrecarga.`,
    checkpoints: [
      { progressoTempo: 0, fracaoVolume: 0, label: 'Início' },
      { progressoTempo: 0.2, fracaoVolume: 0.16, label: '20%' },
      { progressoTempo: 0.5, fracaoVolume: 0.5, label: '50%' },
      { progressoTempo: 0.8, fracaoVolume: 0.82, label: '80%' },
      { progressoTempo: 1, fracaoVolume: 1, label: 'Meta' },
    ],
  };
}
