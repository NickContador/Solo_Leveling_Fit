import { describe, it, expect } from 'vitest';
import {
  calcularGanhoXP,
  gerarId,
  normalizarCargaKg,
  normalizarRepeticoes,
  normalizarRpe,
  processarFinalizacaoSessao,
} from './workoutLogic';
import { SessaoTreino } from '../types';
import {
  calcularXpAcumuladoTotal,
  getProximoRankInfo,
  getVolumeMilestone,
} from '../components/RankBadge';
import {
  avaliarResultadoDuelo,
  calcularConquistasDesbloqueadas,
  calcularResumoSemanalSessoes,
  calcularSerieDiariaUltimos7Dias,
  calcularVolumeGhostNoTempo,
  construirLeaderboardSemanal,
  gerarSerieComparativaDuelo,
} from './duelLogic';
import {
  HIGH_VOLUME_SET_THRESHOLD_KG,
  HIGH_VOLUME_WORKOUT_THRESHOLD_KG,
  avaliarTriggerShadowQuest,
  calcularBonusPassivoSoldiersPct,
  calcularChanceExtracaoSessao,
  converterQuestEmShadowSoldier,
  criarCyberLogChallengeDeQuest,
  gerarDesafioCyberLogPorSerie,
  gerarDesafioCyberLogPorSessao,
  gerarShadowQuestDeSessao,
  isHighVolumeSet,
  isHighVolumeWorkout,
  verificarRespostaCyberLog,
} from './shadowExtractionLogic';
import {
  getRankBadgeFrames,
  resolveRankBadgeVisual,
} from './rankBadgeConfig';
import { SoundManager, soundManager } from './audioAlert';
import {
  TAILWIND_BREAKPOINTS,
  getActiveTailwindBreakpoint,
  resolveResponsiveLayout,
} from '../hooks/useResponsiveLayout';
import { SHADOW_GHOSTS } from '../data/shadowGhosts';
import { PVP_OPPONENTS } from '../data/pvpOpponents';
import {
  calcularPoderCombateJogador,
  calcularSequenciaVitoriasPvp,
  estimarChanceVitoriaPvp,
  simularDueloPvp,
} from './pvpDuelLogic';
import { INITIAL_CONQUISTAS, SECURITY_CHALLENGES } from '../data/mockData';

const criarSessaoBase = (override?: Partial<SessaoTreino>): SessaoTreino => ({
  id: 'sessao_teste_1',
  nome: 'Treino Push',
  dataInicio: new Date(1_700_000_000_000).toISOString(),
  tempoTotalSegundos: 0,
  finalizado: false,
  volumeTotalKg: 0,
  totalSeries: 0,
  totalReps: 0,
  prsBatidos: [],
  exercicios: [
    {
      id: 'ex_s_1',
      exercicioId: 'ex_supino_reto',
      nome: 'Supino Reto com Barra',
      grupoMuscular: 'Peito',
      descansoPadraoSegundos: 90,
      series: [
        {
          id: 'st_1',
          numero: 1,
          tipo: 'normal',
          cargaKg: 80,
          repeticoes: 8,
          rpe: 8,
          concluida: true,
        },
        {
          id: 'st_2',
          numero: 2,
          tipo: 'normal',
          cargaKg: 90,
          repeticoes: 6,
          rpe: 9,
          concluida: true,
        },
      ],
    },
  ],
  ...override,
});

