/**
 * Ponte de dados entre o Ascend Fit (local-first: `ascend-fit-*` + backup v3)
 * e o Solo Legends Fit (AI Studio: `solo_legends_jogador_v3` + Firebase).
 *
 * Os stores Zustand em `src/ascend-core/` são a fonte canônica do progresso
 * local-first do repositório. Este módulo espelha esse estado no `JogadorState`
 * do app com o design do AI Studio e vice-versa, sem duplicar XP.
 */
import type {
  AscendFitCoreState,
  CategoriaTreino,
  Exercicio,
  ExercicioCatalogo,
  ExercicioSessao,
  JogadorState,
  RecordePessoalInfo,
  RotinaExercicioItem,
  RotinaTreino,
  SerieTreino,
  SessaoTreino,
} from '../types';
import type {
  ActiveEntry,
  ActiveWorkout,
  EntryTarget,
  Exercise,
  ExerciseMode,
  FitnessSettings,
  Routine,
  RoutineExercise,
  Workout,
  WorkoutEntry,
  WorkoutSet,
} from '../ascend-core/fitness/types';
import type {
  Achievement,
  GameEvent,
  HunterStats,
  Mission,
} from '../ascend-core/gamification/types';
import { useFitnessStore } from '../ascend-core/fitness/store';
import { setAuthScope as setGamificationAuthScope, useGamificationStore } from '../ascend-core/gamification/store';
import { CATALOG as ASCEND_CATALOG, DEFAULT_ROUTINES } from '../ascend-core/fitness/catalog';
import { estimate1RM } from '../ascend-core/fitness/onerm';

export type { AscendFitCoreState };

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function safeJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** Lê o estado local-first do repositório (chaves `ascend-fit-*`). */
export function readAscendCore(): AscendFitCoreState {
  const gam = useGamificationStore.getState();
  const fit = useFitnessStore.getState();
  return {
    stats: { ...gam.stats },
    missions: gam.missions.map(m => ({ ...m })),
    achievements: gam.achievements.map(({ condition: _condition, ...rest }) => ({ ...rest })),
    lastDailyReset: gam.lastDailyReset,
    lastWeeklyReset: gam.lastWeeklyReset,
    events: gam.events.map(e => ({ ...e })),
    workouts: fit.workouts.map(w => structuredClone(w)),
    active: fit.active ? structuredClone(fit.active) : null,
    customExercises: fit.customExercises.map(e => ({ ...e })),
    routines: fit.routines.map(r => structuredClone(r)),
    settings: { ...fit.settings },
  };
}

/** Verdadeiro se existirem dados reais do app local-first do repositório. */
export function hasAscendCoreData(): boolean {
  try {
    const keys = Object.keys(localStorage).filter(
      k => k.startsWith('ascend-fit-gamification') || k.startsWith('ascend-fit-fitness'),
    );
    if (keys.length > 0) return true;
  } catch {
    // sem localStorage
  }
  const core = readAscendCore();
  return (
    core.stats.totalXP > 0 ||
    core.stats.totalWorkouts > 0 ||
    core.workouts.length > 0 ||
    core.active !== null ||
    core.customExercises.length > 0 ||
    core.missions.some(m => m.progress > 0 || m.completed)
  );
}

function catalogLookup(): Map<string, Exercise> {
  const map = new Map<string, Exercise>();
  for (const ex of ASCEND_CATALOG) map.set(ex.id, ex);
  return map;
}

function toGroupAIStudio(group: string): ExercicioCatalogo['grupoMuscular'] {
  const g = group.toLowerCase();
  if (g.includes('peito')) return 'Peito';
  if (g.includes('costas')) return 'Costas';
  if (g.includes('perna') || g.includes('quadríceps') || g.includes('posterior')) return 'Pernas';
  if (g.includes('ombro')) return 'Ombros';
  if (g.includes('bíceps')) return 'Bíceps';
  if (g.includes('tríceps')) return 'Tríceps';
  if (g.includes('abdômen') || g.includes('core')) return 'Abdômen';
  if (g.includes('panturrilha')) return 'Panturrilha';
  if (g.includes('trapézio')) return 'Trapézio';
  if (g.includes('glúteo')) return 'Glúteos';
  if (g.includes('cardio')) return 'Cardio';
  return 'Peito';
}

