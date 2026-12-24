import {
  CyberLogChallenge,
  SessaoTreino,
  ShadowExtractionRollResult,
  ShadowQuest,
  ShadowSoldier,
} from '../types';
import { gerarId } from './workoutLogic';

const SHADOW_NAMES = ['Igris', 'Tank', 'Beru', 'Kaisel', 'Iron', 'Tusk', 'Greed'];

export const MAX_PASSIVE_SHADOW_BONUS_PCT = 50;
export const HIGH_VOLUME_SET_THRESHOLD_KG = 450;
export const HIGH_VOLUME_WORKOUT_THRESHOLD_KG = 2500;

export function isHighVolumeSet(cargaKg: number, repeticoes: number): boolean {
  const carga = Number.isFinite(cargaKg) ? Math.max(0, cargaKg) : 0;
  const reps = Number.isFinite(repeticoes) ? Math.max(0, repeticoes) : 0;
  return carga * reps >= HIGH_VOLUME_SET_THRESHOLD_KG;
}

export function isHighVolumeWorkout(volumeTotalKg: number): boolean {
  const vol = Number.isFinite(volumeTotalKg) ? Math.max(0, volumeTotalKg) : 0;
  return vol >= HIGH_VOLUME_WORKOUT_THRESHOLD_KG;
}

export function calcularBonusPassivoSoldiersPct(
  soldiers: ShadowSoldier[],
  extractionPoints = 0
): number {
  const somaSoldiers = soldiers.reduce((acc, s) => acc + Math.max(0, s.bonusXpPassivoPct || 0), 0);
  const somaPoints = Math.max(0, extractionPoints) * 2;
  // Note: Cyber-Log extractions add a ShadowSoldier of 2% OR increment extractionPoints;
  // to avoid double-counting soldiers created from Cyber-Log, count Cyber-Log soldiers separately or via bonus.
  const soldiersSemCyberLog = soldiers.filter(s => s.especialidade !== 'Cyber-Log Extraction');
  const cyberLogSoldiers = soldiers.filter(s => s.especialidade === 'Cyber-Log Extraction');
  if (extractionPoints > 0 && cyberLogSoldiers.length > 0) {
    const somaBase = soldiersSemCyberLog.reduce(
      (acc, s) => acc + Math.max(0, s.bonusXpPassivoPct || 0),
      0
    );
    return Math.min(MAX_PASSIVE_SHADOW_BONUS_PCT, Math.round(somaBase + somaPoints));
  }
  return Math.min(MAX_PASSIVE_SHADOW_BONUS_PCT, Math.round(somaSoldiers + somaPoints));
}

export function determinarRankSoldierPorVolume(volumeKg: number): {
  rank: ShadowSoldier['rank'];
  bonusPct: number;
} {
  if (volumeKg >= 16000) return { rank: 'S', bonusPct: 10 };
  if (volumeKg >= 12000) return { rank: 'A', bonusPct: 8 };
  if (volumeKg >= 8500) return { rank: 'B', bonusPct: 6 };
  if (volumeKg >= 5500) return { rank: 'C', bonusPct: 5 };
  if (volumeKg >= 3000) return { rank: 'D', bonusPct: 4 };
  return { rank: 'E', bonusPct: 3 };
}

/**
 * Gera um desafio rápido de verificação 'Cyber-Log' para Shadow Extraction após série de alto volume.
 */
