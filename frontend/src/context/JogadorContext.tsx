import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { salvarLocal, carregarLocal } from '../services/persistenciaService';
import {
  APP_ATUALIZADO_EVENT,
  ESTADO_EXTERNO_EVENT,
  migrarDadosDoUsuario,
  registrarFlushEstado,
} from '../services/appUpdate';
import { buscarDadosNuvem, salvarNuvem, resolverConflito } from '../services/syncService';
import {
  adaptCoreToJogador,
  applyJogadorToCore,
  hasAscendCoreData,
  readAscendCore,
  setAuthScope,
} from '../services/ascendBridge';
import { ExercicioSessao, JogadorState, RecompensaTreinoHunter, SerieTreino, SessaoTreino } from '../types';
import { INITIAL_CATEGORIAS_TREINO, INITIAL_DADOS_GERAIS, INITIAL_EXERCICIOS } from '../data/mockData';
import { EXERCICIOS_CATALOGO_PADRAO } from '../data/exerciseCatalog';
import { ROTINAS_PADRAO_SOLO_LEGENDS } from '../data/defaultRoutines';
import { gerarHistorico30Dias } from '../utils/progressionData';
import { soundManager } from '../utils/audioAlert';
import { calcular1RM } from '../utils/oneRepMax';
import {
  calcularGanhoXP,
  calcularXpTreinoSoloLegends,
  gerarId,
  getHunterRankInfo,
  normalizarCargaKg,
  normalizarRepeticoes,
  normalizarRpe,
  processarFinalizacaoSessao,
} from '../utils/workoutLogic';
import { avaliarResultadoDuelo } from '../utils/duelLogic';
import {
  CRISTAL_CUSTO_INFUSAO,
  XP_POR_INFUSAO_CRISTAL,
  calcularSequenciaVitoriasPvp,
  simularDueloPvp,
} from '../utils/pvpDuelLogic';
import {
  avaliarTriggerShadowQuest,
  calcularBonusPassivoSoldiersPct,
  converterQuestEmShadowSoldier,
  gerarShadowQuestDeSessao,
  verificarRespostaCyberLog,
} from '../utils/shadowExtractionLogic';

export { getHunterRankInfo, calcularGanhoXP, calcularXpTreinoSoloLegends };

export interface GameAudioManager {
  isMuted: boolean;
  toggleMute: () => void;
  setMuted: (muted: boolean) => void;
  playLevelUp: () => void;
  playSetComplete: () => void;
  playShadowQuestVictory: () => void;
  playChallengeSuccess: () => void;
  playHackerAccess: () => void;
  playXPGain: () => void;
  playPRCelebration: () => void;
  playTimerTick: () => void;
  playTimerFinished: () => void;
}

interface JogadorContextType extends JogadorState {
  alternarModoApp: () => void;
  setModoApp: (modo: any) => void;
  iniciarSessaoTreino: (rotinaId?: string, nomeCustomizado?: string) => void;
  finalizarSessaoTreino: () => any;
  cancelarSessaoTreino: () => void;
  adicionarExercicioSessao: (exercicioId: string) => void;
  removerExercicioSessao: (exercicioIndex: number) => void;
  adicionarSerie: (exercicioIndex: number) => void;
  removerSerie: (exercicioIndex: number, serieId: string) => void;
  atualizarSerie: (exercicioIndex: number, serieId: string, dados: any) => void;
  concluirSerie: (exercicioIndex: number, serieId: string) => void;
  notificacaoHunter: any | null;
  fecharNotificacaoHunter: () => void;
  abrirNotificacaoHunter: (recompensa?: any) => void;
  calcularXpTreino: (sessao: any, novosPrs?: string[]) => any;
  calcularGanhoXP: (intensidade: number, tempoMinutos: number, volumeTotal: number) => number;
  jogador: JogadorState;
  iniciarRestTimer: (segundos: number, exercicioNome?: string) => void;
  pausarRestTimer: () => void;
  retomarRestTimer: () => void;
  ajustarTempoRestTimer: (deltaSegundos: number) => void;
  pararRestTimer: () => void;
  toggleMinimizarRestTimer: () => void;
  criarRotina: (rotina: any) => void;
  editarRotina: (id: string, rotina: any) => void;
  removerRotina: (id: string) => void;
  adicionarExercicioCatalogo: (exercicio: any) => any;
  removerExercicioCatalogo: (id: string) => void;
  adicionarMedidaCorporal: (medida: any) => void;
  removerMedidaCorporal: (id: string) => void;
  salvarRecordePessoal: (exercicioId: string, cargaKg: number, reps: number) => boolean;
  adicionarXP: (quantidade: number, estatistica?: any) => void;
  resetSubiuDeNivel: () => void;
  marcarComoSincronizado: () => void;
  salvarUrlFicha: (url: string) => void;
  salvarTextoFicha: (texto: string) => void;
  sincronizarComAcademia: (fichaAcademia: any[], novasCategorias?: any[], novosDadosGerais?: any) => void;
  adicionarExercicioPessoal: (ex: any) => void;
  criarCategoriaTreino: (letra: string, foco: string) => boolean;
  editarFocoCategoriaTreino: (categoriaId: string, novoFoco: string) => void;
  removerCategoriaTreino: (categoriaId: string) => void;
  adicionarExercicioEmTreino: (treinoIdOuNome: string, ex: any) => boolean;
  ajustarCargaExercicio: (id: string, novaCarga: number | string, cargaFormatada?: string) => void;
  removerExercicio: (id: string) => void;
  concluirExercicio: (id: string) => void;
  alternarConcluidoExercicio: (id: string) => void;
  setTreinoAtivoId: (id: string) => void;
  atualizarDadosGerais: (dados: any) => void;
  exportarFichaCacadorJson: () => string;
  importarFichaCacadorJson: (jsonStr: string) => boolean;
  resolverDesafioSeguranca: (desafioId: string, xpReconmpensa: number) => void;
  iniciarDueloRank: (ghost: any, rotinaId?: string) => void;
  iniciarComparacaoFantasma: (ghost: any) => void;
  cancelarDueloRank: () => void;
  desafiarOponentePvp: (oponente: any) => any;
  converterCristaisEmXp: (quantidadePacotes?: number) => any;
  tentarExtracaoSombra: (questId: string, log: any) => any;
  descartarShadowQuest: (questId: string) => void;
  executarRollShadowSession: (sessaoId: string) => any;
  concluirExtracaoCyberLog: (challenge: any, resposta: string) => any;
  bonusPassivoShadowPct: number;
  rankBadgeConfig: any;
  atualizarRankBadgeConfig: (config: any) => void;
  somMutado: boolean;
  alternarSomMutado: () => void;
  setSomMutado: (mutado: boolean) => void;
  audioManager: GameAudioManager;
  aplicarModeloDivisao: (modelo: 'ABC' | 'ABCD' | 'UPPER') => void;
  resetarProgresso: () => void;
  historicoProgresso: any[];
  adicionarProgressoAtributos: (forcaBoost: number, agilidadeBoost: number, resistenciaBoost: number, nota?: string) => void;
  tituloRank: string;
  rank: string;
  corRank: string;
  xpProximoNivel: number;
  porcentagemXP: number;
  sincronizarAgora: () => Promise<void>;
  sincronizando: boolean;
  ultimaSincronizacao: string | null;
  erroSync: string | null;
}

const STORAGE_KEY = 'solo_legends_jogador_v3';
const OLD_STORAGE_KEY_V2 = 'solo_legends_jogador_v2';
const OLD_STORAGE_KEY_V1 = 'solo_legends_jogador_v1';

const INITIAL_MEDIDAS = [
  {
    id: 'med_1',
    data: '2026-09-14',
    pesoKg: 78.5,
    gorduraPercentual: 18.2,
    bracoDireitoCm: 36.5,
    bracoEsquerdoCm: 36.0,
    peitoralCm: 101.0,
    cinturaCm: 84.0,
    quadrilCm: 99.0,
    coxaDireitaCm: 57.0,
    coxaEsquerdaCm: 56.5,
    panturrilhaCm: 37.0,
    notas: 'Início do ciclo de condicionamento e reestruturação de força.',
  },
];

const INITIAL_PRS = {
  ex_supino_reto: {
    exercicioId: 'ex_supino_reto',
    exercicioNome: 'Supino Reto com Barra',
    cargaMaxKg: 80,
    repeticoes: 8,
    estimativa1RM: 101,
    data: '2026-10-01',
  },
  ex_levantamento_terra: {
    exercicioId: 'ex_levantamento_terra',
    exercicioNome: 'Levantamento Terra Convencional',
    cargaMaxKg: 120,
    repeticoes: 5,
    estimativa1RM: 140,
    data: '2026-10-05',
  },
};

