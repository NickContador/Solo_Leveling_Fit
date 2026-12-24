export type ModoApp = 'classico' | 'hunter';

export type TipoSerie = 'normal' | 'aquecimento' | 'falha' | 'drop';

export interface SerieTreino {
  id: string;
  numero: number;
  tipo: TipoSerie;
  cargaKg: number;
  repeticoes: number;
  rpe?: number; // Rate of Perceived Exertion (6 a 10)
  concluida: boolean;
  anteriorInfo?: string; // Ex: "70kg x 10"
}

export interface ExercicioSessao {
  id: string;
  exercicioId: string;
  nome: string;
  grupoMuscular: string;
  series: SerieTreino[];
  descansoPadraoSegundos: number;
  observacoes?: string;
  historicoAnterior?: string;
}

export interface SessaoTreino {
  id: string;
  nome: string;
  rotinaId?: string;
  dataInicio: string;
  dataFim?: string;
  tempoTotalSegundos: number;
  exercicios: ExercicioSessao[];
  finalizado: boolean;
  volumeTotalKg: number;
  totalSeries: number;
  totalReps: number;
  prsBatidos: string[];
  xpGanho?: number;
  detalhesCalculoXP?: DetalhesCalculoXP;
  observacoesGerais?: string;
}

export interface DetalhesCalculoXP {
  base: number;
  series: number;
  volume: number;
  prs: number;
  bonusIntensidade: number;
  bonusSoldiersXp?: number;
  total: number;
}

export interface RecompensaTreinoHunter {
  xpGanho: number;
  subiuDeNivel: boolean;
  niveisGanhos: number;
  nivelAnterior: number;
  novoNivel: number;
  rankAnterior: string;
  novoRank: string;
  subiuDeRank: boolean;
  tituloRank: string;
  corRank: string;
  xpAtual: number;
  xpProximoNivel: number;
  porcentagemXP: number;
  prsBatidos: string[];
  volumeTotalKg: number;
  totalSeries: number;
  totalReps: number;
  tempoSegundos: number;
  nomeTreino: string;
  atributosGanhos: {
    forca: number;
    resistencia: number;
    vitalidade: number;
    velocidade: number;
  };
  detalhesCalculoXP: DetalhesCalculoXP;
}

export interface RotinaExercicioItem {
  exercicioId: string;
  nome: string;
  grupoMuscular: string;
  seriesSugeridas: number;
  repsSugeridas: string;
  descansoPadraoSegundos: number;
}

export interface RotinaTreino {
  id: string;
  nome: string;
  descricao: string;
  tags: string[]; // ex: "PPL", "Hipertrofia", "Superior", "Iniciante"
  diasSemana?: string[];
  exercicios: RotinaExercicioItem[];
}

export interface ExercicioCatalogo {
  id: string;
  nome: string;
  grupoMuscular: 'Peito' | 'Costas' | 'Pernas' | 'Ombros' | 'Bíceps' | 'Tríceps' | 'Abdômen' | 'Panturrilha' | 'Trapézio' | 'Glúteos' | 'Cardio';
  equipamento: 'Barra' | 'Halteres' | 'Máquina' | 'Polia/Cabo' | 'Peso Corporal' | 'Smith' | 'Kettlebell';
  dificuldade: 'Iniciante' | 'Intermediário' | 'Avançado';
  instrucoes: string[];
  respiracao: string;
  dicaSeguranca: string;
  musculoSecundario?: string;
  recordePessoalKg?: number;
  recordePessoalReps?: number;
  recordePessoalData?: string;
  descansoPadraoSegundos?: number;
}

export interface MedidaCorporal {
  id: string;
  data: string; // ISO 'YYYY-MM-DD'
  pesoKg: number;
  gorduraPercentual?: number;
  bracoDireitoCm?: number;
  bracoEsquerdoCm?: number;
  peitoralCm?: number;
  cinturaCm?: number;
  quadrilCm?: number;
  coxaDireitaCm?: number;
  coxaEsquerdaCm?: number;
  panturrilhaCm?: number;
  notas?: string;
}

export interface RecordePessoalInfo {
  exercicioId: string;
  exercicioNome: string;
  cargaMaxKg: number;
  repeticoes: number;
  estimativa1RM: number;
  data: string;
}

export interface RestTimerState {
  ativo: boolean;
  pausado: boolean;
  segundosTotais: number;
  segundosRestantes: number;
  exercicioNome?: string;
  minimizado: boolean;
}

// Mantido para compatibilidade com o sistema existente
export interface Exercicio {
  id: string;
  nome: string;
  grupoMuscular?: string;
  series?: number | string;
  repeticoes?: number | string;
  carga?: number | string;
  carga_intensidade?: string;
  observacao?: string;
  observacoes?: string;
  origem: 'academia' | 'usuario';
  ultimaAtualizacao?: string;
  idOrigemAcademia?: string;
  concluidoHoje?: boolean;
  treinoNome?: string;
}