export function gerarDesafioCyberLogPorSerie(params: {
  serieId: string;
  exercicioNome: string;
  cargaKg: number;
  repeticoes: number;
}): CyberLogChallenge {
  const setVolumeKg = Math.round(Math.max(0, params.cargaKg) * Math.max(0, params.repeticoes));
  const seed = params.serieId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + setVolumeKg;
  const shadowBase = SHADOW_NAMES[seed % SHADOW_NAMES.length];
  const soldierRank: ShadowSoldier['rank'] =
    setVolumeKg >= 1200 ? 'S' : setVolumeKg >= 900 ? 'A' : setVolumeKg >= 700 ? 'B' : 'C';

  const templates = [
    {
      titulo: 'Cyber-Log Base64 Decode',
      prompt: 'Decodifique a entrada Base64 interceptada do log do sistema para autorizar a extração:',
      encodedLog: 'U0hBRE9XXzAx',
      cipherHint: 'Base64 padrão: U0hBRE9X = SHADOW, XzAx = _01.',
      expectedAnswer: 'SHADOW_01',
    },
    {
      titulo: 'Cyber-Log Hex-ASCII',
      prompt: 'Converta os bytes hexadecimais do registro de sombra para texto ASCII:',
      encodedLog: '0x41 0x52 0x49 0x53 0x45',
      cipherHint: '0x41="A", 0x52="R", 0x49="I", 0x53="S", 0x45="E".',
      expectedAnswer: 'ARISE',
    },
    {
      titulo: 'Cyber-Log ROT13 Token',
      prompt: 'Desfaça a cifra ROT13 do log de autenticação de sombra (recuar 13 letras):',
      encodedLog: 'FUBJ_KC',
      cipherHint: 'F->S, U->H, B->O, J->W, K->X, C->P.',
      expectedAnswer: 'SHOW_XP',
    },
    {
      titulo: 'Cyber-Log Checksum Tag',
      prompt: 'Informe a tag do log de extração somando a carga da série com o prefixo LOG_:',
      encodedLog: `HASH_VERIFY(LOG_${Math.round(params.cargaKg)})`,
      cipherHint: `Digite exatamente LOG_${Math.round(params.cargaKg)}.`,
      expectedAnswer: `LOG_${Math.round(params.cargaKg)}`,
    },
  ];

  const chosen = templates[seed % templates.length];

  return {
    id: gerarId('cyberlog'),
    serieId: params.serieId,
    exercicioNome: params.exercicioNome,
    setVolumeKg,
    titulo: chosen.titulo,
    prompt: chosen.prompt,
    encodedLog: chosen.encodedLog,
    cipherHint: chosen.cipherHint,
    expectedAnswer: chosen.expectedAnswer,
    soldierName: `${shadowBase} (${params.exercicioNome.split(' ')[0]})`,
    soldierRank,
    bonusPassivePct: 2,
    expiresInSeconds: 45,
  };
}

export function verificarRespostaCyberLog(
  challenge: CyberLogChallenge,
  respostaUsuario: string
): boolean {
  return respostaUsuario.trim().toUpperCase() === challenge.expectedAnswer.trim().toUpperCase();
}

/**
 * Gera um desafio 'Cyber-Log' para Shadow Extraction ao final de um treino de alto volume.
 */
export function gerarDesafioCyberLogPorSessao(params: {
  sessaoId: string;
  sessaoNome: string;
  volumeTotalKg: number;
}): CyberLogChallenge {
  const challenge = gerarDesafioCyberLogPorSerie({
    serieId: `${params.sessaoId}_final`,
    exercicioNome: params.sessaoNome,
    cargaKg: Math.max(100, Math.round(params.volumeTotalKg / 10)),
    repeticoes: 10,
  });
  return {
    ...challenge,
    setVolumeKg: Math.round(Math.max(0, params.volumeTotalKg)),
    expiresInSeconds: 90,
  };
}

function gerarCyberLogParaQuest(seed: number, volumeKg: number): {
  payload: string;
  hint: string;
  respostaEsperada: string;
} {
  const templates = [
    {
      payload: 'U0hBRE9XX0FSSVNF',
      hint: 'Base64 padrão: U0hBRE9X = SHADOW, X0FSSVNF = _ARISE.',
      respostaEsperada: 'SHADOW_ARISE',
    },
    {
      payload: '0x41 0x52 0x49 0x53 0x45',
      hint: 'ASCII Hex: 0x41=A, 0x52=R, 0x49=I, 0x53=S, 0x45=E.',
      respostaEsperada: 'ARISE',
    },
    {
      payload: 'FUBJ_KC',
      hint: 'Cifra ROT13 (recuar 13 letras): F->S, U->H, B->O, J->W, K->X, C->P.',
      respostaEsperada: 'SHOW_XP',
    },
    {
      payload: '01010011 01001111 01001100 01001111',
      hint: 'Binário para ASCII (8 bits por letra): 01010011=S, 01001111=O, 01001100=L, 01001111=O.',
      respostaEsperada: 'SOLO',
    },
    {
      payload: 'ESIRA_WODAHS',
      hint: 'Texto invertido (leia de trás para frente): ESIRA_WODAHS -> SHADOW_ARISE.',
      respostaEsperada: 'SHADOW_ARISE',
    },
    {
      payload: `VERIFY_SIG(SHADOW_${Math.round(volumeKg)})`,
      hint: `Extraia o token dentro de VERIFY_SIG(...): SHADOW_${Math.round(volumeKg)}.`,
      respostaEsperada: `SHADOW_${Math.round(volumeKg)}`,
    },
  ];

  return templates[Math.abs(seed) % templates.length];
}

/**
 * Calcula a probabilidade (57% a 98%) de um treino finalizado gerar uma Shadow Extraction.
 */
