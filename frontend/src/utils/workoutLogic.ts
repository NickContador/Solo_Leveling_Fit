import {
  DetalhesCalculoXP,
  ModoApp,
  RecompensaTreinoHunter,
  RecordePessoalInfo,
  SessaoTreino,
} from '../types';
import { calcular1RM } from './oneRepMax';

export const gerarId = (prefixo = 'id'): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefixo}_${crypto.randomUUID()}`;
  }
  return `${prefixo}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
};

export const normalizarCargaKg = (valor: number): number => {
  if (!Number.isFinite(valor) || valor < 0) return 0;
  return Math.min(2000, Math.round(valor * 100) / 100);
};

export const normalizarRepeticoes = (valor: number): number => {
  if (!Number.isFinite(valor) || valor < 0) return 0;
  return Math.min(500, Math.floor(valor));
};

export const normalizarRpe = (valor: number): number => {
  if (!Number.isFinite(valor)) return 8;
  return Math.min(10, Math.max(6, Math.round(valor * 2) / 2));
};

export const getHunterRankInfo = (nivel: number) => {
  if (nivel < 5) return { rank: 'E', titulo: 'Iniciante (E-Rank)', cor: '#94a3b8' };
  if (nivel < 10) return { rank: 'D', titulo: 'Atleta (D-Rank)', cor: '#38bdf8' };
  if (nivel < 20) return { rank: 'C', titulo: 'Guerreiro (C-Rank)', cor: '#a855f7' };
  if (nivel < 30) return { rank: 'B', titulo: 'Campeão (B-Rank)', cor: '#ec4899' };
  if (nivel < 50) return { rank: 'A', titulo: 'Mestre (A-Rank)', cor: '#f97316' };
  return { rank: 'S', titulo: 'Lenda Suprema (S-Rank)', cor: '#f59e0b' };
};

const RPE_POR_TIPO: Record<string, number> = {
  falha: 10,
  drop: 9,
  aquecimento: 5,
};

function resolverRpeSerie(serie: { rpe?: number; tipo?: string }, normalizar = false): number {
  if (serie.rpe && serie.rpe > 0) {
    return normalizar ? normalizarRpe(serie.rpe) : serie.rpe;
  }
  return RPE_POR_TIPO[serie.tipo || ''] ?? 7.5;
}

function resumirSessaoBasica(sessao: SessaoTreino) {
  let volumeTotal = 0;
  let somaRpe = 0;
  let countRpe = 0;

  sessao.exercicios.forEach(ex => {
    ex.series.forEach(serie => {
      if (!serie.concluida) return;
      volumeTotal += Math.max(0, (serie.cargaKg || 0) * (serie.repeticoes || 0));
      somaRpe += resolverRpeSerie(serie);
      countRpe += 1;
    });
  });

  const intensidadeMedia = countRpe > 0 ? somaRpe / countRpe : 8;
  const duracaoMinutos = sessao.dataInicio
    ? Math.max(1, Math.round((Date.now() - new Date(sessao.dataInicio).getTime()) / 60000))
    : 45;

  return { volumeTotal, intensidadeMedia, duracaoMinutos };
}

/**
 * Calcula XP ganho baseado na intensidade (ex.: RPE médio),
 * tempo de sessão (em minutos) e volume total de exercícios (em kg).
 */
export function calcularGanhoXP(
  intensidade: number,
  tempoMinutos: number,
  volumeTotal: number
): number;
export function calcularGanhoXP(
  sessao: SessaoTreino,
  tempoMinutos?: number,
  volumeTotal?: number
): number;
export function calcularGanhoXP(
  intensidadeOuSessao: number | SessaoTreino,
  tempoMinutos?: number,
  volumeTotal?: number
): number {
  if (typeof intensidadeOuSessao === 'object' && intensidadeOuSessao !== null) {
    const { intensidadeMedia, duracaoMinutos, volumeTotal: volume } = resumirSessaoBasica(
      intensidadeOuSessao as SessaoTreino
    );
    return calcularGanhoXP(intensidadeMedia, duracaoMinutos, volume);
  }

  const intensidade = typeof intensidadeOuSessao === 'number' ? intensidadeOuSessao : 8;
  const tempo = Math.max(0, tempoMinutos ?? 30);
  const volume = Math.max(0, volumeTotal ?? 0);

  const xpBase = 50;
  const fatorIntensidade = intensidade > 10 ? intensidade / 10 : intensidade;
  const xpIntensidade = Math.round(fatorIntensidade * 15);
  const xpTempo = Math.round(tempo * 2);
  const xpVolume = Math.floor(volume / 25);

  return Math.max(30, xpBase + xpIntensidade + xpTempo + xpVolume);
}