function toEquipmentAIStudio(equipment: string): ExercicioCatalogo['equipamento'] {
  const e = equipment.toLowerCase();
  if (e.includes('barra')) return 'Barra';
  if (e.includes('halter')) return 'Halteres';
  if (e.includes('máquina')) return 'Máquina';
  if (e.includes('cabo') || e.includes('polia')) return 'Polia/Cabo';
  if (e.includes('smith')) return 'Smith';
  if (e.includes('kettlebell')) return 'Kettlebell';
  return 'Peso Corporal';
}

function catalogEntryFromAscend(ex: Exercise): ExercicioCatalogo {
  return {
    id: ex.id.startsWith('asc_') ? ex.id : `asc_${ex.id}`,
    nome: ex.name,
    grupoMuscular: toGroupAIStudio(ex.group),
    equipamento: toEquipmentAIStudio(ex.equipment),
    dificuldade: 'Intermediário',
    instrucoes: [`Execução padrão de ${ex.name}.`, 'Controle a amplitude e a respiração em cada repetição.'],
    respiracao: 'Inspire na fase excêntrica e expire ao empurrar/levantar.',
    dicaSeguranca: 'Mantenha a postura neutra e comece com uma carga confortável.',
    descansoPadraoSegundos: 90,
  };
}

function toCatalogId(exerciseId: string): string {
  return exerciseId.startsWith('asc_') ? exerciseId : `asc_${exerciseId}`;
}

function fromCatalogId(id: string): string {
  return id.startsWith('asc_') ? id.slice(4) : id;
}

function mapSet(set: WorkoutSet, numero: number): SerieTreino {
  return {
    id: set.id || uid(),
    numero,
    tipo: set.done ? 'normal' : 'normal',
    cargaKg: set.w ?? 0,
    repeticoes: set.r ?? 0,
    concluida: Boolean(set.done),
    anteriorInfo: set.pr ? 'PR' : undefined,
  };
}

function mapActiveOrWorkoutEntry(entry: WorkoutEntry | ActiveEntry): ExercicioSessao {
  const isActive = 'exercise' in entry;
  const exercise = isActive ? entry.exercise : undefined;
  const catalogId = toCatalogId(exercise?.id || (!isActive ? entry.exerciseId : '') || '');
  return {
    id: isActive ? entry.id || uid() : uid(),
    exercicioId: catalogId,
    nome: exercise?.name || (!isActive ? entry.name : '') || 'Exercício',
    grupoMuscular: toGroupAIStudio(exercise?.group || (!isActive ? entry.group : '') || ''),
    series: entry.sets.map((s, i) => mapSet(s, i + 1)),
    descansoPadraoSegundos: 90,
  };
}

function mapWorkoutToSessao(w: Workout): SessaoTreino {
  const volume = w.entries.reduce(
    (total, e) => total + e.sets.reduce((sum, s) => sum + (s.done ? (s.w ?? 0) * (s.r ?? 0) : 0), 0),
    0,
  );
  const doneSets = w.entries.reduce((t, e) => t + e.sets.filter(s => s.done).length, 0);
  return {
    id: w.id,
    nome: w.name,
    rotinaId: w.routineId ?? undefined,
    dataInicio: new Date(w.startedAt).toISOString(),
    dataFim: new Date(w.finishedAt).toISOString(),
    tempoTotalSegundos: Math.max(0, Math.round((w.finishedAt - w.startedAt) / 1000)),
    exercicios: w.entries.map(mapActiveOrWorkoutEntry),
    finalizado: true,
    volumeTotalKg: volume || w.totalVolumeKg,
    totalSeries: doneSets,
    totalReps: w.entries.reduce((t, e) => t + e.sets.reduce((s, x) => s + (x.r ?? 0), 0), 0),
    prsBatidos: w.entries.flatMap(e => e.sets.filter(s => s.pr).map(() => `${e.name}: PR`)),
  };
}