describe('workoutLogic', () => {
  it('calculates XP from intensity, session duration, and volume', () => {
    const xp = calcularGanhoXP(8, 45, 5000);
    // 50 (base) + 120 (8*15) + 90 (45*2) + 200 (5000/25) = 460
    expect(xp).toBe(460);
  });

  it('deduplicates PRs within the same session for the same exercise and keeps the best PR', () => {
    const sessao = criarSessaoBase();
    const agoraMs = 1_700_000_000_000 + 40 * 60 * 1000; // 40 min

    const resultado = processarFinalizacaoSessao({
      sessao,
      recordesPessoais: {
        ex_supino_reto: {
          exercicioId: 'ex_supino_reto',
          exercicioNome: 'Supino Reto com Barra',
          cargaMaxKg: 75,
          repeticoes: 8,
          estimativa1RM: 95,
          data: '2026-10-01',
        },
      },
      xpAtualEstado: 0,
      nivelAtualEstado: 1,
      modoApp: 'hunter',
      agoraMs,
    });

    // Both 80kgx8 and 90kgx6 beat 75kg, but should count only 1 PR (the highest: 90kg x 6)
    expect(resultado.novosPrs).toHaveLength(1);
    expect(resultado.novosPrs[0]).toContain('90kg × 6 reps');
    expect(resultado.novosRecordesMap['ex_supino_reto'].cargaMaxKg).toBe(90);
    expect(resultado.sessaoConcluida.detalhesCalculoXP?.prs).toBe(150);
  });

  it('triggers level up in hunter mode when XP crosses threshold and suppresses subiuDeNivel in classic mode', () => {
    const sessao = criarSessaoBase();
    const agoraMs = 1_700_000_000_000 + 30 * 60 * 1000;

    const hunterResult = processarFinalizacaoSessao({
      sessao,
      recordesPessoais: {},
      xpAtualEstado: 100,
      nivelAtualEstado: 1, // threshold = 150
      modoApp: 'hunter',
      agoraMs,
    });

    expect(hunterResult.ultrapassouLimite).toBe(true);
    expect(hunterResult.subiuDeNivel).toBe(true);
    expect(hunterResult.novoNivel).toBeGreaterThan(1);

    const classicResult = processarFinalizacaoSessao({
      sessao,
      recordesPessoais: {},
      xpAtualEstado: 100,
      nivelAtualEstado: 1,
      modoApp: 'classico',
      agoraMs,
    });

    expect(classicResult.subiuDeNivel).toBe(false);
  });

  it('normalizes invalid, negative, and out-of-range set inputs', () => {
    expect(normalizarCargaKg(Number.NaN)).toBe(0);
    expect(normalizarCargaKg(-25)).toBe(0);
    expect(normalizarCargaKg(5000)).toBe(2000);
    expect(normalizarCargaKg(82.5)).toBe(82.5);

    expect(normalizarRepeticoes(Number.NaN)).toBe(0);
    expect(normalizarRepeticoes(-3)).toBe(0);
    expect(normalizarRepeticoes(12.9)).toBe(12);
    expect(normalizarRepeticoes(999)).toBe(500);

    expect(normalizarRpe(Number.NaN)).toBe(8);
    expect(normalizarRpe(2)).toBe(6);
    expect(normalizarRpe(15)).toBe(10);
  });

  it('generates unique prefixed IDs', () => {
    const id1 = gerarId('st');
    const id2 = gerarId('st');
    expect(id1.startsWith('st_')).toBe(true);
    expect(id1).not.toBe(id2);
  });
});

describe('RankBadge helpers', () => {
  it('computes total accumulated XP across levels', () => {
    expect(calcularXpAcumuladoTotal(1, 0)).toBe(0);
    expect(calcularXpAcumuladoTotal(1, 75)).toBe(75);
    expect(calcularXpAcumuladoTotal(2, 50)).toBe(200); // 150 + 50
    expect(calcularXpAcumuladoTotal(4, 10)).toBe(910); // 150 + 300 + 450 + 10
  });

  it('computes next rank targets and volume milestones accurately', () => {
    expect(getProximoRankInfo(1)).toEqual({ proximoRank: 'D', nivelAlvo: 5 });
    expect(getProximoRankInfo(5)).toEqual({ proximoRank: 'C', nivelAlvo: 10 });
    expect(getProximoRankInfo(50)).toEqual({ proximoRank: null, nivelAlvo: null });

    const tier1 = getVolumeMilestone(2500);
    expect(tier1.metaAtualKg).toBe(5000);
    expect(tier1.porcentagem).toBe(50);
    expect(tier1.classeCarga).toBe('Iniciado de Ferro');

    const maxTier = getVolumeMilestone(700000);
    expect(maxTier.porcentagem).toBe(100);
    expect(maxTier.classeCarga).toBe('Entidade Suprema');
  });
});