export const calcularXpTreinoSoloLegends = (
  sessao: SessaoTreino,
  novosPrs: string[] = []
): DetalhesCalculoXP => {
  const { volumeTotal, intensidadeMedia, duracaoMinutos } = resumirSessaoBasica(sessao);
  const xpBaseCalculado = calcularGanhoXP(intensidadeMedia, duracaoMinutos, volumeTotal);
  const prs = novosPrs.length * 150;

  return {
    total: xpBaseCalculado + prs,
    base: 50,
    series: Math.round(intensidadeMedia * 15),
    volume: Math.floor(volumeTotal / 25),
    prs,
    bonusIntensidade: Math.round(duracaoMinutos * 2),
  };
};

export interface ResultadoProcessamentoTreino {
  volumeTotal: number;
  totalSets: number;
  totalReps: number;
  novosPrs: string[];
  novosRecordesMap: Record<string, RecordePessoalInfo>;
  xpGanho: number;
  ultrapassouLimite: boolean;
  subiuDeNivel: boolean;
  xpAtual: number;
  novoNivel: number;
  atributosGanhos: {
    forca: number;
    resistencia: number;
    vitalidade: number;
    velocidade: number;
  };
  sessaoConcluida: SessaoTreino;
  recompensa: RecompensaTreinoHunter;
}

/**
 * Processa finalização de sessão de treino de forma pura e determinística.
 * Garante que múltiplos recordes batidos dentro da mesma sessão para o mesmo
 * exercício consolidem apenas o melhor recorde (sem bônus de PR duplicado).
 */