export function calcularChanceExtracaoSessao(sessao: SessaoTreino): number {
  if (!sessao.finalizado || sessao.volumeTotalKg <= 0 || sessao.totalSeries <= 0) {
    return 0;
  }
  const bonusVolumeChance = Math.min(20, Math.floor(sessao.volumeTotalKg / 600));
  const bonusSeriesChance = Math.min(8, Math.floor(sessao.totalSeries / 4));
  const bonusPrChance = Math.min(13, (sessao.prsBatidos?.length || 0) * 6);
  return Math.min(98, 57 + bonusVolumeChance + bonusSeriesChance + bonusPrChance);
}

/**
 * Avalia a rolagem probabilística de 'Shadow Extraction' ao finalizar um treino.
 */
export function avaliarTriggerShadowQuest(
  sessao: SessaoTreino,
  randomUnit = Math.random(),
  agoraIso = new Date().toISOString()
): { rollResult: ShadowExtractionRollResult; quest: ShadowQuest | null } {
  const chancePct = calcularChanceExtracaoSessao(sessao);
  const clampedUnit = Number.isFinite(randomUnit) ? Math.min(0.9999, Math.max(0, randomUnit)) : Math.random();
  const rollValue = Math.round(clampedUnit * 1000) / 10; // 0.0 to 99.9

  if (chancePct <= 0 || rollValue > chancePct) {
    return {
      rollResult: {
        sessaoId: sessao.id,
        sessaoNome: sessao.nome,
        chancePct,
        rollValue,
        triggered: false,
        dataRoll: agoraIso,
      },
      quest: null,
    };
  }

  const quest = gerarShadowQuestDeSessao(sessao);
  return {
    rollResult: {
      sessaoId: sessao.id,
      sessaoNome: sessao.nome,
      chancePct,
      rollValue,
      triggered: Boolean(quest),
      questId: quest?.id,
      dataRoll: agoraIso,
    },
    quest,
  };
}

/**
 * Gera uma oportunidade de Shadow Extraction (Shadow Quest) a partir de um treino finalizado.
 * Inclui desafio rápido de volume, tempo ou Cyber-Log (e sempre anexa payload Cyber-Log alternativo).
 */
export function gerarShadowQuestDeSessao(
  sessao: SessaoTreino,
  forcarTipo?: 'volume' | 'tempo' | 'cyberlog'
): ShadowQuest | null {
  if (!sessao.finalizado || sessao.volumeTotalKg <= 0 || sessao.totalSeries <= 0) {
    return null;
  }

  const { rank, bonusPct } = determinarRankSoldierPorVolume(sessao.volumeTotalKg);
  const chanceExtracaoPct = calcularChanceExtracaoSessao(sessao);

  // Nome temático determinístico pelo nome/id da sessão
  const seed = sessao.id
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const baseName = SHADOW_NAMES[seed % SHADOW_NAMES.length];
  const nomeCurtoTreino = sessao.nome.split('—')[0].trim();
  const soldierNomeSugerido = `${baseName} de ${nomeCurtoTreino}`;

  const cyberLog = gerarCyberLogParaQuest(seed, sessao.volumeTotalKg);

  const tipoDesafio: 'volume' | 'tempo' | 'cyberlog' =
    forcarTipo || (seed % 3 === 0 ? 'volume' : seed % 3 === 1 ? 'tempo' : 'cyberlog');

  const metaVolumeKg = Math.max(150, Math.min(800, Math.round((sessao.volumeTotalKg * 0.06) / 10) * 10));
  const metaSegundos = rank === 'S' || rank === 'A' ? 60 : rank === 'B' || rank === 'C' ? 45 : 30;

  const textosPorTipo: Record<'volume' | 'tempo' | 'cyberlog', { titulo: string; descricao: string }> = {
    volume: {
      titulo: `Finisher de Volume (${metaVolumeKg} kg)`,
      descricao: `Registre séries extras de finalização somando pelo menos ${metaVolumeKg} kg ou decodifique o Cyber-Log para extrair a sombra desta sessão.`,
    },
    cyberlog: {
      titulo: 'Decriptação Cyber-Log',
      descricao:
        'Decodifique o registro criptografado desta sessão de treino para invocar o Shadow Soldier permanente.',
    },
    tempo: {
      titulo: `Resistência Final (${metaSegundos}s)`,
      descricao: `Complete um finisher de pelo menos ${metaSegundos}s ou decodifique o Cyber-Log para consolidar a extração.`,
    },
  };

  return {
    id: gerarId('squest'),
    sessaoId: sessao.id,
    sessaoNome: sessao.nome,
    volumeSessaoKg: Math.round(sessao.volumeTotalKg),
    duracaoSessaoSegundos: sessao.tempoTotalSegundos || 1800,
    dataSessao: sessao.dataFim || sessao.dataInicio,
    chanceExtracaoPct,
    tipoDesafio,
    tituloDesafio: textosPorTipo[tipoDesafio].titulo,
    descricaoDesafio: textosPorTipo[tipoDesafio].descricao,
    metaVolumeKg,
    metaSegundos,
    cyberLogPayload: cyberLog.payload,
    cyberLogHint: cyberLog.hint,
    cyberLogRespostaEsperada: cyberLog.respostaEsperada,
    soldierRank: rank,
    soldierNomeSugerido,
    bonusXpPassivoPct: bonusPct,
    tentativasRestantes: 3,
  };
}