function mapActiveToSessao(a: ActiveWorkout): SessaoTreino {
  return {
    id: a.id,
    nome: a.name,
    rotinaId: a.routineId ?? undefined,
    dataInicio: new Date(a.startedAt).toISOString(),
    tempoTotalSegundos: 0,
    exercicios: a.entries.map(mapActiveOrWorkoutEntry),
    finalizado: false,
    volumeTotalKg: 0,
    totalSeries: a.entries.reduce((t, e) => t + e.sets.filter(s => s.done).length, 0),
    totalReps: 0,
    prsBatidos: [],
  };
}

function mapRoutineToAIStudio(r: Routine, lookup: Map<string, Exercise>): RotinaTreino {
  return {
    id: r.id,
    nome: r.name,
    descricao: r.description,
    tags: ['Ascend Fit'],
    exercicios: r.exercises.map((item, index): RotinaExercicioItem => {
      const ex = lookup.get(item.exerciseId);
      return {
        exercicioId: toCatalogId(item.exerciseId),
        nome: ex?.name ?? item.exerciseId,
        grupoMuscular: ex ? toGroupAIStudio(ex.group) : 'Peito',
        seriesSugeridas: item.sets,
        repsSugeridas: item.reps ? `${item.reps} reps` : item.seconds ? `${item.seconds}s` : `${item.minutes ?? 0} min`,
        descansoPadraoSegundos: 90,
        ...(index === 0 ? {} : {}),
      };
    }),
  };
}

function derivePRs(workouts: Workout[], catalog: ExercicioCatalogo[]): Record<string, RecordePessoalInfo> {
  const prs: Record<string, RecordePessoalInfo> = {};
  const names = new Map(catalog.map(c => [c.id, c.nome]));
  for (const w of workouts) {
    for (const entry of w.entries) {
      const id = toCatalogId(entry.exerciseId || '');
      for (const set of entry.sets) {
        if (!set.done || !set.w || !set.r) continue;
        const oneRM = Math.round(estimate1RM(set.w, set.r));
        const existing = prs[id];
        if (!existing || oneRM > existing.estimativa1RM) {
          prs[id] = {
            exercicioId: id,
            exercicioNome: names.get(id) || entry.name || 'Exercício',
            cargaMaxKg: set.w,
            repeticoes: set.r,
            estimativa1RM: oneRM,
            data: new Date(w.finishedAt).toISOString().slice(0, 10),
          };
        }
      }
    }
  }
  return prs;
}