export interface CategoriaTreino {
  id: string;
  letra: string; // Ex: "A", "B", "C"
  nome: string; // Ex: "Treino A"
  foco: string; // Ex: "Força & Peitoral"
  exercicios: Exercicio[];
}

export interface DadosGeraisCacador {
  nome: string;
  idade: string;
  nivel: 'iniciante' | 'intermediario' | 'avancado';
  objetivo: string;
  data_inicio: string;
}

export interface RegistroProgressoDia {
  data: string; // ISO format: 'YYYY-MM-DD'
  diaRotulo: string; // Ex: '14/Set'
  diaNumero: number; // 1 a 30
  forca: number; // Strength
  agilidade: number; // Agility (Velocidade)
  resistencia: number; // Endurance (Resistência)
  ganhoForca: number;
  ganhoAgilidade: number;
  ganhoResistencia: number;
  treinosRealizados: number;
  xpGanho: number;
  destaque?: string;
}

export interface JogadorState {
  modoApp: ModoApp;
  nome: string;
  dadosGerais: DadosGeraisCacador;
  nivel: number;
  xp: number;
  forca: number;
  resistencia: number;
  velocidade: number;
  disciplina: number;
  vitalidade: number;
  hacking: number;
  totalTreinos: number;
  categoriasTreino: CategoriaTreino[];
  exerciciosImportados: Exercicio[];
  treinoAtivoId: string;
  ultimaSincronizacao: string | null;
  temAtualizacaoPendente: boolean;
  subiuDeNivel: boolean;
  urlFichaAcademia: string;
  ultimoTextoFicha: string;
  desafiosResolvidos: string[];
  historicoProgresso?: RegistroProgressoDia[];
  
  // Solo Legends Training Extensions
  sessaoAtiva: SessaoTreino | null;
  sessoesHistorico: SessaoTreino[];
  rotinas: RotinaTreino[];
  catalogoExercicios: ExercicioCatalogo[];
  medidasCorporais: MedidaCorporal[];
  recordesPessoais: Record<string, RecordePessoalInfo>;
  restTimer: RestTimerState;

  // Duelos de Rank (Shadow Ghosts)
  dueloAtivo: DueloRankAtivo | null;
  duelosHistorico: ResultadoDueloRank[];

  // Duelos PvP Simulados (Monstros & Caçadores) & Cristais de Sombra
  cristaisSombra: number;
  pvpDuelosHistorico: ResultadoPvpSimulado[];

  // Shadow Quests & Shadow Soldiers (Shadow Extraction)
  shadowQuestsPendentes: ShadowQuest[];
  shadowSoldiers: ShadowSoldier[];
  extractionPoints: number;
  ultimoRollShadowExtraction?: ShadowExtractionRollResult | null;
  sessoesRoladasShadowIds?: string[];

  // RankBadge customization & Audio preferences
  rankBadgeConfig?: RankBadgeConfig;
  somMutado?: boolean;
  revisao?: number;
  ultimaAtualizacaoServidor?: TimestampServidor;
  ascendFit?: AscendFitCoreState;
}

/**
 * Espelho exato do progresso local-first do repositório (`ascend-fit-*`),
 * preservado no JogadorState para sincronização bidirecional sem perda de dados.
 */
export interface AscendFitCoreState {
  stats: {
    level: number;
    xp: number;
    totalXP: number;
    strength: number;
    endurance: number;
    speed: number;
    discipline: number;
    vitality: number;
    totalWorkouts: number;
    streak: number;
    bestStreak: number;
    lastWorkoutDate: string | null;
  };
  missions: Array<{
    id: string;
    title: string;
    description: string;
    type: 'daily' | 'weekly';
    target: number;
    progress: number;
    rewardXP: number;
    completed: boolean;
  }>;
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    icon: string;
    unlocked: boolean;
    unlockedAt?: string;
  }>;
  lastDailyReset: string | null;
  lastWeeklyReset: string | null;
  events: import('./ascend-core/gamification/types').GameEvent[];
  workouts: import('./ascend-core/fitness/types').Workout[];
  active: import('./ascend-core/fitness/types').ActiveWorkout | null;
  customExercises: import('./ascend-core/fitness/types').Exercise[];
  routines: import('./ascend-core/fitness/types').Routine[];
  settings: import('./ascend-core/fitness/types').FitnessSettings;
}

export type TimestampServidor = import('firebase/firestore').Timestamp | Date | string | null;

export type DadosJogador = JogadorState;

export type RankBadgeColorId =
  | 'rank_auto'
  | 'amber'
  | 'cyan'
  | 'purple'
  | 'emerald'
  | 'crimson';

export type RankBadgeFrameId =
  | 'padrao'
  | 'forja_ferro'
  | 'cibernetica'
  | 'monarca_sombrio'
  | 'soberano_solar';

export interface RankBadgeConfig {
  corPersonalizada: RankBadgeColorId;
  molduraId: RankBadgeFrameId;
}

