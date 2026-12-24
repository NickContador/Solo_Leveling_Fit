import { ConquistaItem, ResultadoDueloRank, SecurityChallenge, SessaoTreino, ShadowGhost } from '../types';
import { SHADOW_GHOSTS, criarGhostProprioMelhorSessao } from '../data/shadowGhosts';
import { gerarId } from './workoutLogic';

/**
 * Calcula o volume acumulado esperado de um Shadow Ghost em um determinado segundo decorrido,
 * usando interpolação linear entre seus checkpoints de ritmo.
 */
export function calcularVolumeGhostNoTempo(ghost: ShadowGhost, segundosDecorridos: number): number {
  if (segundosDecorridos <= 0 || ghost.volumeAlvoKg <= 0) return 0;
  const duracao = Math.max(1, ghost.duracaoAlvoSegundos);
  const progresso = Math.min(1, Math.max(0, segundosDecorridos / duracao));

  const checkpoints = [...ghost.checkpoints].sort((a, b) => a.progressoTempo - b.progressoTempo);
  if (checkpoints.length === 0) {
    return Math.round(ghost.volumeAlvoKg * progresso);
  }

  if (progresso >= checkpoints[checkpoints.length - 1].progressoTempo) {
    return ghost.volumeAlvoKg;
  }

  for (let i = 1; i < checkpoints.length; i++) {
    const prev = checkpoints[i - 1];
    const curr = checkpoints[i];
    if (progresso <= curr.progressoTempo) {
      const span = Math.max(0.0001, curr.progressoTempo - prev.progressoTempo);
      const localT = (progresso - prev.progressoTempo) / span;
      const fracao = prev.fracaoVolume + localT * (curr.fracaoVolume - prev.fracaoVolume);
      return Math.round(ghost.volumeAlvoKg * Math.min(1, Math.max(0, fracao)));
    }
  }

  return ghost.volumeAlvoKg;
}

export interface PontoComparacaoDuelo {
  minuto: string;
  ghostKg: number;
  usuarioKg: number | null;
}

/**
 * Constrói uma série comparativa em tempo real para gráficos de duelo (Ghost vs Usuário).
 */
export function gerarSerieComparativaDuelo(
  ghost: ShadowGhost,
  volumeUsuarioAtual: number,
  segundosDecorridos: number
): PontoComparacaoDuelo[] {
  const duracaoTotal = Math.max(60, ghost.duracaoAlvoSegundos);
  const passos = 6;
  const pontos: PontoComparacaoDuelo[] = [];

  for (let i = 0; i <= passos; i++) {
    const t = Math.round((duracaoTotal * i) / passos);
    const min = Math.round(t / 60);
    const ghostKg = calcularVolumeGhostNoTempo(ghost, t);

    let usuarioKg: number | null = null;
    if (t === 0) {
      usuarioKg = 0;
    } else if (segundosDecorridos >= t) {
      // Interpolate user's progression cleanly up to current elapsed second
      const ratio = segundosDecorridos > 0 ? t / segundosDecorridos : 0;
      usuarioKg = Math.round(volumeUsuarioAtual * ratio);
    }

    pontos.push({
      minuto: `${min}m`,
      ghostKg,
      usuarioKg,
    });
  }

  // Ensure exact current live volume is represented at current progress if workout is underway
  if (segundosDecorridos > 0 && segundosDecorridos < duracaoTotal) {
    const minAtual = `${Math.floor(segundosDecorridos / 60)}m${(segundosDecorridos % 60).toString().padStart(2, '0')}s`;
    pontos.push({
      minuto: minAtual,
      ghostKg: calcularVolumeGhostNoTempo(ghost, segundosDecorridos),
      usuarioKg: Math.round(volumeUsuarioAtual),
    });

    pontos.sort((a, b) => parseInt(a.minuto, 10) - parseInt(b.minuto, 10));
  }

  return pontos;
}

/**
 * Avalia o desfecho oficial do Duelo de Rank ao finalizar o treino de volume.
 */