/** Converte o estado local-first do repositório para o `JogadorState` do design AI Studio. */
export function adaptCoreToJogador(core: AscendFitCoreState, base: JogadorState): JogadorState {
  const lookup = catalogLookup();
  const ascendCatalog = ASCEND_CATALOG.map(catalogEntryFromAscend);
  const mergedCatalog = new Map<string, ExercicioCatalogo>();
  for (const item of base.catalogoExercicios ?? []) mergedCatalog.set(item.id, item);
  for (const item of ascendCatalog) mergedCatalog.set(item.id, item);
  for (const ex of core.customExercises) {
    mergedCatalog.set(toCatalogId(ex.id), { ...catalogEntryFromAscend(ex), dificuldade: 'Intermediário' });
  }
  const catalog = [...mergedCatalog.values()];

  const coreRoutines = core.routines.map(r => mapRoutineToAIStudio(r, lookup));
  const routines = coreRoutines.length > 0
    ? coreRoutines
    : base.rotinas.length > 0
      ? base.rotinas
      : DEFAULT_ROUTINES.map(r => mapRoutineToAIStudio(r, lookup));

  const categorias: CategoriaTreino[] = routines.map((r, index) => ({
    id: r.id,
    letra: String.fromCharCode(65 + (index % 26)),
    nome: r.nome,
    foco: r.descricao,
    exercicios: r.exercicios.map((e): Exercicio => ({
      id: e.exercicioId,
      nome: e.nome,
      grupoMuscular: e.grupoMuscular,
      origem: 'academia',
    })),
  }));

  const sessoesHistorico = core.workouts.map(mapWorkoutToSessao);
  const sessaoAtiva = core.active ? mapActiveToSessao(core.active) : null;
  const prs = derivePRs(core.workouts, catalog);
  const unlockedAchievements = core.achievements.filter(a => a.unlocked).map(a => `ascend:${a.id}`);

  const firstDate = core.workouts.length > 0
    ? new Date(Math.min(...core.workouts.map(w => w.startedAt))).toISOString().slice(0, 10)
    : (core.stats.lastWorkoutDate ?? base.dadosGerais?.data_inicio ?? new Date().toISOString().slice(0, 10));

  return {
    ...base,
    nivel: core.stats.level,
    xp: core.stats.xp,
    forca: core.stats.strength,
    resistencia: core.stats.endurance,
    velocidade: core.stats.speed,
    disciplina: core.stats.discipline,
    vitalidade: core.stats.vitality,
    totalTreinos: core.stats.totalWorkouts,
    dadosGerais: { ...base.dadosGerais, data_inicio: firstDate },
    catalogoExercicios: catalog,
    rotinas: routines,
    categoriasTreino: categorias.length > 0 ? categorias : base.categoriasTreino,
    sessoesHistorico: sessoesHistorico.length > 0 ? sessoesHistorico : base.sessoesHistorico,
    sessaoAtiva,
    recordesPessoais: Object.keys(prs).length > 0 ? prs : base.recordesPessoais,
    desafiosResolvidos: [...new Set([...base.desafiosResolvidos, ...unlockedAchievements])],
    // Ao migrar do app local-first, não injeta dados de demonstração do AI Studio.
    medidasCorporais: base.medidasCorporais ?? [],
    historicoProgresso: [],
    ascendFit: core,
  } as JogadorState;
}

function mapSerieToCore(s: SerieTreino, index: number): WorkoutSet {
  return {
    id: s.id || uid(),
    done: Boolean(s.concluida),
    w: s.cargaKg || undefined,
    r: s.repeticoes || undefined,
    pr: s.anteriorInfo === 'PR' || undefined,
    rewarded: Boolean(s.concluida),
    ...(index < 0 ? { sec: 0 } : {}),
  };
}

function mapSessaoToWorkout(s: SessaoTreino): Workout {
  const startedAt = Date.parse(s.dataInicio) || Date.now();
  const finishedAt = Date.parse(s.dataFim || s.dataInicio) || startedAt;
  const entries: WorkoutEntry[] = s.exercicios.map(e => ({
    exerciseId: fromCatalogId(e.exercicioId),
    name: e.nome,
    group: e.grupoMuscular,
    mode: 'reps' as ExerciseMode,
    target: { sets: e.series.length, reps: e.series[0]?.repeticoes, weight: e.series[0]?.cargaKg },
    sets: e.series.map(mapSerieToCore),
  }));
  return {
    id: s.id,
    name: s.nome,
    routineId: s.rotinaId ?? null,
    startedAt,
    finishedAt,
    durationMin: Math.max(1, Math.round((finishedAt - startedAt) / 60000)),
    totalVolumeKg: s.volumeTotalKg || 0,
    entries,
  };
}

function mapSessaoToActive(s: SessaoTreino): ActiveWorkout {
  return {
    id: s.id,
    name: s.nome,
    routineId: s.rotinaId ?? null,
    startedAt: Date.parse(s.dataInicio) || Date.now(),
    entries: s.exercicios.map(e => {
      const exercise = ASCEND_CATALOG.find(x => toCatalogId(x.id) === e.exercicioId);
      const target: EntryTarget = { sets: e.series.length, reps: e.series[0]?.repeticoes, weight: e.series[0]?.cargaKg };
      return {
        id: e.id || uid(),
        exercise: exercise ?? {
          id: fromCatalogId(e.exercicioId),
          name: e.nome,
          group: e.grupoMuscular,
          equipment: 'Peso Corporal',
          mode: 'reps' as ExerciseMode,
          custom: true,
        },
        target,
        sets: e.series.map(mapSerieToCore),
      };
    }),
  };
}

