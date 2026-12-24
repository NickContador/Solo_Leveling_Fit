import {
  HunterRankLetter,
  PvpOponente,
  PvpTurnoLog,
  ResultadoPvpSimulado,
  SessaoTreino,
} from '../types';
import { gerarId } from './workoutLogic';

export const CRISTAL_CUSTO_INFUSAO = 5;
export const XP_POR_INFUSAO_CRISTAL = 150;

export const RANK_ORDER: Record<HunterRankLetter, number> = {
  E: 1,
  D: 2,
  C: 3,
  B: 4,
  A: 5,
  S: 6,
};

export interface JogadorPvpPerfil {
  nivel: number;
  rank: HunterRankLetter;
  forca: number;
  resistencia: number;
  velocidade: number;
  disciplina: number;
  vitalidade: number;
  hacking: number;
  bonusPassivoShadowPct: number;
  shadowSoldiersCount: number;
  sessoesHistorico?: SessaoTreino[];
}

/**
 * Calcula o Poder de Combate (CP) total do Caçador com base em nível, atributos,
 * bônus passivo de Shadow Soldiers e volume recente de treino.
 */
export function calcularPoderCombateJogador(perfil: JogadorPvpPerfil): number {
  const baseAtributos =
    perfil.forca * 4.2 +
    perfil.resistencia * 3.1 +
    perfil.velocidade * 2.8 +
    perfil.vitalidade * 2.9 +
    perfil.disciplina * 2.2 +
    perfil.hacking * 2.1;

  const baseNivel = Math.max(1, perfil.nivel) * 14;

  const volumeHistorico = (perfil.sessoesHistorico || []).reduce(
    (acc, s) => acc + (s.finalizado === false ? 0 : s.volumeTotalKg || 0),
    0
  );
  const bonusVolumeTreino = Math.min(220, Math.floor(volumeHistorico / 500) * 6);
  const bonusSoldiers = Math.max(0, perfil.shadowSoldiersCount) * 12;

  const multiplicadorShadow = 1 + Math.max(0, perfil.bonusPassivoShadowPct) / 100;
  return Math.round((baseAtributos + baseNivel + bonusVolumeTreino + bonusSoldiers) * multiplicadorShadow);
}

/**
 * Estima a chance de vitória exibida antes do duelo (12% a 95%).
 */
export function estimarChanceVitoriaPvp(poderJogador: number, poderOponente: number): number {
  if (poderOponente <= 0) return 95;
  const ratio = poderJogador / poderOponente;
  const raw = 50 + (ratio - 1) * 65;
  return Math.round(Math.min(95, Math.max(12, raw)));
}

/**
 * Conta a sequência atual de vitórias consecutivas em duelos PvP simulados.
 */
export function calcularSequenciaVitoriasPvp(historico: ResultadoPvpSimulado[]): number {
  let streak = 0;
  for (const duelo of historico) {
    if (!duelo.vitoria) break;
    streak += 1;
  }
  return streak;
}

/**
 * Simula um duelo PvP turno a turno contra um Monstro ou Caçador Rival.
 * Aceita `rollFn` opcional para testes determinísticos.
 */