describe('duelLogic and Bestiary achievements', () => {
  it('interpolates Shadow Ghost volume along checkpoints in real time', () => {
    const ghost = SHADOW_GHOSTS[0]; // 3200 kg over 1800s
    expect(calcularVolumeGhostNoTempo(ghost, 0)).toBe(0);
    const midVol = calcularVolumeGhostNoTempo(ghost, ghost.duracaoAlvoSegundos / 2);
    expect(midVol).toBeGreaterThan(0);
    expect(midVol).toBeLessThan(ghost.volumeAlvoKg);
    expect(calcularVolumeGhostNoTempo(ghost, ghost.duracaoAlvoSegundos + 120)).toBe(ghost.volumeAlvoKg);
  });

  it('evaluates duel victory/defeat and builds real-time comparison series', () => {
    const ghost = SHADOW_GHOSTS[1]; // 5400 kg, +220 XP
    const vitoria = avaliarResultadoDuelo(ghost, 6000, 1800);
    expect(vitoria.vitoria).toBe(true);
    expect(vitoria.diferencaKg).toBe(600);
    expect(vitoria.xpBonusGanho).toBe(ghost.xpBonusVitoria);

    const derrota = avaliarResultadoDuelo(ghost, 4200, 1800);
    expect(derrota.vitoria).toBe(false);
    expect(derrota.diferencaKg).toBe(-1200);
    expect(derrota.xpBonusGanho).toBe(0);

    const serie = gerarSerieComparativaDuelo(ghost, 2800, 900);
    expect(serie.length).toBeGreaterThanOrEqual(7);
  });

  it('unlocks Bestiary category and Rank Duel achievements accurately', () => {
    const cryptoIds = SECURITY_CHALLENGES.filter(c => c.categoria === 'Criptografia').map(c => c.id);
    const injectionIds = SECURITY_CHALLENGES.filter(
      c => c.categoria === 'SQL Injection' || c.categoria === 'XSS'
    ).map(c => c.id);

    const conquistas = calcularConquistasDesbloqueadas({
      conquistasBase: INITIAL_CONQUISTAS,
      totalTreinos: 10,
      nivel: 10,
      desafiosResolvidos: [...cryptoIds, ...injectionIds],
      challengesCatalog: SECURITY_CHALLENGES,
      duelosHistorico: [avaliarResultadoDuelo(SHADOW_GHOSTS[0], 4000, 1500)],
    });

    const byId = Object.fromEntries(conquistas.map(c => [c.id, c.desbloqueada]));
    expect(byId.c6).toBe(true); // >= 3 security challenges
    expect(byId.c7).toBe(true); // all Cryptography
    expect(byId.c8).toBe(true); // all SQLi + XSS
    expect(byId.c9).toBe(true); // 1 duel win
    expect(byId.c10).toBe(false); // needs 3 duel wins
  });
});