function mapRotinaToCore(r: RotinaTreino, lookup: Map<string, string>): Routine {
  return {
    id: r.id,
    name: r.nome,
    description: r.descricao,
    exercises: r.exercicios.map((e): RoutineExercise => {
      const reps = Number((e.repsSugeridas || '').match(/\d+/)?.[0] ?? 10);
      return {
        exerciseId: lookup.get(e.exercicioId) ?? fromCatalogId(e.exercicioId),
        sets: e.seriesSugeridas,
        reps,
        policy: 'linear',
      };
    }),
  };
}

/** Espelha o `JogadorState` de volta nos stores locais do repositório (`ascend-fit-*`). */
export function applyJogadorToCore(jogador: JogadorState): void {
  const previous = readAscendCore();
  const asc = jogador.ascendFit;
  const gamState = useGamificationStore.getState();
  const fitState = useFitnessStore.getState();

  const lookup = new Map<string, string>();
  for (const ex of ASCEND_CATALOG) lookup.set(toCatalogId(ex.id), ex.id);
  for (const ex of previous.customExercises) lookup.set(toCatalogId(ex.id), ex.id);

  // `ascendFit` presente indica que o estado já foi conectado à ponte:
  // sessões, rotinas e exercícios personalizados podem ser espelhados com segurança.
  const fromCore = Boolean(asc);
  const realSessoes = jogador.sessoesHistorico.filter(
    s => s.id !== 'sessao_prev_1' && !s.id.startsWith('demo_'),
  );
  const workouts = fromCore
    ? realSessoes.filter(s => s.finalizado).map(mapSessaoToWorkout)
    : previous.workouts;
  const active = fromCore
    ? (jogador.sessaoAtiva ? mapSessaoToActive(jogador.sessaoAtiva) : null)
    : previous.active;

  const customExercises: Exercise[] = fromCore
    ? (jogador.catalogoExercicios ?? [])
        .filter(c => c.id.startsWith('custom_') || (asc?.customExercises ?? []).some(e => toCatalogId(e.id) === c.id))
        .map(c => ({
          id: fromCatalogId(c.id),
          name: c.nome,
          group: toGroupAIStudio(c.grupoMuscular),
          equipment: toEquipmentAIStudio(c.equipamento),
          mode: 'reps' as ExerciseMode,
          custom: true,
        }))
    : previous.customExercises;

  const routines = fromCore
    ? (jogador.rotinas.length > 0
        ? jogador.rotinas.map(r => mapRotinaToCore(r, lookup))
        : previous.routines.length > 0
          ? previous.routines
          : DEFAULT_ROUTINES.map(r => structuredClone(r)))
    : previous.routines;

  const stats: HunterStats = {
    ...previous.stats,
    level: jogador.nivel,
    xp: jogador.xp,
    totalXP: Math.max(previous.stats.totalXP, jogador.xp + (jogador.nivel - 1) * 250),
    strength: jogador.forca,
    endurance: jogador.resistencia,
    speed: jogador.velocidade,
    discipline: jogador.disciplina,
    vitality: jogador.vitalidade,
    totalWorkouts: jogador.totalTreinos,
  };

  useGamificationStore.setState({
    stats,
    missions: asc?.missions ?? previous.missions,
    achievements: asc?.achievements
      ? gamState.achievements.map(a => {
          const saved = asc.achievements.find(x => x.id === a.id);
          return saved ? { ...a, unlocked: saved.unlocked, unlockedAt: saved.unlockedAt } : a;
        })
      : previous.achievements.map(a => {
          const current = gamState.achievements.find(x => x.id === a.id);
          return current ? { ...current, unlocked: a.unlocked, unlockedAt: a.unlockedAt } : current;
        }).filter((a): a is Achievement => Boolean(a)),
    lastDailyReset: asc?.lastDailyReset ?? previous.lastDailyReset,
    lastWeeklyReset: asc?.lastWeeklyReset ?? previous.lastWeeklyReset,
    events: asc?.events ?? previous.events,
  });

  useFitnessStore.setState({
    workouts,
    active,
    customExercises,
    routines,
    settings: asc?.settings ?? fitState.settings,
  });
}