export function avaliarResultadoDuelo(
  ghost: ShadowGhost,
  volumeUsuarioKg: number,
  duracaoSegundos: number,
  agoraIso = new Date().toISOString()
): ResultadoDueloRank {
  const userVol = Math.round(Math.max(0, volumeUsuarioKg));
  const ghostVol = Math.round(ghost.volumeAlvoKg);
  const diferencaKg = userVol - ghostVol;
  const vitoria = userVol >= ghostVol;

  return {
    id: gerarId('duelo_res'),
    ghostId: ghost.id,
    ghostCodinome: ghost.codinome,
    ghostRank: ghost.rank,
    data: agoraIso,
    vitoria,
    volumeUsuarioKg: userVol,
    volumeGhostKg: ghostVol,
    diferencaKg,
    duracaoSegundos: Math.max(1, duracaoSegundos),
    xpBonusGanho: vitoria ? ghost.xpBonusVitoria : 0,
  };
}

export interface LeaderboardEntrada {
  id: string;
  codinome: string;
  rank: 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
  nivel: number;
  isUsuario: boolean;
  sessoesSemana: number;
  volumeSemanalKg: number;
  seriesSemana: number;
  repsSemana: number;
  mediaVolumeSessaoKg: number;
  melhorSessaoKg: number;
  melhorSessaoNome: string;
  ultimaSessaoData?: string;
  ghostRef: ShadowGhost | null;
}

export interface ResumoSemanalSessoes {
  sessoesSemana: SessaoTreino[];
  volumeSemanalKg: number;
  seriesSemana: number;
  repsSemana: number;
  tempoSemanalSegundos: number;
  mediaVolumeSessaoKg: number;
  melhorSessaoKg: number;
}

function calcularMetricasSessaoAtiva(sessaoAtiva: SessaoTreino | null) {
  let volumeKg = 0;
  let series = 0;
  let reps = 0;

  if (sessaoAtiva) {
    sessaoAtiva.exercicios.forEach(ex => {
      ex.series.forEach(s => {
        if (!s.concluida) return;
        series += 1;
        reps += s.repeticoes || 0;
        volumeKg += (s.cargaKg || 0) * (s.repeticoes || 0);
      });
    });
  }

  return { volumeKg: Math.round(volumeKg), series, reps };
}

/**
 * Agrega métricas reais da semana (últimos 7 dias) diretamente do histórico de sessões
 * e da sessão ativa em andamento.
 */
export function calcularResumoSemanalSessoes(
  sessoesHistorico: SessaoTreino[],
  sessaoAtiva: SessaoTreino | null,
  agoraMs = Date.now()
): ResumoSemanalSessoes {
  const seteDiasMs = 7 * 24 * 60 * 60 * 1000;
  const sessoesSemana = sessoesHistorico.filter(s => {
    if (s.finalizado === false) return false;
    const ms = new Date(s.dataFim || s.dataInicio).getTime();
    return Number.isFinite(ms) && agoraMs - ms <= seteDiasMs && ms <= agoraMs + 60_000;
  });

  const live = calcularMetricasSessaoAtiva(sessaoAtiva);

  const volumeHistoricoSemanal = sessoesSemana.reduce((acc, s) => acc + (s.volumeTotalKg || 0), 0);
  const seriesHistoricoSemanal = sessoesSemana.reduce((acc, s) => acc + (s.totalSeries || 0), 0);
  const repsHistoricoSemanal = sessoesSemana.reduce((acc, s) => acc + (s.totalReps || 0), 0);
  const tempoSemanalSegundos = sessoesSemana.reduce((acc, s) => acc + (s.tempoTotalSegundos || 0), 0);

  const volumeSemanalKg = Math.round(volumeHistoricoSemanal + live.volumeKg);
  const totalSessoesContadas = sessoesSemana.length + (live.volumeKg > 0 ? 1 : 0);
  const melhorHistorico = sessoesHistorico.reduce((max, s) => Math.max(max, s.volumeTotalKg || 0), 0);

  return {
    sessoesSemana,
    volumeSemanalKg,
    seriesSemana: seriesHistoricoSemanal + live.series,
    repsSemana: repsHistoricoSemanal + live.reps,
    tempoSemanalSegundos,
    mediaVolumeSessaoKg: totalSessoesContadas > 0 ? Math.round(volumeSemanalKg / totalSessoesContadas) : 0,
    melhorSessaoKg: Math.round(Math.max(melhorHistorico, live.volumeKg)),
  };
}

export interface DiaResumoSemanal {
  dataIso: string;
  diaSemana: string;
  diaMes: string;
  volumeKg: number;
  treinosConcluidos: number;
  series: number;
  isHoje: boolean;
}

export interface PainelResumoSemanal7Dias {
  dias: DiaResumoSemanal[];
  volumeTotalKg: number;
  treinosConcluidos: number;
  volumeLiveAtivaKg: number;
  seriesTotal: number;
  tempoTotalSegundos: number;
}