describe('shadowExtractionLogic and weekly Duel Leaderboard', () => {
  it('generates Shadow Quests from finalized workouts and converts them into permanent Shadow Soldiers', () => {
    const sessaoFinalizada = criarSessaoBase({
      finalizado: true,
      volumeTotalKg: 9000,
      totalSeries: 16,
      totalReps: 140,
      tempoTotalSegundos: 2700,
      dataFim: new Date(1_700_000_000_000).toISOString(),
    });

    const questVol = gerarShadowQuestDeSessao(sessaoFinalizada, 'volume');
    expect(questVol).not.toBeNull();
    expect(questVol!.soldierRank).toBe('B');
    expect(questVol!.bonusXpPassivoPct).toBe(6);

    const falha = converterQuestEmShadowSoldier(questVol!, { volumeLogadoKg: 50 });
    expect(falha.sucesso).toBe(false);

    const sucesso = converterQuestEmShadowSoldier(questVol!, {
      volumeLogadoKg: questVol!.metaVolumeKg,
    });
    expect(sucesso.sucesso).toBe(true);
    expect(sucesso.soldier?.bonusXpPassivoPct).toBe(6);

    const questTempo = gerarShadowQuestDeSessao(sessaoFinalizada, 'tempo');
    expect(questTempo?.tipoDesafio).toBe('tempo');
    const sucessoTempo = converterQuestEmShadowSoldier(questTempo!, {
      segundosLogados: questTempo!.metaSegundos,
    });
    expect(sucessoTempo.sucesso).toBe(true);

    const questCyber = gerarShadowQuestDeSessao(sessaoFinalizada, 'cyberlog');
    expect(questCyber?.tipoDesafio).toBe('cyberlog');
    expect(questCyber?.cyberLogPayload).toBeTruthy();
    const falhaCyber = converterQuestEmShadowSoldier(questCyber!, {
      cyberLogResposta: 'WRONG_ANSWER',
    });
    expect(falhaCyber.sucesso).toBe(false);
    const sucessoCyber = converterQuestEmShadowSoldier(questCyber!, {
      cyberLogResposta: questCyber!.cyberLogRespostaEsperada,
    });
    expect(sucessoCyber.sucesso).toBe(true);
    expect(sucessoCyber.soldier?.especialidade).toBe('Cyber-Log & Extração');

    const bonusTotal = calcularBonusPassivoSoldiersPct([
      sucesso.soldier!,
      sucessoTempo.soldier!,
      sucessoCyber.soldier!,
    ]);
    expect(bonusTotal).toBe(18);
  });

  it('builds weekly total volume leaderboard from session history and preserves best record ghost refs', () => {
    const agoraMs = 1_700_000_000_000;
    const sessaoRecente = criarSessaoBase({
      id: 's_sem_1',
      finalizado: true,
      volumeTotalKg: 7500,
      totalSeries: 15,
      totalReps: 120,
      dataInicio: new Date(agoraMs - 2 * 86400 * 1000).toISOString(),
      dataFim: new Date(agoraMs - 2 * 86400 * 1000).toISOString(),
    });
    const sessaoAntiga = criarSessaoBase({
      id: 's_antiga',
      finalizado: true,
      volumeTotalKg: 12000,
      totalSeries: 20,
      totalReps: 160,
      dataInicio: new Date(agoraMs - 14 * 86400 * 1000).toISOString(),
      dataFim: new Date(agoraMs - 14 * 86400 * 1000).toISOString(),
    });

    const resumo = calcularResumoSemanalSessoes([sessaoRecente, sessaoAntiga], null, agoraMs);
    expect(resumo.sessoesSemana).toHaveLength(1);
    expect(resumo.volumeSemanalKg).toBe(7500);
    expect(resumo.seriesSemana).toBe(15);
    expect(resumo.repsSemana).toBe(120);
    expect(resumo.mediaVolumeSessaoKg).toBe(7500);
    expect(resumo.melhorSessaoKg).toBe(12000);

    const board = construirLeaderboardSemanal({
      sessoesHistorico: [sessaoRecente, sessaoAntiga],
      sessaoAtiva: null,
      nivelUsuario: 12,
      nomeUsuario: 'Caçador Teste',
      rankUsuario: 'C',
      agoraMs,
    });

    const userRow = board.find(e => e.isUsuario);
    expect(userRow).toBeDefined();
    expect(userRow!.volumeSemanalKg).toBe(7500);
    expect(userRow!.melhorSessaoKg).toBe(12000);
    expect(userRow!.sessoesSemana).toBe(1);
    expect(userRow!.seriesSemana).toBe(15);
    expect(userRow!.mediaVolumeSessaoKg).toBe(7500);
    expect(board[0].volumeSemanalKg).toBeGreaterThanOrEqual(board[1].volumeSemanalKg);
    expect(board.every(e => e.ghostRef !== null)).toBe(true);
  });

  it('triggers Cyber-Log Shadow Extraction on high-volume sets and awards Extraction Point passive XP without double counting', () => {
    expect(isHighVolumeSet(40, 10)).toBe(false); // 400 < 450
    expect(isHighVolumeSet(100, 5)).toBe(true); // 500 >= HIGH_VOLUME_SET_THRESHOLD_KG
    expect(HIGH_VOLUME_SET_THRESHOLD_KG).toBe(450);

    const challenge = gerarDesafioCyberLogPorSerie({
      serieId: 'st_hv_1',
      exercicioNome: 'Agachamento Livre',
      cargaKg: 120,
      repeticoes: 5,
    });

    expect(challenge.setVolumeKg).toBe(600);
    expect(verificarRespostaCyberLog(challenge, 'wrong_entry')).toBe(false);
    expect(verificarRespostaCyberLog(challenge, `  ${challenge.expectedAnswer.toLowerCase()}  `)).toBe(true);

    const cyberSoldier = {
      id: 'soldier_cl_1',
      nome: challenge.soldierName,
      rank: challenge.soldierRank,
      especialidade: 'Cyber-Log Extraction',
      sessaoOrigemId: 'sessao_1',
      sessaoOrigemNome: challenge.exercicioNome,
      volumeOrigemKg: challenge.setVolumeKg,
      bonusXpPassivoPct: 2,
      dataExtracao: new Date(1_700_000_000_000).toISOString(),
    };
    const questSoldier = {
      id: 'soldier_q_1',
      nome: 'Igris',
      rank: 'B' as const,
      especialidade: 'Sobrecarga de Volume',
      sessaoOrigemId: 'sessao_1',
      sessaoOrigemNome: 'Treino Push',
      volumeOrigemKg: 9000,
      bonusXpPassivoPct: 6,
      dataExtracao: new Date(1_700_000_000_000).toISOString(),
    };

    // 1 extraction point (+2%) + 1 quest soldier (+6%) = 8%, without double-counting cyberSoldier
    expect(calcularBonusPassivoSoldiersPct([cyberSoldier, questSoldier], 1)).toBe(8);

    // End-of-workout high-volume Cyber-Log extraction check
    expect(isHighVolumeWorkout(2000)).toBe(false);
    expect(isHighVolumeWorkout(HIGH_VOLUME_WORKOUT_THRESHOLD_KG)).toBe(true);
    const sessionChallenge = gerarDesafioCyberLogPorSessao({
      sessaoId: 'sessao_hv_99',
      sessaoNome: 'Leg Day Monstro',
      volumeTotalKg: 6400,
    });
    expect(sessionChallenge.setVolumeKg).toBe(6400);
    expect(sessionChallenge.expiresInSeconds).toBe(90);
    expect(verificarRespostaCyberLog(sessionChallenge, sessionChallenge.expectedAnswer)).toBe(true);
  });

  it('evaluates probability-based Shadow Extraction triggers on completed workouts and builds Cyber-Log mini-game challenges', () => {
    const sessaoIncompleta = criarSessaoBase({ finalizado: false, volumeTotalKg: 0, totalSeries: 0 });
    expect(calcularChanceExtracaoSessao(sessaoIncompleta)).toBe(0);

    const sessaoFinalizada = criarSessaoBase({
      id: 'sessao_prob_1',
      finalizado: true,
      volumeTotalKg: 6000,
      totalSeries: 12,
      totalReps: 100,
      prsBatidos: ['Supino Reto'],
      dataFim: new Date(1_700_000_000_000).toISOString(),
    });

    const chance = calcularChanceExtracaoSessao(sessaoFinalizada);
    // 57 + floor(6000/600)=10 + floor(12/4)=3 + 6 = 76
    expect(chance).toBe(76);

    const missResult = avaliarTriggerShadowQuest(sessaoFinalizada, 0.95);
    expect(missResult.rollResult.chancePct).toBe(76);
    expect(missResult.rollResult.rollValue).toBe(95);
    expect(missResult.rollResult.triggered).toBe(false);
    expect(missResult.quest).toBeNull();

    const hitResult = avaliarTriggerShadowQuest(sessaoFinalizada, 0.25);
    expect(hitResult.rollResult.chancePct).toBe(76);
    expect(hitResult.rollResult.rollValue).toBe(25);
    expect(hitResult.rollResult.triggered).toBe(true);
    expect(hitResult.quest).not.toBeNull();

    const challenge = criarCyberLogChallengeDeQuest(hitResult.quest!);
    expect(challenge.encodedLog).toBe(hitResult.quest!.cyberLogPayload);
    expect(challenge.expectedAnswer).toBe(hitResult.quest!.cyberLogRespostaEsperada);
    expect(challenge.soldierRank).toBe(hitResult.quest!.soldierRank);
    expect(challenge.bonusPassivePct).toBe(hitResult.quest!.bonusXpPassivoPct);
  });
});