export function simularDueloPvp(params: {
  perfil: JogadorPvpPerfil;
  oponente: PvpOponente;
  sequenciaVitoriasAtual?: number;
  rollFn?: () => number;
  agoraIso?: string;
}): ResultadoPvpSimulado {
  const {
    perfil,
    oponente,
    sequenciaVitoriasAtual = 0,
    rollFn = Math.random,
    agoraIso = new Date().toISOString(),
  } = params;

  const poderJogador = calcularPoderCombateJogador(perfil);
  const poderOponente = oponente.poderCombate;

  const hpMaxJogador = Math.round(
    180 + perfil.vitalidade * 8 + perfil.resistencia * 5 + perfil.nivel * 10
  );
  const hpMaxOponente = Math.round(
    165 + oponente.atributos.resistencia * 6 + oponente.nivel * 11 + poderOponente * 0.14
  );

  let hpJogador = hpMaxJogador;
  let hpOponente = hpMaxOponente;

  const bonusShadowMult = 1 + Math.max(0, perfil.bonusPassivoShadowPct) / 100;
  const ataqueJogadorBase = (18 + perfil.forca * 1.45 + perfil.nivel * 1.6) * bonusShadowMult;
  const defesaJogador = perfil.resistencia * 0.55 + perfil.disciplina * 0.35;

  const ataqueOponenteBase = 16 + oponente.atributos.forca * 1.32 + oponente.nivel * 1.5;
  const defesaOponente = oponente.atributos.resistencia * 0.52;

  const critChanceJogador = Math.min(0.42, 0.1 + (perfil.velocidade + perfil.hacking) * 0.0025);
  const critChanceOponente = Math.min(0.32, 0.08 + oponente.atributos.velocidade * 0.0018);

  const dodgeJogador = Math.min(0.28, 0.04 + perfil.velocidade * 0.0022);
  const dodgeOponente = Math.min(0.22, 0.03 + oponente.atributos.velocidade * 0.0016);

  const turnos: PvpTurnoLog[] = [];
  const maxTurnos = 14;
  let turno = 1;
  let vezDoJogador = perfil.velocidade >= oponente.atributos.velocidade;

  while (hpJogador > 0 && hpOponente > 0 && turno <= maxTurnos) {
    const variance = 0.88 + rollFn() * 0.24; // 0.88x to 1.12x

    if (vezDoJogador) {
      const esquiva = rollFn() < dodgeOponente;
      const critico = !esquiva && rollFn() < critChanceJogador;
      const danoBruto = Math.max(10, ataqueJogadorBase - defesaOponente * 0.45) * variance;
      const dano = esquiva ? 0 : Math.max(8, Math.round(danoBruto * (critico ? 1.65 : 1)));
      hpOponente = Math.max(0, hpOponente - dano);

      turnos.push({
        turno,
        atacante: 'jogador',
        acao: esquiva
          ? `${oponente.nome} desviou do seu ataque`
          : critico
          ? 'Golpe Crítico Sombrio'
          : 'Ataque de Combate',
        dano,
        critico,
        esquiva,
        hpJogadorRestante: hpJogador,
        hpOponenteRestante: hpOponente,
      });
    } else {
      const esquiva = rollFn() < dodgeJogador;
      const critico = !esquiva && rollFn() < critChanceOponente;
      const usaEspecial = turno % 3 === 0;
      const multEspecial = usaEspecial ? 1.25 : 1;
      const danoBruto =
        Math.max(8, ataqueOponenteBase * multEspecial - defesaJogador * 0.45) * variance;
      const dano = esquiva ? 0 : Math.max(6, Math.round(danoBruto * (critico ? 1.55 : 1)));
      hpJogador = Math.max(0, hpJogador - dano);

      turnos.push({
        turno,
        atacante: 'oponente',
        acao: esquiva
          ? `Você esquivou de ${usaEspecial ? oponente.habilidadeEspecial : 'ataque inimigo'}`
          : usaEspecial
          ? oponente.habilidadeEspecial
          : critico
          ? 'Contra-Ataque Crítico'
          : 'Investida',
        dano,
        critico,
        esquiva,
        hpJogadorRestante: hpJogador,
        hpOponenteRestante: hpOponente,
      });
    }

    vezDoJogador = !vezDoJogador;
    turno += 1;
  }

  const pctJogador = hpJogador / Math.max(1, hpMaxJogador);
  const pctOponente = hpOponente / Math.max(1, hpMaxOponente);
  const vitoria = hpOponente <= 0 || (hpJogador > 0 && pctJogador >= pctOponente);

  const bonusGiantSlayer =
    vitoria && RANK_ORDER[oponente.rank] > RANK_ORDER[perfil.rank];

  const streakMult = 1 + Math.min(0.25, Math.max(0, sequenciaVitoriasAtual) * 0.05);
  const giantXpMult = bonusGiantSlayer ? 1.35 : 1;
  const giantCrystalMult = bonusGiantSlayer ? 1.4 : 1;

  const xpGanho = vitoria
    ? Math.round(oponente.recompensaXp * streakMult * giantXpMult)
    : Math.max(15, Math.round(oponente.recompensaXp * 0.2));

  const cristaisGanhos = vitoria
    ? Math.max(1, Math.round(oponente.recompensaCristais * giantCrystalMult))
    : 0;

  return {
    id: gerarId('pvp'),
    oponenteId: oponente.id,
    oponenteNome: oponente.nome,
    oponenteTipo: oponente.tipo,
    oponenteRank: oponente.rank,
    data: agoraIso,
    vitoria,
    poderJogador,
    poderOponente,
    hpMaxJogador,
    hpMaxOponente,
    hpFinalJogador: hpJogador,
    hpFinalOponente: hpOponente,
    xpGanho,
    cristaisGanhos,
    bonusGiantSlayer,
    turnos,
  };
}