const DIAS_SEMANA_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

function formatarChaveDataLocal(date: Date): string {
  const ano = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const dia = String(date.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/**
 * Gera o detalhamento diário dos últimos 7 dias (do mais antigo até hoje)
 * para exibição do volume total levantado e treinos concluídos no Painel do Caçador.
 */
export function calcularSerieDiariaUltimos7Dias(
  sessoesHistorico: SessaoTreino[],
  sessaoAtiva: SessaoTreino | null,
  agoraMs = Date.now()
): PainelResumoSemanal7Dias {
  const baseDate = new Date(agoraMs);
  const dias: DiaResumoSemanal[] = [];
  const mapaPorData = new Map<string, DiaResumoSemanal>();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - offset);
    const dataIso = formatarChaveDataLocal(d);
    const diaMes = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    const item: DiaResumoSemanal = {
      dataIso,
      diaSemana: DIAS_SEMANA_PT[d.getDay()],
      diaMes,
      volumeKg: 0,
      treinosConcluidos: 0,
      series: 0,
      isHoje: offset === 0,
    };
    dias.push(item);
    mapaPorData.set(dataIso, item);
  }

  let volumeConcluidoKg = 0;
  let treinosConcluidos = 0;
  let seriesTotal = 0;
  let tempoTotalSegundos = 0;

  sessoesHistorico.forEach(s => {
    if (s.finalizado === false) return;
    const dt = new Date(s.dataFim || s.dataInicio);
    if (Number.isNaN(dt.getTime())) return;

    const bucket = mapaPorData.get(formatarChaveDataLocal(dt));
    if (!bucket) return;

    const vol = Math.max(0, Math.round(s.volumeTotalKg || 0));
    const series = Math.max(0, s.totalSeries || 0);
    bucket.volumeKg += vol;
    bucket.treinosConcluidos += 1;
    bucket.series += series;

    volumeConcluidoKg += vol;
    treinosConcluidos += 1;
    seriesTotal += series;
    tempoTotalSegundos += Math.max(0, s.tempoTotalSegundos || 0);
  });

  const live = calcularMetricasSessaoAtiva(sessaoAtiva);
  if (live.volumeKg > 0 && dias.length > 0) {
    const hojeBucket = dias[dias.length - 1];
    hojeBucket.volumeKg += live.volumeKg;
    hojeBucket.series += live.series;
    seriesTotal += live.series;
  }

  return {
    dias,
    volumeTotalKg: Math.round(volumeConcluidoKg + live.volumeKg),
    treinosConcluidos,
    volumeLiveAtivaKg: live.volumeKg,
    seriesTotal,
    tempoTotalSegundos,
  };
}

/**
 * Consome o histórico de sessões para calcular o ranking semanal de volume total
 * do usuário comparado aos competidores anônimos (Shadow Ghosts).
 */