export function processarFinalizacaoSessao(params: {
  sessao: SessaoTreino;
  recordesPessoais: Record<string, RecordePessoalInfo>;
  xpAtualEstado: number;
  nivelAtualEstado: number;
  modoApp: ModoApp;
  agoraMs?: number;
}): ResultadoProcessamentoTreino {
  const {
    sessao,
    recordesPessoais,
    xpAtualEstado,
    nivelAtualEstado,
    modoApp,
    agoraMs = Date.now(),
  } = params;

  let volumeTotal = 0;
  let totalSets = 0;
  let totalReps = 0;
  const novosRecordesMap: Record<string, RecordePessoalInfo> = { ...recordesPessoais };
  const melhoresPrsNaSessao: Record<string, string> = {};
  const hojeIso = new Date(agoraMs).toISOString().split('T')[0];

  let somaRpe = 0;
  let countRpe = 0;

  sessao.exercicios.forEach(ex => {
    ex.series.forEach(serie => {
      if (!serie.concluida) return;

      const cargaKg = normalizarCargaKg(serie.cargaKg || 0);
      const reps = normalizarRepeticoes(serie.repeticoes || 0);

      totalSets += 1;
      totalReps += reps;
      volumeTotal += cargaKg * reps;
      somaRpe += resolverRpeSerie(serie, true);
      countRpe += 1;

      if (cargaKg > 0 && reps > 0) {
        const prAtual = novosRecordesMap[ex.exercicioId];
        const est1rm = calcular1RM(cargaKg, reps).mediaEstimada;

        if (!prAtual || cargaKg > prAtual.cargaMaxKg || est1rm > prAtual.estimativa1RM) {
          novosRecordesMap[ex.exercicioId] = {
            exercicioId: ex.exercicioId,
            exercicioNome: ex.nome,
            cargaMaxKg: Math.max(prAtual?.cargaMaxKg || 0, cargaKg),
            repeticoes: reps,
            estimativa1RM: Math.max(prAtual?.estimativa1RM || 0, est1rm),
            data: hojeIso,
          };
          // Sobrescreve o texto do PR do mesmo exercício na sessão para contar apenas 1 PR por exercício
          melhoresPrsNaSessao[ex.exercicioId] = `${ex.nome}: ${cargaKg}kg × ${reps} reps (1RM ~${est1rm}kg)`;
        }
      }
    });
  });

  const novosPrs = Object.values(melhoresPrsNaSessao);

  const duracaoSegundos = Math.max(
    1,
    Math.floor((agoraMs - new Date(sessao.dataInicio).getTime()) / 1000)
  );
  const duracaoMinutos = Math.max(1, Math.round(duracaoSegundos / 60));
  const intensidadeMedia = countRpe > 0 ? Number((somaRpe / countRpe).toFixed(1)) : 8.0;

  const xpBaseCalculado = calcularGanhoXP(intensidadeMedia, duracaoMinutos, volumeTotal);
  const bonusPrs = novosPrs.length * 150;
  const xpGanho = xpBaseCalculado + bonusPrs;

  const detalhesCalculoXP: DetalhesCalculoXP = {
    total: xpGanho,
    base: 50,
    series: Math.round(intensidadeMedia * 15),
    volume: Math.floor(volumeTotal / 25),
    prs: bonusPrs,
    bonusIntensidade: Math.round(duracaoMinutos * 2),
  };

  const nivelAnterior = nivelAtualEstado;
  const rankAnteriorInfo = getHunterRankInfo(nivelAnterior);
  const limiteNivelAtual = nivelAtualEstado * 150;

  const novoXpTotal = xpAtualEstado + xpGanho;
  const ultrapassouLimite = novoXpTotal >= limiteNivelAtual;

  let xpAtual = novoXpTotal;
  let novoNivel = nivelAtualEstado;
  let niveisGanhos = 0;
  while (xpAtual >= novoNivel * 150) {
    xpAtual -= novoNivel * 150;
    novoNivel += 1;
    niveisGanhos += 1;
  }

  const subiuDeNivel = modoApp === 'hunter' ? niveisGanhos > 0 : false;
  const niveisGanhosEfetivos = niveisGanhos;
  const novoRankInfo = getHunterRankInfo(novoNivel);
  const subiuDeRank = novoRankInfo.rank !== rankAnteriorInfo.rank;

  const atributosGanhos = {
    forca: novosPrs.length > 0 || volumeTotal > 3000 ? 2 : 1,
    resistencia: totalReps > 60 ? 2 : 1,
    vitalidade: 1,
    velocidade: totalReps > 80 ? 1 : 0,
  };

  const sessaoConcluida: SessaoTreino = {
    ...sessao,
    dataFim: new Date(agoraMs).toISOString(),
    finalizado: true,
    volumeTotalKg: volumeTotal,
    totalSeries: totalSets,
    totalReps,
    prsBatidos: novosPrs,
    xpGanho,
    detalhesCalculoXP,
  };

  const recompensa: RecompensaTreinoHunter = {
    xpGanho,
    subiuDeNivel: niveisGanhosEfetivos > 0,
    niveisGanhos: niveisGanhosEfetivos,
    nivelAnterior,
    novoNivel,
    rankAnterior: rankAnteriorInfo.rank,
    novoRank: novoRankInfo.rank,
    subiuDeRank,
    tituloRank: novoRankInfo.titulo,
    corRank: novoRankInfo.cor,
    xpAtual,
    xpProximoNivel: novoNivel * 150,
    porcentagemXP: Math.min(100, (xpAtual / (novoNivel * 150)) * 100),
    prsBatidos: novosPrs,
    volumeTotalKg: volumeTotal,
    totalSeries: totalSets,
    totalReps,
    tempoSegundos: duracaoSegundos,
    nomeTreino: sessao.nome,
    atributosGanhos,
    detalhesCalculoXP,
  };

  return {
    volumeTotal,
    totalSets,
    totalReps,
    novosPrs,
    novosRecordesMap,
    xpGanho,
    ultrapassouLimite,
    subiuDeNivel,
    xpAtual,
    novoNivel,
    atributosGanhos,
    sessaoConcluida,
    recompensa,
  };
}