/**
 * Valida o desafio rápido (volume, tempo ou Cyber-Log) e converte a Shadow Quest em um Shadow Soldier permanente.
 */
export function converterQuestEmShadowSoldier(
  quest: ShadowQuest,
  log: { volumeLogadoKg?: number; segundosLogados?: number; cyberLogResposta?: string },
  agoraIso = new Date().toISOString()
): { sucesso: boolean; soldier?: ShadowSoldier; motivo?: string } {
  if (quest.tentativasRestantes <= 0) {
    return { sucesso: false, motivo: 'Tentativas de extração esgotadas para esta sessão.' };
  }

  const usandoCyberLog =
    quest.tipoDesafio === 'cyberlog' || log.cyberLogResposta !== undefined;

  if (usandoCyberLog) {
    const esperado = (quest.cyberLogRespostaEsperada || 'ARISE').trim().toUpperCase();
    const informado = (log.cyberLogResposta || '').trim().toUpperCase();
    if (!informado || informado !== esperado) {
      return {
        sucesso: false,
        motivo: 'Entrada de Cyber-Log incorreta. Decodifique o registro e tente novamente.',
      };
    }
  } else if (quest.tipoDesafio === 'volume') {
    const meta = quest.metaVolumeKg || 150;
    const informado = Math.max(0, Number(log.volumeLogadoKg || 0));
    if (informado < meta) {
      return {
        sucesso: false,
        motivo: `Volume insuficiente (${informado} kg). Registre pelo menos ${meta} kg para concluir a extração.`,
      };
    }
  } else {
    const metaSegs = quest.metaSegundos || 30;
    const informado = Math.max(0, Number(log.segundosLogados || 0));
    if (informado < metaSegs) {
      return {
        sucesso: false,
        motivo: `Tempo insuficiente (${informado}s). Registre pelo menos ${metaSegs}s para concluir a extração.`,
      };
    }
  }

  const soldier: ShadowSoldier = {
    id: gerarId('soldier'),
    nome: quest.soldierNomeSugerido,
    rank: quest.soldierRank,
    especialidade: usandoCyberLog
      ? 'Cyber-Log & Extração'
      : quest.tipoDesafio === 'volume'
      ? 'Sobrecarga de Volume'
      : 'Resistência & Tempo',
    sessaoOrigemId: quest.sessaoId,
    sessaoOrigemNome: quest.sessaoNome,
    volumeOrigemKg: quest.volumeSessaoKg,
    bonusXpPassivoPct: quest.bonusXpPassivoPct,
    dataExtracao: agoraIso,
  };

  return { sucesso: true, soldier };
}

/**
 * Converte uma ShadowQuest pendente em um desafio para o mini-game Cyber-Log (ShadowExtraction).
 */
export function criarCyberLogChallengeDeQuest(quest: ShadowQuest): CyberLogChallenge {
  return {
    id: `cl_quest_${quest.id}`,
    serieId: quest.sessaoId,
    exercicioNome: quest.sessaoNome,
    setVolumeKg: quest.volumeSessaoKg,
    titulo: 'Cyber-Log Shadow Extraction',
    prompt:
      'Decodifique a assinatura Cyber-Log capturada do treino para converter esta Shadow Quest em um Shadow Soldier permanente:',
    encodedLog: quest.cyberLogPayload || '0x41 0x52 0x49 0x53 0x45',
    cipherHint:
      quest.cyberLogHint || 'ASCII Hex: 0x41="A", 0x52="R", 0x49="I", 0x53="S", 0x45="E".',
    expectedAnswer: quest.cyberLogRespostaEsperada || 'ARISE',
    soldierName: quest.soldierNomeSugerido,
    soldierRank: quest.soldierRank,
    bonusPassivePct: quest.bonusXpPassivoPct,
    expiresInSeconds: 75,
  };
}