describe('rankBadgeConfig and soundManager mute state', () => {
  it('unlocks new RankBadge frames progressively with Hunter level and resolves custom colors', () => {
    const lvl1Frames = getRankBadgeFrames(1);
    expect(lvl1Frames.filter(f => f.desbloqueada).map(f => f.id)).toEqual(['padrao']);

    const lvl12Frames = getRankBadgeFrames(12);
    expect(lvl12Frames.filter(f => f.desbloqueada).map(f => f.id)).toEqual([
      'padrao',
      'forja_ferro',
      'cibernetica',
    ]);

    const lvl35Frames = getRankBadgeFrames(35);
    expect(lvl35Frames.every(f => f.desbloqueada)).toBe(true);

    // Falls back to default frame if requested frame is locked at current level
    const lockedFallback = resolveRankBadgeVisual({
      config: { corPersonalizada: 'cyan', molduraId: 'soberano_solar' },
      corRank: '#94a3b8',
      nivel: 5,
    });
    expect(lockedFallback.corAtiva).toBe('#22d3ee');
    expect(lockedFallback.molduraAtiva.id).toBe('padrao');

    const unlockedCustom = resolveRankBadgeVisual({
      config: { corPersonalizada: 'purple', molduraId: 'monarca_sombrio' },
      corRank: '#94a3b8',
      nivel: 22,
    });
    expect(unlockedCustom.corAtiva).toBe('#a855f7');
    expect(unlockedCustom.molduraAtiva.id).toBe('monarca_sombrio');
  });

  it('respects mute state on soundManager without throwing when muted or unmuted', () => {
    soundManager.setMuted(true);
    expect(soundManager.isMuted()).toBe(true);
    expect(() => {
      soundManager.playClassicRpgLevelUp();
      soundManager.playChallengeSuccess();
      soundManager.playHackerAccess();
      soundManager.playXPGain();
    }).not.toThrow();

    soundManager.setMuted(false);
    expect(soundManager.isMuted()).toBe(false);
  });

  it('synthesizes Web Audio API tones for level up, set completion, challenge success, and Shadow Quest victory only when unmuted', () => {
    const oscillatorsCreated: Array<{ type: string; freq: number }> = [];
    class MockAudioContext {
      currentTime = 0;
      state = 'running';
      destination = {};
      resume = () => Promise.resolve();
      createOscillator() {
        const oscRecord = { type: 'sine', freq: 0 };
        oscillatorsCreated.push(oscRecord);
        return {
          get type() {
            return oscRecord.type;
          },
          set type(val: string) {
            oscRecord.type = val;
          },
          frequency: {
            setValueAtTime: (val: number) => {
              oscRecord.freq = val;
            },
          },
          connect: () => {},
          start: () => {},
          stop: () => {},
        };
      }
      createGain() {
        return {
          gain: {
            setValueAtTime: () => {},
            linearRampToValueAtTime: () => {},
            exponentialRampToValueAtTime: () => {},
          },
          connect: () => {},
        };
      }
    }

    const originalWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = { AudioContext: MockAudioContext };

    try {
      const manager = new SoundManager();
      manager.setMuted(true);
      manager.playClassicRpgLevelUp();
      manager.playSetComplete();
      manager.playShadowQuestVictory();
      manager.playChallengeSuccess();
      expect(oscillatorsCreated).toHaveLength(0);

      manager.setMuted(false);
      manager.playClassicRpgLevelUp();
      expect(oscillatorsCreated.length).toBe(7);

      const countAfterLevelUp = oscillatorsCreated.length;
      manager.playSetComplete();
      expect(oscillatorsCreated.length).toBe(countAfterLevelUp + 4);

      const countAfterSet = oscillatorsCreated.length;
      manager.playShadowQuestVictory();
      expect(oscillatorsCreated.length).toBe(countAfterSet + 8);

      const countAfterShadow = oscillatorsCreated.length;
      manager.playChallengeSuccess();
      expect(oscillatorsCreated.length).toBeGreaterThan(countAfterShadow);
    } finally {
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = originalWindow;
      }
    }
  });
});