export function construirLeaderboardSemanal(params: {
  sessoesHistorico: SessaoTreino[];
  sessaoAtiva: SessaoTreino | null;
  nivelUsuario: number;
  nomeUsuario: string;
  rankUsuario: 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
  agoraMs?: number;
  ghostsBase?: ShadowGhost[];
}): LeaderboardEntrada[] {
  const {
    sessoesHistorico,
    sessaoAtiva,
    nivelUsuario,
    nomeUsuario,
    rankUsuario,
    agoraMs = Date.now(),
    ghostsBase = SHADOW_GHOSTS,
  } = params;

  const resumoSemana = calcularResumoSemanalSessoes(sessoesHistorico, sessaoAtiva, agoraMs);
  const { volumeKg: volumeLiveAtiva } = calcularMetricasSessaoAtiva(sessaoAtiva);

  const sessoesComVolume = sessoesHistorico.filter(s => (s.volumeTotalKg || 0) > 0);
  const melhorSessaoUsuario =
    sessoesComVolume.length > 0
      ? [...sessoesComVolume].sort((a, b) => (b.volumeTotalKg || 0) - (a.volumeTotalKg || 0))[0]
      : null;

  const ultimaSessao =
    resumoSemana.sessoesSemana[0] || sessoesComVolume[0] || null;

  const userBestGhost = criarGhostProprioMelhorSessao(sessoesHistorico, nivelUsuario);

  const entradaUsuario: LeaderboardEntrada = {
    id: 'user_self',
    codinome: nomeUsuario || 'Você (Caçador)',
    rank: rankUsuario,
    nivel: nivelUsuario,
    isUsuario: true,
    sessoesSemana: resumoSemana.sessoesSemana.length + (volumeLiveAtiva > 0 ? 1 : 0),
    volumeSemanalKg: resumoSemana.volumeSemanalKg,
    seriesSemana: resumoSemana.seriesSemana,
    repsSemana: resumoSemana.repsSemana,
    mediaVolumeSessaoKg: resumoSemana.mediaVolumeSessaoKg,
    melhorSessaoKg: resumoSemana.melhorSessaoKg,
    melhorSessaoNome: melhorSessaoUsuario?.nome || sessaoAtiva?.nome || 'Sem registro ainda',
    ultimaSessaoData: ultimaSessao?.dataFim || ultimaSessao?.dataInicio,
    ghostRef: userBestGhost,
  };

  const sessoesPorRank: Record<string, number> = {
    E: 2,
    D: 3,
    C: 3,
    B: 4,
    A: 4,
    S: 5,
  };

  const entradasGhosts: LeaderboardEntrada[] = ghostsBase.map(ghost => {
    const sessoesSemana = sessoesPorRank[ghost.rank] || 3;
    // Weekly volume reflects multiple sessions around ~85%-95% of their best session record
    const volumeSemanalKg = Math.round(ghost.volumeAlvoKg * (sessoesSemana - 0.3));
    return {
      id: ghost.id,
      codinome: ghost.codinome,
      rank: ghost.rank,
      nivel: ghost.nivel,
      isUsuario: false,
      sessoesSemana,
      volumeSemanalKg,
      seriesSemana: ghost.seriesAlvo * sessoesSemana,
      repsSemana: ghost.seriesAlvo * sessoesSemana * 9,
      mediaVolumeSessaoKg: Math.round(volumeSemanalKg / sessoesSemana),
      melhorSessaoKg: Math.round(ghost.volumeAlvoKg),
      melhorSessaoNome: ghost.especialidade,
      ghostRef: ghost,
    };
  });

  return [entradaUsuario, ...entradasGhosts].sort((a, b) => b.volumeSemanalKg - a.volumeSemanalKg);
}

/**
 * Avalia conquistas de caçador considerando treinos, nível, categorias do Bestiário e vitórias em Duelos.
 */
export function calcularConquistasDesbloqueadas(params: {
  conquistasBase: ConquistaItem[];
  totalTreinos: number;
  nivel: number;
  desafiosResolvidos: string[];
  challengesCatalog: SecurityChallenge[];
  duelosHistorico: ResultadoDueloRank[];
}): ConquistaItem[] {
  const {
    conquistasBase,
    totalTreinos,
    nivel,
    desafiosResolvidos,
    challengesCatalog,
    duelosHistorico,
  } = params;

  const cryptoIds = challengesCatalog
    .filter(c => c.categoria === 'Criptografia')
    .map(c => c.id);
  const injectionWebIds = challengesCatalog
    .filter(c => c.categoria === 'SQL Injection' || c.categoria === 'XSS')
    .map(c => c.id);

  const resolveuTodasCrypto =
    cryptoIds.length > 0 && cryptoIds.every(id => desafiosResolvidos.includes(id));
  const resolveuTodasInjectionWeb =
    injectionWebIds.length > 0 && injectionWebIds.every(id => desafiosResolvidos.includes(id));

  const vitoriasDuelo = duelosHistorico.filter(d => d.vitoria).length;

  return conquistasBase.map(c => {
    let desbloqueada = c.desbloqueada;
    if (c.id === 'c1' && totalTreinos >= 1) desbloqueada = true;
    if (c.id === 'c2' && totalTreinos >= 10) desbloqueada = true;
    if (c.id === 'c3' && totalTreinos >= 50) desbloqueada = true;
    if (c.id === 'c4' && nivel >= 10) desbloqueada = true;
    if (c.id === 'c5' && nivel >= 50) desbloqueada = true;
    if (c.id === 'c6' && desafiosResolvidos.length >= 3) desbloqueada = true;
    if (c.id === 'c7' && resolveuTodasCrypto) desbloqueada = true;
    if (c.id === 'c8' && resolveuTodasInjectionWeb) desbloqueada = true;
    if (c.id === 'c9' && vitoriasDuelo >= 1) desbloqueada = true;
    if (c.id === 'c10' && vitoriasDuelo >= 3) desbloqueada = true;
    return { ...c, desbloqueada };
  });
}