const INITIAL_HISTORICO_SESSOES = [
  {
    id: 'sessao_prev_1',
    nome: 'Push A — Peitoral & Tríceps',
    rotinaId: 'rotina_ppl_push',
    dataInicio: '2026-10-11T17:30:00Z',
    dataFim: '2026-10-11T18:25:00Z',
    tempoTotalSegundos: 3300,
    finalizado: true,
    volumeTotalKg: 8420,
    totalSeries: 18,
    totalReps: 168,
    prsBatidos: ['Supino Reto: 80kg x 8'],
    xpGanho: 420,
    exercicios: [
      {
        id: 'ex_s_1',
        exercicioId: 'ex_supino_reto',
        nome: 'Supino Reto com Barra',
        grupoMuscular: 'Peito',
        descansoPadraoSegundos: 90,
        series: [
          { id: 'st_1', numero: 1, tipo: 'aquecimento' as const, cargaKg: 40, repeticoes: 15, concluida: true },
          { id: 'st_2', numero: 2, tipo: 'normal' as const, cargaKg: 70, repeticoes: 10, rpe: 8, concluida: true },
        ],
      },
    ],
  },
];

const defaultState: JogadorState = {
  modoApp: 'hunter',
  nome: 'Caçador Shadow',
  dadosGerais: INITIAL_DADOS_GERAIS,
  nivel: 1,
  xp: 0,
  forca: 12,
  resistencia: 10,
  velocidade: 11,
  disciplina: 14,
  vitalidade: 10,
  hacking: 15,
  totalTreinos: 3,
  categoriasTreino: INITIAL_CATEGORIAS_TREINO,
  exerciciosImportados: INITIAL_EXERCICIOS,
  treinoAtivoId: 'treino_a',
  ultimaSincronizacao: new Date().toISOString(),
  temAtualizacaoPendente: false,
  subiuDeNivel: false,
  urlFichaAcademia: '',
  ultimoTextoFicha: 'Treino A - Foco: Força & Peitoral',
  desafiosResolvidos: [],
  sessaoAtiva: null,
  sessoesHistorico: INITIAL_HISTORICO_SESSOES,
  rotinas: ROTINAS_PADRAO_SOLO_LEGENDS,
  catalogoExercicios: EXERCICIOS_CATALOGO_PADRAO,
  medidasCorporais: INITIAL_MEDIDAS as any,
  recordesPessoais: INITIAL_PRS,
  restTimer: {
    ativo: false,
    pausado: false,
    segundosTotais: 90,
    segundosRestantes: 90,
    minimizado: false,
  },
  dueloAtivo: null,
  duelosHistorico: [],
  cristaisSombra: 0,
  pvpDuelosHistorico: [],
  shadowQuestsPendentes: [],
  shadowSoldiers: [],
  extractionPoints: 0,
  ultimoRollShadowExtraction: null,
  sessoesRoladasShadowIds: ['sessao_prev_1'],
  rankBadgeConfig: {
    corPersonalizada: 'rank_auto',
    molduraId: 'padrao',
  },
  somMutado: false,
  revisao: 1,
  ultimaAtualizacaoServidor: null,
};

const JogadorContext = createContext<JogadorContextType | undefined>(undefined);