describe('useResponsiveLayout breakpoint and density resolution', () => {
  it('resolves all Tailwind CSS breakpoints accurately', () => {
    expect(TAILWIND_BREAKPOINTS).toEqual({
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      '2xl': 1536,
    });

    expect(getActiveTailwindBreakpoint(375)).toBe('base');
    expect(getActiveTailwindBreakpoint(639)).toBe('base');
    expect(getActiveTailwindBreakpoint(640)).toBe('sm');
    expect(getActiveTailwindBreakpoint(768)).toBe('md');
    expect(getActiveTailwindBreakpoint(1024)).toBe('lg');
    expect(getActiveTailwindBreakpoint(1280)).toBe('xl');
    expect(getActiveTailwindBreakpoint(1536)).toBe('2xl');
  });

  it('adjusts content density, typography, and spacing tokens across mobile, tablet, and desktop', () => {
    const mobileSmall = resolveResponsiveLayout(375);
    expect(mobileSmall.breakpoint).toBe('base');
    expect(mobileSmall.isSmallMobile).toBe(true);
    expect(mobileSmall.isMobile).toBe(true);
    expect(mobileSmall.isTablet).toBe(false);
    expect(mobileSmall.isDesktop).toBe(false);
    expect(mobileSmall.density).toBe('compact');
    expect(mobileSmall.isCompact).toBe(true);
    expect(mobileSmall.spacing.cardPadding).toBe('p-3.5');
    expect(mobileSmall.spacing.touchTarget).toBe('min-h-[44px]');
    expect(mobileSmall.typography.heroTitle).toContain('text-xl');
    expect(mobileSmall.typography.bodyText).toContain('text-xs');

    const mobileLarge = resolveResponsiveLayout(680);
    expect(mobileLarge.breakpoint).toBe('sm');
    expect(mobileLarge.isSmallMobile).toBe(false);
    expect(mobileLarge.isMobile).toBe(true);
    expect(mobileLarge.density).toBe('comfortable');

    const tablet = resolveResponsiveLayout(820);
    expect(tablet.breakpoint).toBe('md');
    expect(tablet.isMobile).toBe(false);
    expect(tablet.isTablet).toBe(true);
    expect(tablet.isDesktop).toBe(false);
    expect(tablet.density).toBe('comfortable');
    expect(tablet.spacing.cardPadding).toBe('p-5');
    expect(tablet.typography.heroTitle).toContain('text-2xl');

    const desktop = resolveResponsiveLayout(1280);
    expect(desktop.breakpoint).toBe('xl');
    expect(desktop.isDesktop).toBe(true);
    expect(desktop.density).toBe('spacious');
    expect(desktop.isCompact).toBe(false);
    expect(desktop.spacing.cardPadding).toBe('p-6');
    expect(desktop.typography.heroTitle).toContain('text-3xl');
  });

  it('supports explicit densityOverride and sanitizes invalid viewport widths', () => {
    const forcedCompact = resolveResponsiveLayout(1280, 'compact');
    expect(forcedCompact.breakpoint).toBe('xl');
    expect(forcedCompact.isDesktop).toBe(true);
    expect(forcedCompact.density).toBe('compact');
    expect(forcedCompact.isCompact).toBe(true);
    expect(forcedCompact.spacing.cardPadding).toBe('p-3.5');

    const fallback = resolveResponsiveLayout(Number.NaN);
    expect(fallback.width).toBe(TAILWIND_BREAKPOINTS.lg);
    expect(fallback.breakpoint).toBe('lg');
    expect(fallback.density).toBe('spacious');
  });
});