export interface CyberLogChallenge {
  id: string;
  serieId: string;
  exercicioNome: string;
  setVolumeKg: number;
  titulo: string;
  prompt: string;
  encodedLog: string;
  cipherHint: string;
  expectedAnswer: string;
  soldierName: string;
  soldierRank: 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
  bonusPassivePct: number;
  expiresInSeconds: number;
}

export type ShadowQuestTipo = 'volume' | 'tempo' | 'cyberlog';

export interface ShadowQuest {
  id: string;
  sessaoId: string;
  sessaoNome: string;
  volumeSessaoKg: number;
  duracaoSessaoSegundos: number;
  dataSessao: string;
  chanceExtracaoPct: number;
  tipoDesafio: ShadowQuestTipo;
  tituloDesafio: string;
  descricaoDesafio: string;
  metaVolumeKg?: number;
  metaSegundos?: number;
  cyberLogPayload?: string;
  cyberLogHint?: string;
  cyberLogRespostaEsperada?: string;
  soldierRank: 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
  soldierNomeSugerido: string;
  bonusXpPassivoPct: number;
  tentativasRestantes: number;
}

export interface ShadowSoldier {
  id: string;
  nome: string;
  rank: 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
  especialidade: string;
  sessaoOrigemId: string;
  sessaoOrigemNome: string;
  volumeOrigemKg: number;
  bonusXpPassivoPct: number;
  dataExtracao: string;
}

export interface ShadowExtractionRollResult {
  sessaoId: string;
  sessaoNome: string;
  chancePct: number;
  rollValue: number;
  triggered: boolean;
  questId?: string;
  dataRoll: string;
}

export interface ShadowGhostCheckpoint {
  progressoTempo: number; // 0.0 to 1.0
  fracaoVolume: number; // 0.0 to 1.0
  label: string;
}

export interface ShadowGhost {
  id: string;
  codinome: string;
  hashAnonimo: string;
  rank: 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
  nivel: number;
  tituloRank: string;
  especialidade: string;
  rotinaSugeridaId?: string;
  duracaoAlvoSegundos: number;
  volumeAlvoKg: number;
  seriesAlvo: number;
  xpBonusVitoria: number;
  notaDesempenho: string;
  checkpoints: ShadowGhostCheckpoint[];
}

export interface DueloRankAtivo {
  id: string;
  ghostId: string;
  ghost: ShadowGhost;
  dataInicio: string;
  sessaoId?: string;
}

export interface ResultadoDueloRank {
  id: string;
  ghostId: string;
  ghostCodinome: string;
  ghostRank: string;
  data: string;
  vitoria: boolean;
  volumeUsuarioKg: number;
  volumeGhostKg: number;
  diferencaKg: number;
  duracaoSegundos: number;
  xpBonusGanho: number;
}

export interface SecurityChallenge {
  id: string;
  titulo: string;
  categoria: 'Criptografia' | 'SQL Injection' | 'XSS' | 'Autenticação' | 'Redes';
  dificuldade: 'Fácil' | 'Médio' | 'Difícil' | 'Extremo';
  descricao: string;
  enunciado: string;
  opcoes?: string[];
  respostaCorreta: string;
  dica: string;
  xpReconmpensa: number;
  criatura?: string;
  codigoAmeaca?: string;
  rankAmeaca?: 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
  conquistaVinculada?: string;
}

export interface ConquistaItem {
  id: string;
  titulo: string;
  descricao: string;
  icone: string;
  desbloqueada: boolean;
  progressoAtual?: number;
  progressoAlvo?: number;
}

export type HunterRankLetter = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export type PvpOponenteTipo = 'monstro' | 'cacador';

export interface PvpOponente {
  id: string;
  nome: string;
  tipo: PvpOponenteTipo;
  rank: HunterRankLetter;
  nivel: number;
  titulo: string;
  poderCombate: number;
  atributos: {
    forca: number;
    resistencia: number;
    velocidade: number;
    hacking: number;
  };
  habilidadeEspecial: string;
  descricao: string;
  recompensaXp: number;
  recompensaCristais: number;
  icone: string;
}

export interface PvpTurnoLog {
  turno: number;
  atacante: 'jogador' | 'oponente';
  acao: string;
  dano: number;
  critico: boolean;
  esquiva?: boolean;
  hpJogadorRestante: number;
  hpOponenteRestante: number;
}

export interface ResultadoPvpSimulado {
  id: string;
  oponenteId: string;
  oponenteNome: string;
  oponenteTipo: PvpOponenteTipo;
  oponenteRank: HunterRankLetter;
  data: string;
  vitoria: boolean;
  poderJogador: number;
  poderOponente: number;
  hpMaxJogador: number;
  hpMaxOponente: number;
  hpFinalJogador: number;
  hpFinalOponente: number;
  xpGanho: number;
  cristaisGanhos: number;
  bonusGiantSlayer?: boolean;
  subiuNivel?: boolean;
  nivelNovo?: number;
  rankNovo?: string;
  turnos: PvpTurnoLog[];
}