export const JogadorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { usuario } = useAuth();
  const [sincronizando, setSincronizando] = useState(false);
  const [ultimaSincronizacao, setUltimaSincronizacao] = useState<string | null>(null);
  const [erroSync, setErroSync] = useState<string | null>(null);

  const pendenteNuvemRef = useRef<boolean>(false);

  const [state, setState] = useState<JogadorState>(() => {
    migrarDadosDoUsuario();
    let base: JogadorState = defaultState;
    let hadLocal = false;
    try {
      const savedV3 = carregarLocal();
      if (savedV3) {
        hadLocal = true;
        const parsed = savedV3;
        base = {
          ...defaultState,
          ...parsed,
          modoApp: 'hunter',
          rotinas: parsed.rotinas && parsed.rotinas.length > 0 ? parsed.rotinas : ROTINAS_PADRAO_SOLO_LEGENDS,
          catalogoExercicios: parsed.catalogoExercicios && parsed.catalogoExercicios.length > 0 ? parsed.catalogoExercicios : EXERCICIOS_CATALOGO_PADRAO,
          medidasCorporais: parsed.medidasCorporais && parsed.medidasCorporais.length > 0 ? parsed.medidasCorporais : INITIAL_MEDIDAS,
          recordesPessoais: parsed.recordesPessoais && Object.keys(parsed.recordesPessoais).length > 0 ? parsed.recordesPessoais : INITIAL_PRS,
          dueloAtivo: parsed.dueloAtivo || null,
          duelosHistorico: parsed.duelosHistorico || [],
          cristaisSombra: typeof parsed.cristaisSombra === 'number' ? parsed.cristaisSombra : 0,
          pvpDuelosHistorico: Array.isArray(parsed.pvpDuelosHistorico) ? parsed.pvpDuelosHistorico : [],
          shadowQuestsPendentes: Array.isArray(parsed.shadowQuestsPendentes)
            ? parsed.shadowQuestsPendentes
            : defaultState.shadowQuestsPendentes,
          shadowSoldiers: Array.isArray(parsed.shadowSoldiers) ? parsed.shadowSoldiers : [],
          extractionPoints: typeof parsed.extractionPoints === 'number' ? parsed.extractionPoints : 0,
          ultimoRollShadowExtraction: parsed.ultimoRollShadowExtraction || null,
          sessoesRoladasShadowIds: Array.isArray(parsed.sessoesRoladasShadowIds)
            ? parsed.sessoesRoladasShadowIds
            : defaultState.sessoesRoladasShadowIds,
          rankBadgeConfig: parsed.rankBadgeConfig
            ? {
                corPersonalizada: parsed.rankBadgeConfig.corPersonalizada || 'rank_auto',
                molduraId: parsed.rankBadgeConfig.molduraId || 'padrao',
              }
            : defaultState.rankBadgeConfig,
          somMutado: typeof parsed.somMutado === 'boolean' ? parsed.somMutado : false,
          revisao: typeof parsed.revisao === 'number' ? parsed.revisao : 1,
        } as JogadorState;
      } else {
        const savedV2 = localStorage.getItem(OLD_STORAGE_KEY_V2);
        const savedV1 = savedV2 ? null : localStorage.getItem(OLD_STORAGE_KEY_V1);
        const legacy = savedV2 || savedV1;
        if (legacy) {
          hadLocal = true;
          base = { ...defaultState, ...JSON.parse(legacy), modoApp: 'hunter' } as JogadorState;
        }
      }
    } catch {
      // fallback
    }

    // Sincronização com o progresso local-first do repositório (`ascend-fit-*`).
    try {
      if (hasAscendCoreData()) {
        const core = readAscendCore();
        const coreXP = core.stats.totalXP;
        const localXP = (base.nivel - 1) * 250 + base.xp;
        if (!hadLocal || coreXP > localXP) {
          const migrated = adaptCoreToJogador(core, base);
          salvarLocal(migrated);
          return migrated;
        }
        applyJogadorToCore(base);
      } else if (hadLocal) {
        // Progresso existente do AI Studio passa a espelhar também as chaves `ascend-fit-*`.
        base = { ...base, ascendFit: readAscendCore() };
        applyJogadorToCore(base);
      }
    } catch {
      // mantém o estado local se a ponte falhar
    }
    return base;
  });

  const stateRef = useRef<JogadorState>(state);
  stateRef.current = state;

  const enviarEstadoAtual = useCallback(async (uid: string, estado: JogadorState) => {
    pendenteNuvemRef.current = false;
    setSincronizando(true);
    setErroSync(null);
    try {
      await salvarNuvem(uid, estado as any);
      setUltimaSincronizacao(new Date().toISOString());
    } catch (err) {
      pendenteNuvemRef.current = true;
      setErroSync(err instanceof Error ? err.message : 'Falha ao sincronizar com a nuvem');
    } finally {
      setSincronizando(false);
    }
  }, []);

  // Carregamento inicial e resolução de conflito ao autenticar
  useEffect(() => {
    let cancelado = false;

    const iniciar = async () => {
      const local = carregarLocal();
      if (local && !cancelado) {
        pendenteNuvemRef.current = false;
        setState(prev => ({ ...prev, ...local }));
      }

      if (!usuario) return;

      setSincronizando(true);
      setErroSync(null);
      try {
        const nuvem = await buscarDadosNuvem(usuario.uid);
        if (cancelado) return;

        if (local && nuvem) {
          const vencedor = resolverConflito(local as any, nuvem as any);
          pendenteNuvemRef.current = false;
          setState(prev => ({ ...prev, ...vencedor }));
          salvarLocal(vencedor);

          if (vencedor === local && (local.revisao ?? 0) >= (nuvem.revisao ?? 0)) {
            await salvarNuvem(usuario.uid, vencedor as any);
          }
          setUltimaSincronizacao(new Date().toISOString());
        } else if (nuvem) {
          pendenteNuvemRef.current = false;
          setState(prev => ({ ...prev, ...nuvem }));
          salvarLocal(nuvem);
          setUltimaSincronizacao(new Date().toISOString());
        } else if (local) {
          pendenteNuvemRef.current = false;
          await salvarNuvem(usuario.uid, local as any);
          setUltimaSincronizacao(new Date().toISOString());
        } else {
          pendenteNuvemRef.current = false;
          await salvarNuvem(usuario.uid, stateRef.current as any);
          setUltimaSincronizacao(new Date().toISOString());
        }
      } catch (err) {
        if (!cancelado) {
          setErroSync(err instanceof Error ? err.message : 'Erro ao buscar dados na nuvem');
        }
      } finally {
        if (!cancelado) {
          setSincronizando(false);
        }
      }
    };

    iniciar();
    return () => {
      cancelado = true;
    };
  }, [usuario]);

  // Alinha o escopo das chaves `ascend-fit-*` com o UID autenticado e reconcilia os dois bancos.
  useEffect(() => {
    let cancelado = false;
    void setAuthScope(usuario?.uid ?? null).then(() => {
      if (cancelado) return;
      const core = readAscendCore();
      const current = stateRef.current;
      const coreXP = core.stats.totalXP;
      const localXP = (current.nivel - 1) * 250 + current.xp;
      const temDados = hasAscendCoreData() || Boolean(current.ascendFit) || Boolean(carregarLocal());
      if (!temDados) return;
      if (hasAscendCoreData() && coreXP > localXP) {
        const migrated = adaptCoreToJogador(core, current);
        salvarLocal(migrated);
        setState(migrated);
      } else {
        applyJogadorToCore({ ...current, ascendFit: current.ascendFit ?? core });
      }
    });
    return () => {
      cancelado = true;
    };
  }, [usuario]);

  // Garante que o progresso em memória seja gravado antes de atualizações do PWA,
  // troca de aba ou fechamento, e recebe migrações/mudanças de outras abas.
  const aplicandoExternoRef = useRef(false);
  useEffect(() => {
    const removerFlush = registrarFlushEstado(() => salvarLocal(stateRef.current));
    const aplicarEstadoExterno = () => {
      const externo = carregarLocal();
      if (!externo) return;
      const atual = stateRef.current as any;
      const externoRevisao = typeof externo.revisao === 'number' ? externo.revisao : 0;
      const atualRevisao = typeof atual.revisao === 'number' ? atual.revisao : 0;
      const externoSchema = typeof externo.schemaVersion === 'number' ? externo.schemaVersion : 0;
      const atualSchema = typeof atual.schemaVersion === 'number' ? atual.schemaVersion : 0;
      // Nunca regreda o progresso em memória com um estado mais antigo de outra aba/PWA.
      if (externoRevisao < atualRevisao || externoSchema < atualSchema) return;
      const normalizar = (e: any) => JSON.stringify({ ...e, ultimaAtualizacao: '' });
      if (normalizar(externo) === normalizar(atual)) return;
      aplicandoExternoRef.current = true;
      setState(prev => ({ ...prev, ...externo }));
    };
    window.addEventListener(ESTADO_EXTERNO_EVENT, aplicarEstadoExterno);
    window.addEventListener(APP_ATUALIZADO_EVENT, aplicarEstadoExterno);
    return () => {
      removerFlush();
      window.removeEventListener(ESTADO_EXTERNO_EVENT, aplicarEstadoExterno);
      window.removeEventListener(APP_ATUALIZADO_EVENT, aplicarEstadoExterno);
    };
  }, []);

  // Persiste localmente sempre que state muda, espelha nas chaves do repositório
  // e envia para nuvem com debounce se pendente
  useEffect(() => {
    if (aplicandoExternoRef.current) {
      aplicandoExternoRef.current = false;
      return;
    }
    salvarLocal(state);
    if (state.ascendFit || hasAscendCoreData()) {
      applyJogadorToCore(state);
    }

    if (!usuario || !pendenteNuvemRef.current) return;

    const timeoutId = setTimeout(() => {
      if (pendenteNuvemRef.current) {
        void enviarEstadoAtual(usuario.uid, stateRef.current);
      }
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [state, usuario, enviarEstadoAtual]);

  // Sincronização ao reconectar internet
  useEffect(() => {
    if (!usuario) return;
    const aoReconectar = () => {
      if (pendenteNuvemRef.current) {
        void enviarEstadoAtual(usuario.uid, stateRef.current);
      }
    };
    window.addEventListener('online', aoReconectar);
    return () => window.removeEventListener('online', aoReconectar);
  }, [usuario, enviarEstadoAtual]);

  const sincronizarAgora = useCallback(async () => {
    if (!usuario) return;
    await enviarEstadoAtual(usuario.uid, stateRef.current);
  }, [usuario, enviarEstadoAtual]);

  // Sync mute preference with SoundManager
  soundManager.setMuted(Boolean(state.somMutado));
  useEffect(() => {
    soundManager.setMuted(Boolean(state.somMutado));
  }, [state.somMutado]);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const finalizandoSessaoRef = useRef<string | null>(null);

  useEffect(() => {
    if (state.restTimer.ativo && !state.restTimer.pausado && state.restTimer.segundosRestantes > 0) {
      timerRef.current = setInterval(() => {
        setState(prev => {
          if (!prev.restTimer.ativo || prev.restTimer.pausado) return prev;
          const novoTempo = prev.restTimer.segundosRestantes - 1;
          if (novoTempo <= 3 && novoTempo > 0) soundManager.playTick();
          if (novoTempo <= 0) {
            soundManager.playFinishedChime();
            return {
              ...prev,
              restTimer: { ...prev.restTimer, ativo: false, pausado: false, segundosRestantes: 0 },
            };
          }
          return {
            ...prev,
            restTimer: { ...prev.restTimer, segundosRestantes: novoTempo },
          };
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state.restTimer.ativo, state.restTimer.pausado, state.restTimer.segundosRestantes]);

  const [notificacaoHunter, setNotificacaoHunter] = useState<RecompensaTreinoHunter | null>(null);

  const fecharNotificacaoHunter = () => {
    setNotificacaoHunter(null);
    resetSubiuDeNivel();
  };

  const abrirNotificacaoHunter = (recompensa?: RecompensaTreinoHunter) => {
    if (recompensa) setNotificacaoHunter(recompensa);
  };

  const alternarModoApp = () => {
    pendenteNuvemRef.current = true;
    setState(prev => ({ ...prev, modoApp: 'hunter', revisao: (prev.revisao || 0) + 1 }));
  };

  const setModoApp = (_modo: any) => {
    alternarModoApp();
  };

  const iniciarRestTimer = (segundos: number, exercicioNome?: string) => {
    setState(prev => ({
      ...prev,
      restTimer: {
        ativo: true,
        pausado: false,
        segundosTotais: segundos,
        segundosRestantes: segundos,
        exercicioNome: exercicioNome || prev.restTimer.exercicioNome,
        minimizado: false,
      },
    }));
  };

  const pausarRestTimer = () => {
    setState(prev => ({ ...prev, restTimer: { ...prev.restTimer, pausado: true } }));
  };

  const retomarRestTimer = () => {
    setState(prev => ({ ...prev, restTimer: { ...prev.restTimer, pausado: false } }));
  };

  const ajustarTempoRestTimer = (deltaSegundos: number) => {
    setState(prev => {
      const novoRestante = Math.max(0, prev.restTimer.segundosRestantes + deltaSegundos);
      return {
        ...prev,
        restTimer: {
          ...prev.restTimer,
          segundosRestantes: novoRestante,
          segundosTotais: Math.max(prev.restTimer.segundosTotais, novoRestante),
        },
      };
    });
  };

  const pararRestTimer = () => {
    setState(prev => ({
      ...prev,
      restTimer: { ...prev.restTimer, ativo: false, pausado: false, segundosRestantes: 0 },
    }));
  };

  const toggleMinimizarRestTimer = () => {
    setState(prev => ({
      ...prev,
      restTimer: { ...prev.restTimer, minimizado: !prev.restTimer.minimizado },
    }));
  };

  const iniciarSessaoTreino = (rotinaId?: string, nomeCustomizado?: string) => {
    finalizandoSessaoRef.current = null;
    pendenteNuvemRef.current = true;
    setState(prev => {
      let nome = nomeCustomizado || 'Treino Livre';
      let exerciciosSessao: any[] = [];
      if (rotinaId) {
        const rotina = prev.rotinas.find(r => r.id === rotinaId);
        if (rotina) {
          nome = rotina.nome;
          exerciciosSessao = rotina.exercicios.map(re => {
            const catalogoEx = prev.catalogoExercicios.find(c => c.id === re.exercicioId);
            const series: any[] = [];
            const count = Math.max(1, re.seriesSugeridas || 3);
            const pr = prev.recordesPessoais[re.exercicioId];
            const refAnterior = pr ? `${pr.cargaMaxKg}kg × ${pr.repeticoes}` : undefined;
            for (let s = 1; s <= count; s++) {
              series.push({
                id: gerarId('st'),
                numero: s,
                tipo: s === 1 && count >= 3 ? 'aquecimento' : 'normal',
                cargaKg: pr ? Math.round(pr.cargaMaxKg * 0.8) : 50,
                repeticoes: 10,
                rpe: 8,
                concluida: false,
                anteriorInfo: refAnterior,
              });
            }
            return {
              id: gerarId('ex_s'),
              exercicioId: re.exercicioId,
              nome: catalogoEx?.nome || re.nome,
              grupoMuscular: catalogoEx?.grupoMuscular || re.grupoMuscular,
              descansoPadraoSegundos: re.descansoPadraoSegundos || catalogoEx?.descansoPadraoSegundos || 90,
              series,
              historicoAnterior: refAnterior,
            };
          });
        }
      }
      if (exerciciosSessao.length === 0) {
        const supino = prev.catalogoExercicios[0];
        exerciciosSessao = [
          {
            id: gerarId('ex_s'),
            exercicioId: supino?.id || 'ex_supino_reto',
            nome: supino?.nome || 'Supino Reto com Barra',
            grupoMuscular: supino?.grupoMuscular || 'Peito',
            descansoPadraoSegundos: 90,
            series: [
              { id: gerarId('st'), numero: 1, tipo: 'aquecimento', cargaKg: 40, repeticoes: 12, concluida: false },
              { id: gerarId('st'), numero: 2, tipo: 'normal', cargaKg: 60, repeticoes: 10, rpe: 8, concluida: false },
            ],
          },
        ];
      }
      const novaSessao = {
        id: gerarId('sessao'),
        nome,
        rotinaId,
        dataInicio: new Date().toISOString(),
        tempoTotalSegundos: 0,
        exercicios: exerciciosSessao,
        finalizado: false,
        volumeTotalKg: 0,
        totalSeries: 0,
        totalReps: 0,
        prsBatidos: [],
      };
      return { ...prev, sessaoAtiva: novaSessao, revisao: (prev.revisao || 0) + 1 };
    });
  };

  const cancelarSessaoTreino = () => {
    finalizandoSessaoRef.current = null;
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      sessaoAtiva: null,
      dueloAtivo: prev.dueloAtivo?.sessaoId === prev.sessaoAtiva?.id ? null : prev.dueloAtivo,
      restTimer: { ...prev.restTimer, ativo: false, segundosRestantes: 0 },
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const iniciarDueloRank = (ghost: any, rotinaId?: string) => {
    const rotinaAlvo = rotinaId || ghost.rotinaSugeridaId;
    if (!state.sessaoAtiva) {
      iniciarSessaoTreino(rotinaAlvo, `Duelo Rank ${ghost.rank} vs ${ghost.codinome}`);
    }
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      dueloAtivo: {
        id: gerarId('duelo'),
        ghostId: ghost.id,
        ghost,
        dataInicio: prev.sessaoAtiva?.dataInicio || new Date().toISOString(),
        sessaoId: prev.sessaoAtiva?.id,
      },
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const iniciarComparacaoFantasma = (ghost: any) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      dueloAtivo: {
        id: gerarId('duelo'),
        ghostId: ghost.id,
        ghost,
        dataInicio: prev.sessaoAtiva?.dataInicio || new Date().toISOString(),
        sessaoId: prev.sessaoAtiva?.id,
      },
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const cancelarDueloRank = () => {
    pendenteNuvemRef.current = true;
    setState(prev => ({ ...prev, dueloAtivo: null, revisao: (prev.revisao || 0) + 1 }));
  };

  const tentarExtracaoSombra = (questId: string, log: any) => {
    const quest = state.shadowQuestsPendentes.find(q => q.id === questId);
    if (!quest) return { sucesso: false, motivo: 'Shadow Quest não encontrada.' };
    const res = converterQuestEmShadowSoldier(quest, log);
    if (!res.sucesso || !res.soldier) {
      pendenteNuvemRef.current = true;
      setState(prev => ({
        ...prev,
        shadowQuestsPendentes: prev.shadowQuestsPendentes.map(q =>
          q.id === questId ? { ...q, tentativasRestantes: Math.max(0, q.tentativasRestantes - 1) } : q
        ),
        revisao: (prev.revisao || 0) + 1,
      }));
      return res;
    }
    if (!log.skipAudio) soundManager.playShadowQuestVictory();
    const novoSoldier = res.soldier;
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      shadowQuestsPendentes: prev.shadowQuestsPendentes.filter(q => q.id !== questId),
      shadowSoldiers: [novoSoldier, ...(prev.shadowSoldiers || [])],
      revisao: (prev.revisao || 0) + 1,
    }));
    return res;
  };

  const descartarShadowQuest = (questId: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      shadowQuestsPendentes: prev.shadowQuestsPendentes.filter(q => q.id !== questId),
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const executarRollShadowSession = (sessaoId: string) => {
    const sessao = (state.sessoesHistorico || []).find(s => s.id === sessaoId && s.finalizado);
    if (!sessao) return null;
    if ((state.sessoesRoladasShadowIds || []).includes(sessaoId)) return null;
    const avaliacao = avaliarTriggerShadowQuest(sessao);
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      sessoesRoladasShadowIds: Array.from(new Set([sessaoId, ...(prev.sessoesRoladasShadowIds || [])])),
      ultimoRollShadowExtraction: avaliacao.rollResult,
      shadowQuestsPendentes: avaliacao.quest
        ? [avaliacao.quest, ...(prev.shadowQuestsPendentes || [])].slice(0, 5)
        : prev.shadowQuestsPendentes,
      revisao: (prev.revisao || 0) + 1,
    }));
    return avaliacao;
  };

  const concluirExtracaoCyberLog = (challenge: any, resposta: string) => {
    if (!verificarRespostaCyberLog(challenge, resposta)) {
      return {
        sucesso: false,
        motivo: 'Entrada de Cyber-Log inválida.',
        extractionPoints: state.extractionPoints || 0,
        novoBonusPct: calcularBonusPassivoSoldiersPct(state.shadowSoldiers || [], state.extractionPoints || 0),
      };
    }
    const novoSoldier = {
      id: gerarId('soldier'),
      nome: challenge.soldierName,
      rank: challenge.soldierRank,
      especialidade: 'Cyber-Log Extraction',
      sessaoOrigemId: state.sessaoAtiva?.id || challenge.serieId,
      sessaoOrigemNome: `${challenge.exercicioNome} (${challenge.setVolumeKg}kg)`,
      volumeOrigemKg: challenge.setVolumeKg,
      bonusXpPassivoPct: challenge.bonusPassivePct,
      dataExtracao: new Date().toISOString(),
    };
    const novosPontos = (state.extractionPoints || 0) + 1;
    const novaListaSoldiers = [novoSoldier, ...(state.shadowSoldiers || [])];
    const novoBonusPct = calcularBonusPassivoSoldiersPct(novaListaSoldiers, novosPontos);

    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      extractionPoints: (prev.extractionPoints || 0) + 1,
      shadowSoldiers: [novoSoldier, ...(prev.shadowSoldiers || [])],
      revisao: (prev.revisao || 0) + 1,
    }));

    return { sucesso: true, extractionPoints: novosPontos, novoBonusPct };
  };

  const atualizarRankBadgeConfig = (config: any) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      rankBadgeConfig: {
        corPersonalizada: prev.rankBadgeConfig?.corPersonalizada || 'rank_auto',
        molduraId: prev.rankBadgeConfig?.molduraId || 'padrao',
        ...config,
      },
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const setSomMutado = useCallback((mutado: boolean) => {
    soundManager.setMuted(mutado);
    pendenteNuvemRef.current = true;
    setState(prev => ({ ...prev, somMutado: mutado, revisao: (prev.revisao || 0) + 1 }));
  }, []);

  const alternarSomMutado = useCallback(() => {
    setState(prev => {
      const next = !prev.somMutado;
      soundManager.setMuted(next);
      pendenteNuvemRef.current = true;
      return { ...prev, somMutado: next, revisao: (prev.revisao || 0) + 1 };
    });
  }, []);

  const audioManager = useMemo<GameAudioManager>(
    () => ({
      isMuted: Boolean(state.somMutado),
      toggleMute: alternarSomMutado,
      setMuted: setSomMutado,
      playLevelUp: () => { if (!state.somMutado) soundManager.playClassicRpgLevelUp(); },
      playSetComplete: () => { if (!state.somMutado) soundManager.playSetComplete(); },
      playShadowQuestVictory: () => { if (!state.somMutado) soundManager.playShadowQuestVictory(); },
      playChallengeSuccess: () => { if (!state.somMutado) soundManager.playChallengeSuccess(); },
      playHackerAccess: () => { if (!state.somMutado) soundManager.playHackerAccess(); },
      playXPGain: () => { if (!state.somMutado) soundManager.playXPGain(); },
      playPRCelebration: () => { if (!state.somMutado) soundManager.playPRCelebration(); },
      playTimerTick: () => { if (!state.somMutado) soundManager.playTick(); },
      playTimerFinished: () => { if (!state.somMutado) soundManager.playFinishedChime(); },
    }),
    [state.somMutado, alternarSomMutado, setSomMutado]
  );

  const adicionarExercicioSessao = (exercicioId: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => {
      if (!prev.sessaoAtiva) return prev;
      const exCatalogo = prev.catalogoExercicios.find(c => c.id === exercicioId);
      if (!exCatalogo) return prev;
      const pr = prev.recordesPessoais[exercicioId];
      const refAnterior = pr ? `${pr.cargaMaxKg}kg × ${pr.repeticoes}` : undefined;
      const novoExercicio: ExercicioSessao = {
        id: gerarId('ex_s'),
        exercicioId: exCatalogo.id,
        nome: exCatalogo.nome,
        grupoMuscular: exCatalogo.grupoMuscular,
        descansoPadraoSegundos: exCatalogo.descansoPadraoSegundos || 90,
        series: [
          { id: gerarId('st'), numero: 1, tipo: 'normal' as const, cargaKg: pr ? pr.cargaMaxKg : 40, repeticoes: 10, rpe: 8, concluida: false, anteriorInfo: refAnterior },
          { id: gerarId('st'), numero: 2, tipo: 'normal' as const, cargaKg: pr ? pr.cargaMaxKg : 40, repeticoes: 10, rpe: 8, concluida: false, anteriorInfo: refAnterior },
        ],
        historicoAnterior: refAnterior,
      };
      return {
        ...prev,
        sessaoAtiva: { ...prev.sessaoAtiva, exercicios: [...prev.sessaoAtiva.exercicios, novoExercicio] },
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const removerExercicioSessao = (exercicioIndex: number) => {
    pendenteNuvemRef.current = true;
    setState(prev => {
      if (!prev.sessaoAtiva) return prev;
      const novosExs = [...prev.sessaoAtiva.exercicios];
      novosExs.splice(exercicioIndex, 1);
      return {
        ...prev,
        sessaoAtiva: { ...prev.sessaoAtiva, exercicios: novosExs },
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const adicionarSerie = (exercicioIndex: number) => {
    pendenteNuvemRef.current = true;
    setState(prev => {
      if (!prev.sessaoAtiva) return prev;
      const exercicios = [...prev.sessaoAtiva.exercicios];
      const ex = exercicios[exercicioIndex];
      if (!ex) return prev;
      const ultimaSerie = ex.series[ex.series.length - 1];
      const novaSerie: SerieTreino = {
        id: gerarId('st'),
        numero: ex.series.length + 1,
        tipo: 'normal',
        cargaKg: ultimaSerie ? ultimaSerie.cargaKg : 50,
        repeticoes: ultimaSerie ? ultimaSerie.repeticoes : 10,
        rpe: 8,
        concluida: false,
        anteriorInfo: ex.historicoAnterior,
      };
      exercicios[exercicioIndex] = { ...ex, series: [...ex.series, novaSerie] };
      return {
        ...prev,
        sessaoAtiva: { ...prev.sessaoAtiva, exercicios },
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const removerSerie = (exercicioIndex: number, serieId: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => {
      if (!prev.sessaoAtiva) return prev;
      const exercicios = [...prev.sessaoAtiva.exercicios];
      const ex = exercicios[exercicioIndex];
      if (!ex) return prev;
      const seriesFiltradas = ex.series.filter(s => s.id !== serieId).map((s, idx) => ({ ...s, numero: idx + 1 }));
      exercicios[exercicioIndex] = { ...ex, series: seriesFiltradas };
      return {
        ...prev,
        sessaoAtiva: { ...prev.sessaoAtiva, exercicios },
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const atualizarSerie = (exercicioIndex: number, serieId: string, dados: any) => {
    const dadosValidados = { ...dados };
    if (dadosValidados.cargaKg !== undefined) dadosValidados.cargaKg = normalizarCargaKg(dadosValidados.cargaKg);
    if (dadosValidados.repeticoes !== undefined) dadosValidados.repeticoes = normalizarRepeticoes(dadosValidados.repeticoes);
    if (dadosValidados.rpe !== undefined) dadosValidados.rpe = normalizarRpe(dadosValidados.rpe);

    pendenteNuvemRef.current = true;
    setState(prev => {
      if (!prev.sessaoAtiva) return prev;
      const exercicios = [...prev.sessaoAtiva.exercicios];
      const ex = exercicios[exercicioIndex];
      if (!ex) return prev;
      const series = ex.series.map(s => s.id === serieId ? { ...s, ...dadosValidados } : s);
      exercicios[exercicioIndex] = { ...ex, series };
      return {
        ...prev,
        sessaoAtiva: { ...prev.sessaoAtiva, exercicios },
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const concluirSerie = (exercicioIndex: number, serieId: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => {
      if (!prev.sessaoAtiva) return prev;
      const exercicios = [...prev.sessaoAtiva.exercicios];
      const ex = exercicios[exercicioIndex];
      if (!ex) return prev;
      let serieMarcada: any = null;
      const series = ex.series.map(s => {
        if (s.id === serieId) {
          serieMarcada = { ...s, concluida: !s.concluida };
          return serieMarcada;
        }
        return s;
      });
      exercicios[exercicioIndex] = { ...ex, series };
      let novoRestTimer = prev.restTimer;
      if (serieMarcada && serieMarcada.concluida) {
        soundManager.playSetComplete();
        novoRestTimer = {
          ativo: true,
          pausado: false,
          segundosTotais: ex.descansoPadraoSegundos || 90,
          segundosRestantes: ex.descansoPadraoSegundos || 90,
          exercicioNome: ex.nome,
          minimizado: false,
        };
      }
      return {
        ...prev,
        sessaoAtiva: { ...prev.sessaoAtiva, exercicios },
        restTimer: novoRestTimer,
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const finalizarSessaoTreino = () => {
    const sessao = state.sessaoAtiva;
    if (!sessao || finalizandoSessaoRef.current === sessao.id) {
      return { volumeTotal: 0, totalSets: 0, totalReps: 0, prs: [], xpGanho: 0 };
    }
    finalizandoSessaoRef.current = sessao.id;

    const resultado = processarFinalizacaoSessao({
      sessao,
      recordesPessoais: state.recordesPessoais,
      xpAtualEstado: state.xp,
      nivelAtualEstado: state.nivel,
      modoApp: state.modoApp,
    });

    const {
      volumeTotal,
      totalSets,
      totalReps,
      novosPrs,
      novosRecordesMap,
      xpGanho: xpGanhoBase,
      xpAtual: xpAtualBase,
      novoNivel: novoNivelBase,
      atributosGanhos,
      sessaoConcluida,
      recompensa: recompensaBase,
    } = resultado;

    const dueloResultado = state.dueloAtivo
      ? avaliarResultadoDuelo(state.dueloAtivo.ghost, volumeTotal, recompensaBase.tempoSegundos)
      : null;

    const bonusDueloXp = dueloResultado?.xpBonusGanho || 0;
    const bonusPassivoPct = calcularBonusPassivoSoldiersPct(state.shadowSoldiers || [], state.extractionPoints || 0);
    const bonusSoldiersXp = bonusPassivoPct > 0 ? Math.round((xpGanhoBase * bonusPassivoPct) / 100) : 0;
    const extraTotalXp = bonusDueloXp + bonusSoldiersXp;
    const xpGanho = xpGanhoBase + extraTotalXp;

    let xpAtual = xpAtualBase + extraTotalXp;
    let novoNivel = novoNivelBase;
    let niveisExtras = 0;
    while (xpAtual >= novoNivel * 150) {
      xpAtual -= novoNivel * 150;
      novoNivel += 1;
      niveisExtras += 1;
    }

    const totalNiveisGanhos = recompensaBase.niveisGanhos + niveisExtras;
    const subiuDeNivel = state.modoApp === 'hunter' && totalNiveisGanhos > 0;
    const rankAtualInfo = getHunterRankInfo(novoNivel);

    const recompensa: RecompensaTreinoHunter = {
      ...recompensaBase,
      xpGanho,
      subiuDeNivel: totalNiveisGanhos > 0,
      niveisGanhos: totalNiveisGanhos,
      novoNivel,
      novoRank: rankAtualInfo.rank,
      subiuDeRank: rankAtualInfo.rank !== recompensaBase.rankAnterior,
      tituloRank: rankAtualInfo.titulo,
      corRank: rankAtualInfo.cor,
      xpAtual,
      xpProximoNivel: novoNivel * 150,
      porcentagemXP: Math.min(100, (xpAtual / (novoNivel * 150)) * 100),
      detalhesCalculoXP: {
        ...recompensaBase.detalhesCalculoXP,
        bonusSoldiersXp,
        total: xpGanho,
      },
    };

    const { rollResult: shadowRollResult, quest: novaShadowQuest } = avaliarTriggerShadowQuest({
      ...sessaoConcluida,
      xpGanho,
    });

    if (subiuDeNivel) soundManager.playLevelUp();
    else if (novosPrs.length > 0 || dueloResultado?.vitoria) soundManager.playPRCelebration();
    else soundManager.playXPGain();

    if (state.modoApp === 'hunter') setNotificacaoHunter(recompensa);

    pendenteNuvemRef.current = true;
    setState(prev => {
      const hoje = new Date().toISOString().split('T')[0];
      const listaHist = [...(prev.historicoProgresso || [])];
      const idxHoje = listaHist.findIndex(d => d.data === hoje);
      const novoRegistro = {
        data: hoje,
        diaRotulo: 'Hoje',
        diaNumero: listaHist.length + 1,
        forca: prev.forca + atributosGanhos.forca,
        agilidade: prev.velocidade + atributosGanhos.velocidade,
        resistencia: prev.resistencia + atributosGanhos.resistencia,
        ganhoForca: atributosGanhos.forca,
        ganhoAgilidade: atributosGanhos.velocidade,
        ganhoResistencia: atributosGanhos.resistencia,
        treinosRealizados: (listaHist[idxHoje]?.treinosRealizados || 0) + 1,
        xpGanho: (listaHist[idxHoje]?.xpGanho || 0) + xpGanho,
        destaque: dueloResultado?.vitoria
          ? `Vitória no Duelo vs ${dueloResultado.ghostCodinome}`
          : novosPrs.length > 0
          ? `Novo PR: ${novosPrs[0]}`
          : `Treino ${sessao.nome} finalizado`,
      };

      if (idxHoje >= 0) listaHist[idxHoje] = novoRegistro;
      else listaHist.push(novoRegistro);

      return {
        ...prev,
        sessaoAtiva: null,
        sessoesHistorico: [{ ...sessaoConcluida, xpGanho }, ...prev.sessoesHistorico],
        recordesPessoais: novosRecordesMap,
        totalTreinos: prev.totalTreinos + 1,
        forca: prev.forca + atributosGanhos.forca,
        resistencia: prev.resistencia + atributosGanhos.resistencia,
        vitalidade: prev.vitalidade + atributosGanhos.vitalidade,
        velocidade: prev.velocidade + atributosGanhos.velocidade,
        xp: xpAtual,
        nivel: novoNivel,
        subiuDeNivel: prev.modoApp === 'hunter' ? subiuDeNivel : false,
        historicoProgresso: listaHist,
        restTimer: { ...prev.restTimer, ativo: false, segundosRestantes: 0 },
        dueloAtivo: null,
        duelosHistorico: dueloResultado ? [dueloResultado, ...(prev.duelosHistorico || [])] : prev.duelosHistorico,
        shadowQuestsPendentes: novaShadowQuest
          ? [novaShadowQuest, ...(prev.shadowQuestsPendentes || [])].slice(0, 5)
          : prev.shadowQuestsPendentes,
        ultimoRollShadowExtraction: shadowRollResult,
        sessoesRoladasShadowIds: Array.from(new Set([sessaoConcluida.id, ...(prev.sessoesRoladasShadowIds || [])])),
        revisao: (prev.revisao || 0) + 1,
      };
    });

    return { volumeTotal, totalSets, totalReps, prs: novosPrs, xpGanho, recompensa, shadowRollResult, shadowQuestGerada: novaShadowQuest };
  };

  const salvarRecordePessoal = (exercicioId: string, cargaKg: number, reps: number) => {
    if (cargaKg <= 0 || reps <= 0) return false;
    const est1rm = calcular1RM(cargaKg, reps).mediaEstimada;
    const exCatalogo = state.catalogoExercicios.find(c => c.id === exercicioId);
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      recordesPessoais: {
        ...prev.recordesPessoais,
        [exercicioId]: {
          exercicioId,
          exercicioNome: exCatalogo?.nome || exercicioId,
          cargaMaxKg: cargaKg,
          repeticoes: reps,
          estimativa1RM: est1rm,
          data: new Date().toISOString().split('T')[0],
        },
      },
      revisao: (prev.revisao || 0) + 1,
    }));
    soundManager.playPRCelebration();
    return true;
  };

  const adicionarMedidaCorporal = (medida: any) => {
    const nova = { ...medida, id: gerarId('med') };
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      medidasCorporais: [nova, ...prev.medidasCorporais].sort((a: any, b: any) => b.data.localeCompare(a.data)),
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const removerMedidaCorporal = (id: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      medidasCorporais: prev.medidasCorporais.filter((m: any) => m.id !== id),
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const criarRotina = (rotina: any) => {
    const nova = { ...rotina, id: gerarId('rotina') };
    pendenteNuvemRef.current = true;
    setState(prev => ({ ...prev, rotinas: [...prev.rotinas, nova], revisao: (prev.revisao || 0) + 1 }));
  };

  const editarRotina = (id: string, rotina: any) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      rotinas: prev.rotinas.map(r => r.id === id ? { ...r, ...rotina } : r),
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const removerRotina = (id: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({ ...prev, rotinas: prev.rotinas.filter(r => r.id !== id), revisao: (prev.revisao || 0) + 1 }));
  };

  const adicionarExercicioCatalogo = (exercicio: any) => {
    const novo = { ...exercicio, id: gerarId('ex_custom') };
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      catalogoExercicios: [novo, ...prev.catalogoExercicios],
      revisao: (prev.revisao || 0) + 1,
    }));
    return novo;
  };

  const removerExercicioCatalogo = (id: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      catalogoExercicios: prev.catalogoExercicios.filter(e => e.id !== id),
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const xpProximoNivel = state.nivel * 150;
  const porcentagemXP = Math.min(100, (state.xp / xpProximoNivel) * 100);

  const tituloRank = (() => {
    if (state.nivel < 5) return 'Iniciante (E-Rank)';
    if (state.nivel < 10) return 'Atleta (D-Rank)';
    if (state.nivel < 20) return 'Guerreiro (C-Rank)';
    if (state.nivel < 30) return 'Campeão (B-Rank)';
    if (state.nivel < 50) return 'Mestre (A-Rank)';
    return 'Lenda Suprema (S-Rank)';
  })();

  const rank = (() => {
    if (state.nivel < 5) return 'E';
    if (state.nivel < 10) return 'D';
    if (state.nivel < 20) return 'C';
    if (state.nivel < 30) return 'B';
    if (state.nivel < 50) return 'A';
    return 'S';
  })();

  const corRank = (() => {
    if (state.nivel < 5) return '#94a3b8';
    if (state.nivel < 10) return '#38bdf8';
    if (state.nivel < 20) return '#a855f7';
    if (state.nivel < 30) return '#ec4899';
    if (state.nivel < 50) return '#f97316';
    return '#f59e0b';
  })();

  const adicionarXP = (quantidade: number, estatistica?: any) => {
    if (state.xp + quantidade >= state.nivel * 150) soundManager.playLevelUp();
    else if (quantidade > 0) soundManager.playXPGain();

    pendenteNuvemRef.current = true;
    setState(prev => {
      let newXp = prev.xp + quantidade;
      let newNivel = prev.nivel;
      let subiu = prev.subiuDeNivel;
      let newTotal = prev.totalTreinos + 1;
      let statBoosts: any = {
        forca: prev.forca,
        resistencia: prev.resistencia,
        velocidade: prev.velocidade,
        disciplina: prev.disciplina,
        vitalidade: prev.vitalidade,
        hacking: prev.hacking,
      };
      if (estatistica) statBoosts[estatistica] += 1;
      const proximo = newNivel * 150;
      if (newXp >= proximo) {
        newNivel += 1;
        newXp = newXp - proximo;
        subiu = true;
      }
      return {
        ...prev,
        ...statBoosts,
        xp: newXp,
        nivel: newNivel,
        totalTreinos: newTotal,
        subiuDeNivel: subiu,
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const resetSubiuDeNivel = () => {
    setState(prev => ({ ...prev, subiuDeNivel: false }));
  };

  const marcarComoSincronizado = () => {
    setState(prev => ({
      ...prev,
      ultimaSincronizacao: new Date().toISOString(),
      temAtualizacaoPendente: false,
    }));
  };

  const salvarUrlFicha = (url: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({ ...prev, urlFichaAcademia: url, revisao: (prev.revisao || 0) + 1 }));
  };

  const salvarTextoFicha = (texto: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({ ...prev, ultimoTextoFicha: texto, revisao: (prev.revisao || 0) + 1 }));
  };

  const sincronizarComAcademia = (fichaAcademia: any[], novasCategorias?: any[], novosDadosGerais?: any) => {
    pendenteNuvemRef.current = true;
    setState(prev => {
      const categoriasAtualizadas = novasCategorias && novasCategorias.length > 0 ? novasCategorias : prev.categoriasTreino;
      return {
        ...prev,
        exerciciosImportados: fichaAcademia,
        categoriasTreino: categoriasAtualizadas,
        dadosGerais: novosDadosGerais || prev.dadosGerais,
        ultimaSincronizacao: new Date().toISOString(),
        temAtualizacaoPendente: false,
        treinoAtivoId: categoriasAtualizadas[0]?.id || prev.treinoAtivoId,
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const adicionarExercicioPessoal = (ex: any) => {
    pendenteNuvemRef.current = true;
    setState(prev => {
      const categorias = prev.categoriasTreino.map(cat => {
        if (cat.id === prev.treinoAtivoId || prev.treinoAtivoId === 'todos') {
          return { ...cat, exercicios: [...cat.exercicios, ex] };
        }
        return cat;
      });
      return {
        ...prev,
        categoriasTreino: categorias,
        exerciciosImportados: [...prev.exerciciosImportados, ex],
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  function letraLower(l: string) {
    return l.toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  const criarCategoriaTreino = (letra: string, foco: string) => {
    const letraUpper = letra.toUpperCase();
    const id = `treino_${letraLower(letraUpper)}`;
    if (state.categoriasTreino.some(c => c.id === id || c.letra === letraUpper)) return false;
    const nova = { id, letra: letraUpper, nome: `Treino ${letraUpper}`, foco, exercicios: [] };
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      categoriasTreino: [...prev.categoriasTreino, nova],
      treinoAtivoId: id,
      revisao: (prev.revisao || 0) + 1,
    }));
    return true;
  };

  const editarFocoCategoriaTreino = (categoriaId: string, novoFoco: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      categoriasTreino: prev.categoriasTreino.map(c => c.id === categoriaId ? { ...c, foco: novoFoco } : c),
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const removerCategoriaTreino = (categoriaId: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => {
      const filtradas = prev.categoriasTreino.filter(c => c.id !== categoriaId);
      return {
        ...prev,
        categoriasTreino: filtradas,
        treinoAtivoId: filtradas[0]?.id || 'todos',
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const adicionarExercicioEmTreino = (treinoIdOuNome: string, ex: any) => {
    const novoEx = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      nome: ex.nome || 'Exercício Personalizado',
      grupoMuscular: ex.grupoMuscular || 'Geral',
      series: ex.series || 3,
      repeticoes: ex.repeticoes || 10,
      carga: ex.carga || 0,
      carga_intensidade: ex.carga_intensidade || `${ex.carga || 0}kg`,
      observacao: ex.observacao || '',
      observacoes: ex.observacoes || '',
      origem: 'usuario' as const,
      ultimaAtualizacao: new Date().toISOString(),
      concluidoHoje: false,
    };
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      categoriasTreino: prev.categoriasTreino.map(cat => {
        if (cat.id === treinoIdOuNome || cat.nome.toLowerCase() === treinoIdOuNome.toLowerCase()) {
          return { ...cat, exercicios: [...cat.exercicios, novoEx] };
        }
        return cat;
      }),
      revisao: (prev.revisao || 0) + 1,
    }));
    return true;
  };

  const ajustarCargaExercicio = (id: string, novaCarga: number | string, cargaFormatada?: string) => {
    const formatada = cargaFormatada || `${novaCarga}kg`;
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      categoriasTreino: prev.categoriasTreino.map(cat => ({
        ...cat,
        exercicios: cat.exercicios.map((ex: any) =>
          ex.id === id ? { ...ex, carga: novaCarga, carga_intensidade: formatada, ultimaAtualizacao: new Date().toISOString() } : ex
        ),
      })),
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const removerExercicio = (id: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...prev,
      categoriasTreino: prev.categoriasTreino.map(cat => ({
        ...cat,
        exercicios: cat.exercicios.filter((ex: any) => ex.id !== id),
      })),
      exerciciosImportados: prev.exerciciosImportados.filter((ex: any) => ex.id !== id),
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const alternarConcluidoExercicio = (id: string) => {
    pendenteNuvemRef.current = true;
    setState(prev => {
      let marcadoComoConcluido = false;
      const categorias = prev.categoriasTreino.map(cat => ({
        ...cat,
        exercicios: cat.exercicios.map((ex: any) => {
          if (ex.id === id) {
            marcadoComoConcluido = !ex.concluidoHoje;
            return { ...ex, concluidoHoje: !ex.concluidoHoje };
          }
          return ex;
        }),
      }));
      let newXp = prev.xp;
      let newNivel = prev.nivel;
      let subiu = prev.subiuDeNivel;
      if (marcadoComoConcluido) {
        newXp += 25;
        const proximo = newNivel * 150;
        if (newXp >= proximo) {
          newNivel += 1;
          newXp -= proximo;
          subiu = true;
        }
      }
      return {
        ...prev,
        categoriasTreino: categorias,
        xp: newXp,
        nivel: newNivel,
        subiuDeNivel: subiu,
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const concluirExercicio = (id: string) => {
    alternarConcluidoExercicio(id);
  };

  const setTreinoAtivoId = (id: string) => {
    setState(prev => ({ ...prev, treinoAtivoId: id }));
  };

  const atualizarDadosGerais = (dados: any) => {
    pendenteNuvemRef.current = true;
    setState(prev => ({ ...prev, dadosGerais: { ...prev.dadosGerais, ...dados }, revisao: (prev.revisao || 0) + 1 }));
  };

  const exportarFichaCacadorJson = (): string => {
    const dados = {
      jogador: {
        nome: state.nome,
        nivel: state.nivel,
        xp: state.xp,
        rank: rank,
        atributos: {
          forca: state.forca,
          resistencia: state.resistencia,
          velocidade: state.velocidade,
          disciplina: state.disciplina,
          vitalidade: state.vitalidade,
          hacking: state.hacking,
        },
      },
      dadosGerais: state.dadosGerais,
      categoriasTreino: state.categoriasTreino,
      rotinas: state.rotinas,
      medidasCorporais: state.medidasCorporais,
      recordesPessoais: state.recordesPessoais,
      sessoesHistorico: state.sessoesHistorico,
      ultimaSincronizacao: state.ultimaSincronizacao,
      revisao: state.revisao,
    };
    return JSON.stringify(dados, null, 2);
  };

  const importarFichaCacadorJson = (jsonStr: string): boolean => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (!parsed.categoriasTreino && !parsed.jogador) return false;
      pendenteNuvemRef.current = true;
      setState(prev => ({
        ...prev,
        nome: parsed.jogador?.nome || prev.nome,
        nivel: parsed.jogador?.nivel || prev.nivel,
        xp: parsed.jogador?.xp || prev.xp,
        forca: parsed.jogador?.atributos?.forca || prev.forca,
        resistencia: parsed.jogador?.atributos?.resistencia || prev.resistencia,
        velocidade: parsed.jogador?.atributos?.velocidade || prev.velocidade,
        disciplina: parsed.jogador?.atributos?.disciplina || prev.disciplina,
        vitalidade: parsed.jogador?.atributos?.vitalidade || prev.vitalidade,
        hacking: parsed.jogador?.atributos?.hacking || prev.hacking,
        dadosGerais: parsed.dadosGerais || prev.dadosGerais,
        categoriasTreino: parsed.categoriasTreino || prev.categoriasTreino,
        rotinas: parsed.rotinas || prev.rotinas,
        medidasCorporais: parsed.medidasCorporais || prev.medidasCorporais,
        recordesPessoais: parsed.recordesPessoais || prev.recordesPessoais,
        sessoesHistorico: parsed.sessoesHistorico || prev.sessoesHistorico,
        revisao: (prev.revisao || 0) + 1,
      }));
      return true;
    } catch {
      return false;
    }
  };

  const resolverDesafioSeguranca = (desafioId: string, xpReconmpensa: number) => {
    if (state.desafiosResolvidos.includes(desafioId)) return;
    let previewXp = state.xp + xpReconmpensa;
    let previewNivel = state.nivel;
    let subiuPrev = false;
    while (previewXp >= previewNivel * 150) {
      previewXp -= previewNivel * 150;
      previewNivel += 1;
      subiuPrev = true;
    }
    if (subiuPrev) soundManager.playLevelUp();
    else soundManager.playChallengeSuccess();

    pendenteNuvemRef.current = true;
    setState(prev => {
      if (prev.desafiosResolvidos.includes(desafioId)) return prev;
      let newXp = prev.xp + xpReconmpensa;
      let newNivel = prev.nivel;
      let subiu = prev.subiuDeNivel;
      while (newXp >= newNivel * 150) {
        newXp -= newNivel * 150;
        newNivel += 1;
        subiu = true;
      }
      return {
        ...prev,
        desafiosResolvidos: [...prev.desafiosResolvidos, desafioId],
        xp: newXp,
        nivel: newNivel,
        subiuDeNivel: subiu,
        hacking: prev.hacking + 2,
        disciplina: prev.disciplina + 1,
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const desafiarOponentePvp = (oponente: any) => {
    const rankAtual = getHunterRankInfo(state.nivel).rank as any;
    const bonusPassivoPct = calcularBonusPassivoSoldiersPct(state.shadowSoldiers || [], state.extractionPoints || 0);
    const sequencia = calcularSequenciaVitoriasPvp(state.pvpDuelosHistorico || []);

    const resultadoBase = simularDueloPvp({
      perfil: {
        nivel: state.nivel,
        rank: rankAtual,
        forca: state.forca,
        resistencia: state.resistencia,
        velocidade: state.velocidade,
        disciplina: state.disciplina,
        vitalidade: state.vitalidade,
        hacking: state.hacking,
        bonusPassivoShadowPct: bonusPassivoPct,
        shadowSoldiersCount: (state.shadowSoldiers || []).length,
        sessoesHistorico: state.sessoesHistorico || [],
      },
      oponente,
      sequenciaVitoriasAtual: sequencia,
    });

    let previewXp = state.xp + resultadoBase.xpGanho;
    let previewNivel = state.nivel;
    while (previewXp >= previewNivel * 150) {
      previewXp -= previewNivel * 150;
      previewNivel += 1;
    }
    const subiuNivel = previewNivel > state.nivel;
    const rankNovo = getHunterRankInfo(previewNivel).rank;

    const resultadoFinal = { ...resultadoBase, subiuNivel, nivelNovo: previewNivel, rankNovo };

    if (subiuNivel) soundManager.playLevelUp();
    else if (resultadoFinal.vitoria) soundManager.playShadowQuestVictory();
    else soundManager.playXPGain();

    pendenteNuvemRef.current = true;
    setState(prev => {
      let newXp = prev.xp + resultadoFinal.xpGanho;
      let newNivel = prev.nivel;
      let subiu = prev.subiuDeNivel;
      while (newXp >= newNivel * 150) {
        newXp -= newNivel * 150;
        newNivel += 1;
        subiu = true;
      }
      return {
        ...prev,
        xp: newXp,
        nivel: newNivel,
        subiuDeNivel: subiu,
        cristaisSombra: (prev.cristaisSombra || 0) + resultadoFinal.cristaisGanhos,
        pvpDuelosHistorico: [resultadoFinal, ...(prev.pvpDuelosHistorico || [])].slice(0, 40),
        revisao: (prev.revisao || 0) + 1,
      };
    });

    return resultadoFinal;
  };

  const converterCristaisEmXp = (quantidadePacotes = 1) => {
    const pacotes = Math.max(1, Math.floor(quantidadePacotes));
    const custo = pacotes * CRISTAL_CUSTO_INFUSAO;
    const disponiveis = state.cristaisSombra || 0;
    if (disponiveis < custo) {
      return { sucesso: false, xpGanho: 0, subiuNivel: false, nivelNovo: state.nivel };
    }
    const xpGanho = pacotes * XP_POR_INFUSAO_CRISTAL;
    let previewXp = state.xp + xpGanho;
    let previewNivel = state.nivel;
    while (previewXp >= previewNivel * 150) {
      previewXp -= previewNivel * 150;
      previewNivel += 1;
    }
    const subiuNivel = previewNivel > state.nivel;
    if (subiuNivel) soundManager.playLevelUp();
    else soundManager.playChallengeSuccess();

    pendenteNuvemRef.current = true;
    setState(prev => {
      const atualCristais = prev.cristaisSombra || 0;
      if (atualCristais < custo) return prev;
      let newXp = prev.xp + xpGanho;
      let newNivel = prev.nivel;
      let subiu = prev.subiuDeNivel;
      while (newXp >= newNivel * 150) {
        newXp -= newNivel * 150;
        newNivel += 1;
        subiu = true;
      }
      return {
        ...prev,
        cristaisSombra: atualCristais - custo,
        xp: newXp,
        nivel: newNivel,
        subiuDeNivel: subiu,
        revisao: (prev.revisao || 0) + 1,
      };
    });

    return { sucesso: true, xpGanho, subiuNivel, nivelNovo: previewNivel };
  };

  const aplicarModeloDivisao = (modelo: 'ABC' | 'ABCD' | 'UPPER') => {
    pendenteNuvemRef.current = true;
    if (modelo === 'ABC') {
      setState(prev => ({ ...prev, categoriasTreino: INITIAL_CATEGORIAS_TREINO, treinoAtivoId: 'treino_a', revisao: (prev.revisao || 0) + 1 }));
    } else if (modelo === 'ABCD') {
      const novoABCD = [
        ...INITIAL_CATEGORIAS_TREINO,
        {
          id: 'treino_d',
          letra: 'D',
          nome: 'Treino D',
          foco: 'Ombros, Trapézio & Core',
          exercicios: [],
        },
      ];
      setState(prev => ({ ...prev, categoriasTreino: novoABCD, treinoAtivoId: 'treino_d', revisao: (prev.revisao || 0) + 1 }));
    }
  };

  const resetarProgresso = () => {
    pendenteNuvemRef.current = true;
    setState(prev => ({
      ...defaultState,
      categoriasTreino: INITIAL_CATEGORIAS_TREINO,
      dadosGerais: INITIAL_DADOS_GERAIS,
      exerciciosImportados: INITIAL_EXERCICIOS,
      rotinas: ROTINAS_PADRAO_SOLO_LEGENDS,
      catalogoExercicios: EXERCICIOS_CATALOGO_PADRAO,
      medidasCorporais: INITIAL_MEDIDAS as any,
      recordesPessoais: INITIAL_PRS,
      sessoesHistorico: INITIAL_HISTORICO_SESSOES,
      revisao: (prev.revisao || 0) + 1,
    }));
  };

  const historicoProgresso = useMemo(() => {
    if (state.historicoProgresso && state.historicoProgresso.length > 0) return state.historicoProgresso;
    return gerarHistorico30Dias(state.forca, state.velocidade, state.resistencia, 90);
  }, [state.forca, state.velocidade, state.resistencia, state.historicoProgresso]);

  const adicionarProgressoAtributos = (forcaBoost: number, agilidadeBoost: number, resistenciaBoost: number, nota?: string) => {
    const ganhoXpPreview = (forcaBoost + agilidadeBoost + resistenciaBoost) * 50;
    if (state.xp + ganhoXpPreview >= state.nivel * 150) soundManager.playLevelUp();
    else if (ganhoXpPreview > 0) soundManager.playXPGain();

    pendenteNuvemRef.current = true;
    setState(prev => {
      const hoje = new Date().toISOString().split('T')[0];
      const novaForca = prev.forca + forcaBoost;
      const novaAgilidade = prev.velocidade + agilidadeBoost;
      const novaResistencia = prev.resistencia + resistenciaBoost;
      const ganhoXp = (forcaBoost + agilidadeBoost + resistenciaBoost) * 50;

      let newXp = prev.xp + ganhoXp;
      let newNivel = prev.nivel;
      let subiu = prev.subiuDeNivel;
      const proximo = newNivel * 150;
      if (newXp >= proximo) {
        newNivel += 1;
        newXp -= proximo;
        subiu = true;
      }

      const lista = [...(prev.historicoProgresso || historicoProgresso)];
      const idxHoje = lista.findIndex(d => d.data === hoje);
      const novoRegistro = {
        data: hoje,
        diaRotulo: 'Hoje',
        diaNumero: lista.length + 1,
        forca: novaForca,
        agilidade: novaAgilidade,
        resistencia: novaResistencia,
        ganhoForca: forcaBoost,
        ganhoAgilidade: agilidadeBoost,
        ganhoResistencia: resistenciaBoost,
        treinosRealizados: 1,
        xpGanho: ganhoXp,
        destaque: nota || 'Treino Personalizado Registrado',
      };
      if (idxHoje >= 0) lista[idxHoje] = novoRegistro;
      else lista.push(novoRegistro);

      return {
        ...prev,
        forca: novaForca,
        velocidade: novaAgilidade,
        resistencia: novaResistencia,
        xp: newXp,
        nivel: newNivel,
        subiuDeNivel: subiu,
        historicoProgresso: lista,
        revisao: (prev.revisao || 0) + 1,
      };
    });
  };

  const contextValue = {
    ...state,
    alternarModoApp,
    setModoApp,
    iniciarSessaoTreino,
    finalizarSessaoTreino,
    cancelarSessaoTreino,
    adicionarExercicioSessao,
    removerExercicioSessao,
    adicionarSerie,
    removerSerie,
    atualizarSerie,
    concluirSerie,
    iniciarRestTimer,
    pausarRestTimer,
    retomarRestTimer,
    ajustarTempoRestTimer,
    pararRestTimer,
    toggleMinimizarRestTimer,
    criarRotina,
    editarRotina,
    removerRotina,
    adicionarExercicioCatalogo,
    removerExercicioCatalogo,
    adicionarMedidaCorporal,
    removerMedidaCorporal,
    salvarRecordePessoal,
    adicionarXP,
    resetSubiuDeNivel,
    marcarComoSincronizado,
    salvarUrlFicha,
    salvarTextoFicha,
    sincronizarComAcademia,
    adicionarExercicioPessoal,
    criarCategoriaTreino,
    editarFocoCategoriaTreino,
    removerCategoriaTreino,
    adicionarExercicioEmTreino,
    ajustarCargaExercicio,
    removerExercicio,
    concluirExercicio,
    alternarConcluidoExercicio,
    setTreinoAtivoId,
    atualizarDadosGerais,
    exportarFichaCacadorJson,
    importarFichaCacadorJson,
    resolverDesafioSeguranca,
    iniciarDueloRank,
    iniciarComparacaoFantasma,
    cancelarDueloRank,
    desafiarOponentePvp,
    converterCristaisEmXp,
    tentarExtracaoSombra,
    descartarShadowQuest,
    executarRollShadowSession,
    concluirExtracaoCyberLog,
    bonusPassivoShadowPct: calcularBonusPassivoSoldiersPct(state.shadowSoldiers || [], state.extractionPoints || 0),
    rankBadgeConfig: state.rankBadgeConfig || { corPersonalizada: 'rank_auto', molduraId: 'padrao' },
    atualizarRankBadgeConfig,
    somMutado: Boolean(state.somMutado),
    alternarSomMutado,
    setSomMutado,
    audioManager,
    aplicarModeloDivisao,
    resetarProgresso,
    historicoProgresso,
    adicionarProgressoAtributos,
    tituloRank,
    rank,
    corRank,
    xpProximoNivel,
    porcentagemXP,
    sincronizarAgora,
    sincronizando,
    ultimaSincronizacao,
    erroSync,
    notificacaoHunter,
    fecharNotificacaoHunter,
    abrirNotificacaoHunter,
    calcularXpTreino: (s: SessaoTreino, prs?: string[]) => calcularXpTreinoSoloLegends(s, prs),
    calcularGanhoXP: (intensidade: number, tempoMinutos: number, volumeTotal: number) => calcularGanhoXP(intensidade, tempoMinutos, volumeTotal),
    jogador: state,
  };

  return <JogadorContext.Provider value={contextValue}>{children}</JogadorContext.Provider>;
};

export const useJogador = () => {
  const context = useContext(JogadorContext);
  if (!context) throw new Error('useJogador deve ser utilizado dentro de um JogadorProvider');
  return context;
};