describe('calcularSerieDiariaUltimos7Dias', () => {
  it('aggregates last 7 days volume, completed workouts, series, and live active sets accurately', () => {
    const agoraMs = new Date(2026, 11, 9, 14, 0, 0).getTime();
    const sHoje = criarSessaoBase({
      id: 's_hoje',
      finalizado: true,
      volumeTotalKg: 4200,
      totalSeries: 10,
      tempoTotalSegundos: 2400,
      dataInicio: new Date(2026, 11, 9, 9, 0, 0).toISOString(),
      dataFim: new Date(2026, 11, 9, 9, 40, 0).toISOString(),
    });
    const s3Dias = criarSessaoBase({
      id: 's_3d',
      finalizado: true,
      volumeTotalKg: 6000,
      totalSeries: 14,
      tempoTotalSegundos: 3000,
      dataInicio: new Date(2026, 11, 6, 10, 0, 0).toISOString(),
      dataFim: new Date(2026, 11, 6, 10, 50, 0).toISOString(),
    });
    const sForaJanela = criarSessaoBase({
      id: 's_old',
      finalizado: true,
      volumeTotalKg: 9500,
      totalSeries: 20,
      tempoTotalSegundos: 3600,
      dataInicio: new Date(2026, 11, 1, 10, 0, 0).toISOString(),
      dataFim: new Date(2026, 11, 1, 11, 0, 0).toISOString(),
    });
    const sessaoLive: SessaoTreino = criarSessaoBase({
      id: 's_live',
      finalizado: false,
      exercicios: [
        {
          id: 'ex_l1',
          exercicioId: 'ex_supino_reto',
          nome: 'Supino Reto',
          grupoMuscular: 'Peito',
          descansoPadraoSegundos: 90,
          series: [
            { id: 'sl_1', numero: 1, tipo: 'normal', cargaKg: 80, repeticoes: 10, concluida: true },
            { id: 'sl_2', numero: 2, tipo: 'normal', cargaKg: 80, repeticoes: 10, concluida: false },
          ],
        },
      ],
    });

    const resumo = calcularSerieDiariaUltimos7Dias([sHoje, s3Dias, sForaJanela], sessaoLive, agoraMs);

    expect(resumo.dias).toHaveLength(7);
    expect(resumo.dias[6].isHoje).toBe(true);
    expect(resumo.treinosConcluidos).toBe(2);
    expect(resumo.volumeLiveAtivaKg).toBe(800);
    expect(resumo.volumeTotalKg).toBe(11000);
    expect(resumo.seriesTotal).toBe(25);
    expect(resumo.tempoTotalSegundos).toBe(5400);
    expect(resumo.dias[6].volumeKg).toBe(5000);
    expect(resumo.dias[6].treinosConcluidos).toBe(1);
    expect(resumo.dias[3].volumeKg).toBe(6000);
    expect(resumo.dias[3].treinosConcluidos).toBe(1);
  });
});