/** Alinha o escopo das chaves locais com o UID do Firebase, quando logado. */
export async function setAuthScope(uid?: string | null): Promise<void> {
  await setGamificationAuthScope(uid);
}

/** Backup único compatível com `ascend-fit-backup` v3 e com `solo_legends_backup_*`. */
export function exportarBackupUnificado(jogador: JogadorState): string {
  if (jogador.ascendFit || hasAscendCoreData()) {
    applyJogadorToCore(jogador);
  }
  const gam = useGamificationStore.getState();
  const fit = useFitnessStore.getState();
  return JSON.stringify(
    {
      version: 3,
      kind: 'ascend-fit-backup',
      exportedAt: new Date().toISOString(),
      gamification: {
        stats: gam.stats,
        missions: gam.missions,
        achievements: gam.achievements.map(({ condition: _c, ...a }) => a),
        lastDailyReset: gam.lastDailyReset,
        lastWeeklyReset: gam.lastWeeklyReset,
        events: gam.events,
      },
      fitness: fit.exportFitness(),
      soloLegends: jogador,
    },
    null,
    2,
  );
}

/** Importa qualquer um dos dois formatos de backup e retorna o novo `JogadorState`. */
export function importarBackupUnificado(raw: string, base: JogadorState): { ok: boolean; message: string; state?: JogadorState } {
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return { ok: false, message: 'Arquivo de backup inválido.' };

    if ('gamification' in data && 'fitness' in data) {
      const resGam = useGamificationStore.getState().importState(data.gamification);
      if (!resGam.ok) return { ok: false, message: resGam.message };
      const resFit = useFitnessStore.getState().importFitness(data.fitness);
      if (!resFit.ok) return { ok: false, message: `Progresso restaurado, mas os treinos falharam: ${resFit.message}` };
      const next = adaptCoreToJogador(readAscendCore(), base);
      if (data.soloLegends && typeof data.soloLegends === 'object') {
        return {
          ok: true,
          message: 'Backup completo (Ascend Fit + Solo Legends) restaurado.',
          state: {
            ...next,
            ...data.soloLegends,
            // Preserva o progresso local-first recém-importado como fonte de verdade.
            nivel: next.nivel,
            xp: next.xp,
            sessoesHistorico: next.sessoesHistorico,
            sessaoAtiva: next.sessaoAtiva,
            rotinas: next.rotinas,
            catalogoExercicios: next.catalogoExercicios,
            ascendFit: readAscendCore(),
          },
        };
      }
      return { ok: true, message: 'Backup completo importado: progresso e treinos restaurados.', state: next };
    }

    if ('nivel' in data && 'xp' in data) {
      const next: JogadorState = { ...base, ...data, ascendFit: readAscendCore() } as JogadorState;
      applyJogadorToCore(next);
      return { ok: true, message: 'Backup do Solo Legends importado e sincronizado com o Ascend Fit.', state: next };
    }

    const legacy = useGamificationStore.getState().importState(data);
    if (!legacy.ok) return { ok: false, message: legacy.message };
    return {
      ok: true,
      message: 'Backup antigo importado: apenas o progresso de gamificação foi restaurado.',
      state: adaptCoreToJogador(readAscendCore(), base),
    };
  } catch {
    return { ok: false, message: 'Arquivo de backup inválido.' };
  }
}

/** Detecta um backup do formato antigo do repositório para exibir na UI de importação. */
export function isAscendFitBackup(data: unknown): boolean {
  return Boolean(data && typeof data === 'object' && 'gamification' in data && 'fitness' in data);
}

export function isSoloLegendsState(data: unknown): boolean {
  return Boolean(data && typeof data === 'object' && 'nivel' in data && 'xp' in data);
}

export function parseBackupText(text: string): unknown | null {
  return safeJson<unknown>(text);
}