describe('pvpDuelLogic simulated PvP rank duels', () => {
  it('computes player Combat Power from attributes, level, Shadow bonus, and workout volume', () => {
    const cpBase = calcularPoderCombateJogador({
      nivel: 5,
      rank: 'D',
      forca: 20,
      resistencia: 16,
      velocidade: 18,
      disciplina: 15,
      vitalidade: 14,
      hacking: 15,
      bonusPassivoShadowPct: 0,
      shadowSoldiersCount: 0,
      sessoesHistorico: [],
    });

    const cpComBonus = calcularPoderCombateJogador({
      nivel: 5,
      rank: 'D',
      forca: 20,
      resistencia: 16,
      velocidade: 18,
      disciplina: 15,
      vitalidade: 14,
      hacking: 15,
      bonusPassivoShadowPct: 10,
      shadowSoldiersCount: 2,
      sessoesHistorico: [
        criarSessaoBase({ finalizado: true, volumeTotalKg: 5000 }),
      ],
    });

    expect(cpBase).toBeGreaterThan(200);
    expect(cpComBonus).toBeGreaterThan(cpBase);
    expect(estimarChanceVitoriaPvp(cpComBonus, 200)).toBeGreaterThan(70);
    expect(estimarChanceVitoriaPvp(100, 2000)).toBe(12);
  });

  it('simulates turn-by-turn PvP duel, awards XP and Shadow Crystals with Giant Slayer bonus on higher rank victory', () => {
    const oponenteRankC = PVP_OPPONENTS.find(o => o.rank === 'C' && o.tipo === 'monstro')!;
    const resultadoVitoria = simularDueloPvp({
      perfil: {
        nivel: 9,
        rank: 'D',
        forca: 65,
        resistencia: 50,
        velocidade: 55,
        disciplina: 40,
        vitalidade: 48,
        hacking: 35,
        bonusPassivoShadowPct: 12,
        shadowSoldiersCount: 2,
      },
      oponente: oponenteRankC,
      sequenciaVitoriasAtual: 2,
      rollFn: () => 0.5,
    });

    expect(resultadoVitoria.vitoria).toBe(true);
    expect(resultadoVitoria.turnos.length).toBeGreaterThan(0);
    expect(resultadoVitoria.bonusGiantSlayer).toBe(true);
    expect(resultadoVitoria.xpGanho).toBeGreaterThan(oponenteRankC.recompensaXp);
    expect(resultadoVitoria.cristaisGanhos).toBeGreaterThan(oponenteRankC.recompensaCristais);

    const oponenteRankS = PVP_OPPONENTS.find(o => o.rank === 'S' && o.tipo === 'cacador')!;
    const resultadoDerrota = simularDueloPvp({
      perfil: {
        nivel: 1,
        rank: 'E',
        forca: 12,
        resistencia: 10,
        velocidade: 11,
        disciplina: 14,
        vitalidade: 10,
        hacking: 15,
        bonusPassivoShadowPct: 0,
        shadowSoldiersCount: 0,
      },
      oponente: oponenteRankS,
      rollFn: () => 0.5,
    });

    expect(resultadoDerrota.vitoria).toBe(false);
    expect(resultadoDerrota.cristaisGanhos).toBe(0);
    expect(resultadoDerrota.xpGanho).toBeGreaterThanOrEqual(15);
    expect(
      calcularSequenciaVitoriasPvp([resultadoVitoria, resultadoVitoria, resultadoDerrota])
    ).toBe(2);
  });
});





