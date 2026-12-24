import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { HunterStats, Mission, Achievement, GameEvent } from './types';
import { xpForNextLevel, calculateXP, getRankForLevel } from './constants';
import { CURRENT_GUEST_KEY, getUserStorageKey, migrateGuestToUid, migrateLegacyStorage } from './storageKey';
import { setFitnessAuthScope } from '../fitness/store';

interface GamificationState {
  stats: HunterStats;
  missions: Mission[];
  achievements: Achievement[];
  lastDailyReset: string | null;
  lastWeeklyReset: string | null;
  events: GameEvent[];
  addXP: (amount: number, attribute?: keyof HunterStats) => void;
  completeWorkout: () => void;
  completeSet: () => void;
  recordPersonalRecord: () => void;
  completeSyncMission: () => void;
  checkResets: () => void;
  dismissEvent: (id: string) => void;
  importState: (data: unknown) => { ok: boolean; message: string };
  exportState: () => string;
}

let activeScopeUid: string | null = null;
const getActiveStorageKey = () => getUserStorageKey(activeScopeUid);

// Migra chave legada (sem escopo) -> guest, antes da hidratação do store
try { migrateLegacyStorage(activeScopeUid); } catch { /* noop */ }

const scopedStorage = {
  getItem: (_name: string) => {
    try { return localStorage.getItem(getActiveStorageKey()); } catch { return null; }
  },
  setItem: (_name: string, value: string) => {
    try { localStorage.setItem(getActiveStorageKey(), value); } catch { /* noop */ }
  },
  removeItem: (_name: string) => {
    try { localStorage.removeItem(getActiveStorageKey()); } catch { /* noop */ }
  },
};

const todayKey = () => new Date().toISOString().slice(0, 10);
const weekKey = (d = new Date()) => {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-W${weekNo}`;
};
const yesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
};
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const initialStats: HunterStats = {
  level: 1,
  xp: 0,
  totalXP: 0,
  strength: 10,
  endurance: 10,
  speed: 10,
  discipline: 10,
  vitality: 10,
  totalWorkouts: 0,
  streak: 0,
  bestStreak: 0,
  lastWorkoutDate: null,
};

const initialDailyMissions: Mission[] = [
  { id: 'workout_1', title: 'Treine Hoje', description: 'Conclua 1 treino', type: 'daily', target: 1, progress: 0, rewardXP: 50, completed: false },
  { id: 'sets_5', title: 'Consistência', description: 'Conclua 5 séries', type: 'daily', target: 5, progress: 0, rewardXP: 30, completed: false },
  { id: 'sync', title: 'Sincronizar Ficha', description: 'Atualize sua ficha da academia', type: 'daily', target: 1, progress: 0, rewardXP: 20, completed: false },
];

const initialWeeklyMissions: Mission[] = [
  { id: 'week_5', title: 'Semana Produtiva', description: 'Treine 5 vezes na semana', type: 'weekly', target: 5, progress: 0, rewardXP: 200, completed: false },
  { id: 'pr_1', title: 'Quebre Recordes', description: 'Alcance 1 recorde pessoal', type: 'weekly', target: 1, progress: 0, rewardXP: 150, completed: false },
];

const initialAchievements: Achievement[] = [
  { id: 'first', title: 'Primeiro Passo', description: 'Conclua seu primeiro treino', icon: '🏅', unlocked: false, condition: s => s.totalWorkouts >= 1 },
  { id: 'ten', title: 'Firmeza', description: 'Conclua 10 treinos', icon: '💪', unlocked: false, condition: s => s.totalWorkouts >= 10 },
  { id: 'streak7', title: 'Em Chamas', description: 'Mantenha 7 dias de sequência', icon: '🔥', unlocked: false, condition: s => s.bestStreak >= 7 },
  { id: 'level10', title: 'Despertar', description: 'Alcance o Nível 10', icon: '⚡', unlocked: false, condition: s => s.level >= 10 },
  { id: 'level30', title: 'Caminho do Herói', description: 'Alcance o Nível 30', icon: '🛡️', unlocked: false, condition: s => s.level >= 30 },
  { id: 'level50', title: 'Mestre', description: 'Alcance o Nível 50', icon: '👑', unlocked: false, condition: s => s.level >= 50 },
  { id: 'level80', title: 'Lenda', description: 'Alcance o Rank S', icon: '🌟', unlocked: false, condition: s => s.level >= 80 },
];

function pushEvent(events: GameEvent[], type: GameEvent['type'], message: string): GameEvent[] {
  return [{ id: uid(), type, message, createdAt: new Date().toISOString() }, ...events].slice(0, 6);
}

function applyXP(stats: HunterStats, amount: number, attribute?: keyof HunterStats): { stats: HunterStats; leveledUp: boolean } {
  let newXP = stats.xp + amount;
  let newLevel = stats.level;
  let leveledUp = false;
  while (newXP >= xpForNextLevel(newLevel)) {
    newXP -= xpForNextLevel(newLevel);
    newLevel++;
    leveledUp = true;
  }
  const attrUpdate = attribute && typeof stats[attribute] === 'number'
    ? { [attribute]: (stats[attribute] as number) + 1 }
    : {};
  return {
    stats: { ...stats, xp: newXP, level: newLevel, totalXP: stats.totalXP + amount, ...attrUpdate },
    leveledUp,
  };
}

function unlockAchievements(achievements: Achievement[], stats: HunterStats, events: GameEvent[]): { achievements: Achievement[]; events: GameEvent[] } {
  const now = new Date().toISOString();
  let nextEvents = events;
  const next = achievements.map(a => {
    const earned = a.condition(stats);
    if (!a.unlocked && earned) {
      nextEvents = pushEvent(nextEvents, 'achievement', `Conquista desbloqueada: ${a.icon} ${a.title}`);
    }
    return { ...a, unlocked: a.unlocked || earned, unlockedAt: a.unlockedAt ?? (earned ? now : undefined) };
  });
  return { achievements: next, events: nextEvents };
}

function progressMission(mission: Mission, amount = 1): { mission: Mission; reward: number; justCompleted: boolean } {
  if (mission.completed) return { mission, reward: 0, justCompleted: false };
  const newProgress = Math.min(mission.progress + amount, mission.target);
  const completed = newProgress >= mission.target;
  return { mission: { ...mission, progress: newProgress, completed }, reward: completed ? mission.rewardXP : 0, justCompleted: completed };
}

function applyMissionProgress(state: Pick<GamificationState, 'missions' | 'stats' | 'achievements' | 'events'>, ids: string[], amount = 1) {
  let totalReward = 0;
  let events = state.events;
  const missions = state.missions.map(m => {
    if (!ids.includes(m.id)) return m;
    const { mission, reward, justCompleted } = progressMission(m, amount);
    totalReward += reward;
    if (justCompleted) events = pushEvent(events, 'mission', `Missão concluída: ${mission.title} (+${mission.rewardXP} XP)`);
    return mission;
  });
  let stats = state.stats;
  if (totalReward > 0) {
    const res = applyXP(stats, totalReward);
    stats = res.stats;
    events = pushEvent(events, 'xp', `+${totalReward} XP de missão`);
    if (res.leveledUp) events = pushEvent(events, 'level', `Você subiu para o nível ${stats.level}! (${getRankForLevel(stats.level).title})`);
  }
  const unlocked = unlockAchievements(state.achievements, stats, events);
  return { missions, stats, achievements: unlocked.achievements, events: unlocked.events };
}

function updateStreak(stats: HunterStats): { stats: HunterStats; gained: boolean } {
  const today = todayKey();
  if (stats.lastWorkoutDate === today) return { stats, gained: false };
  const streak = stats.lastWorkoutDate === yesterdayKey() ? stats.streak + 1 : 1;
  const bestStreak = Math.max(stats.bestStreak, streak);
  return { stats: { ...stats, streak, bestStreak, lastWorkoutDate: today }, gained: true };
}

function withAutoResets(state: GamificationState): Partial<GamificationState> {
  const today = todayKey();
  const week = weekKey();
  let missions = state.missions;
  let lastDailyReset = state.lastDailyReset;
  let lastWeeklyReset = state.lastWeeklyReset;
  let changed = false;
  if (lastDailyReset !== today) {
    missions = [
      ...initialDailyMissions.map(m => ({ ...m })),
      ...missions.filter(m => m.type === 'weekly'),
    ];
    lastDailyReset = today;
    changed = true;
  }
  if (lastWeeklyReset !== week) {
    missions = [
      ...missions.filter(m => m.type === 'daily'),
      ...initialWeeklyMissions.map(m => ({ ...m })),
    ];
    lastWeeklyReset = week;
    changed = true;
  }
  // reset streak display if missed a day (keep bestStreak)
  let stats = state.stats;
  if (stats.lastWorkoutDate && stats.lastWorkoutDate !== today && stats.lastWorkoutDate !== yesterdayKey() && stats.streak !== 0) {
    stats = { ...stats, streak: 0 };
    changed = true;
  }
  if (!changed) return {};
  return { missions, lastDailyReset, lastWeeklyReset, stats };
}

export const useGamificationStore = create<GamificationState>()(
  persist(
    (set, get) => ({
      stats: initialStats,
      missions: [...initialDailyMissions, ...initialWeeklyMissions],
      achievements: initialAchievements,
      lastDailyReset: todayKey(),
      lastWeeklyReset: weekKey(),
      events: [],

      checkResets: () => set(state => withAutoResets(state as GamificationState)),

      addXP: (amount, attribute) => set(state => {
        const base = { ...state, ...withAutoResets(state as GamificationState) } as GamificationState;
        const res = applyXP(base.stats, amount, attribute);
        let events = pushEvent(base.events, 'xp', `+${amount} XP`);
        if (res.leveledUp) events = pushEvent(events, 'level', `Você subiu para o nível ${res.stats.level}! (${getRankForLevel(res.stats.level).title})`);
        const unlocked = unlockAchievements(base.achievements, res.stats, events);
        return { ...base, stats: res.stats, achievements: unlocked.achievements, events: unlocked.events };
      }),

      completeWorkout: () => set(state => {
        const base = { ...state, ...withAutoResets(state as GamificationState) } as GamificationState;
        const streakRes = updateStreak(base.stats);
        let stats = { ...streakRes.stats, totalWorkouts: streakRes.stats.totalWorkouts + 1 };
        let events = base.events;
        const xpRes = applyXP(stats, calculateXP.workout + (streakRes.gained ? calculateXP.streakDay : 0), 'discipline');
        stats = xpRes.stats;
        events = pushEvent(events, 'xp', `Treino concluído: +${calculateXP.workout} XP${streakRes.gained ? ` (+${calculateXP.streakDay} XP de sequência)` : ''}`);
        if (xpRes.leveledUp) events = pushEvent(events, 'level', `Você subiu para o nível ${stats.level}! (${getRankForLevel(stats.level).title})`);
        const progressed = applyMissionProgress({ missions: base.missions, stats, achievements: base.achievements, events }, ['workout_1', 'week_5'], 1);
        return { ...base, ...progressed };
      }),

      completeSet: () => set(state => {
        const base = { ...state, ...withAutoResets(state as GamificationState) } as GamificationState;
        const res = applyXP(base.stats, calculateXP.setCompleted);
        let events = pushEvent(base.events, 'xp', `Série concluída: +${calculateXP.setCompleted} XP`);
        if (res.leveledUp) events = pushEvent(events, 'level', `Você subiu para o nível ${res.stats.level}! (${getRankForLevel(res.stats.level).title})`);
        const progressed = applyMissionProgress({ missions: base.missions, stats: res.stats, achievements: base.achievements, events }, ['sets_5'], 1);
        return { ...base, ...progressed };
      }),

      recordPersonalRecord: () => set(state => {
        const base = { ...state, ...withAutoResets(state as GamificationState) } as GamificationState;
        const res = applyXP(base.stats, calculateXP.personalRecord, 'strength');
        let events = pushEvent(base.events, 'xp', `Recorde pessoal! +${calculateXP.personalRecord} XP`);
        if (res.leveledUp) events = pushEvent(events, 'level', `Você subiu para o nível ${res.stats.level}! (${getRankForLevel(res.stats.level).title})`);
        const progressed = applyMissionProgress({ missions: base.missions, stats: res.stats, achievements: base.achievements, events }, ['pr_1'], 1);
        return { ...base, ...progressed };
      }),

      completeSyncMission: () => set(state => {
        const base = { ...state, ...withAutoResets(state as GamificationState) } as GamificationState;
        const res = applyXP(base.stats, calculateXP.sync);
        let events = pushEvent(base.events, 'info', `Ficha sincronizada (+${calculateXP.sync} XP)`);
        if (res.leveledUp) events = pushEvent(events, 'level', `Você subiu para o nível ${res.stats.level}! (${getRankForLevel(res.stats.level).title})`);
        const progressed = applyMissionProgress({ missions: base.missions, stats: res.stats, achievements: base.achievements, events }, ['sync'], 1);
        return { ...base, ...progressed };
      }),

      dismissEvent: (id) => set(state => ({ events: state.events.filter(e => e.id !== id) })),

      exportState: () => {
        const s = get();
        return JSON.stringify({
          version: 2,
          exportedAt: new Date().toISOString(),
          stats: s.stats,
          missions: s.missions.map(({ id, progress, completed, type }) => ({ id, progress, completed, type })),
          achievements: s.achievements.map(({ id, unlocked, unlockedAt }) => ({ id, unlocked, unlockedAt })),
          lastDailyReset: s.lastDailyReset,
          lastWeeklyReset: s.lastWeeklyReset,
        }, null, 2);
      },

      importState: (data: unknown) => {
        try {
          const p = data as any;
          if (!p || typeof p !== 'object' || !p.stats) return { ok: false, message: 'Arquivo inválido.' };
          set(state => {
            const base = { ...state, ...withAutoResets(state as GamificationState) } as GamificationState;
            const stats = { ...initialStats, ...p.stats };
            const missions = base.missions.map(m => {
              const saved = (p.missions as any[] | undefined)?.find((x: any) => x.id === m.id);
              return saved ? { ...m, progress: Number(saved.progress) || 0, completed: !!saved.completed } : m;
            });
            const achievements = base.achievements.map(a => {
              const saved = (p.achievements as any[] | undefined)?.find((x: any) => x.id === a.id);
              return saved ? { ...a, unlocked: !!saved.unlocked, unlockedAt: saved.unlockedAt ?? a.unlockedAt } : a;
            });
            const unlocked = unlockAchievements(achievements, stats, pushEvent(base.events, 'info', 'Backup importado com sucesso.'));
            return { ...base, stats, missions, achievements: unlocked.achievements, events: unlocked.events, lastDailyReset: p.lastDailyReset ?? base.lastDailyReset, lastWeeklyReset: p.lastWeeklyReset ?? base.lastWeeklyReset };
          });
          return { ok: true, message: 'Backup importado com sucesso.' };
        } catch {
          return { ok: false, message: 'Não foi possível importar o backup.' };
        }
      },
    }),
    {
      name: CURRENT_GUEST_KEY,
      version: 2,
      storage: createJSONStorage(() => scopedStorage),
      partialize: (state) => ({
        stats: state.stats,
        missions: state.missions.map(({ id, progress, completed }) => ({ id, progress, completed })),
        achievements: state.achievements.map(({ id, unlocked, unlockedAt }) => ({ id, unlocked, unlockedAt })),
        lastDailyReset: state.lastDailyReset,
        lastWeeklyReset: state.lastWeeklyReset,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<GamificationState> | undefined;
        if (!p) return current;
        const missions = current.missions.map(m => {
          const saved = (p.missions as any[] | undefined)?.find((x: any) => x.id === m.id);
          return saved ? { ...m, progress: saved.progress ?? m.progress, completed: saved.completed ?? m.completed } : m;
        });
        const achievements = current.achievements.map(a => {
          const saved = (p.achievements as any[] | undefined)?.find((x: any) => x.id === a.id);
          return saved ? { ...a, unlocked: saved.unlocked ?? a.unlocked, unlockedAt: saved.unlockedAt ?? a.unlockedAt } : a;
        });
        return {
          ...current,
          ...p,
          missions,
          achievements,
          stats: { ...current.stats, ...(p.stats ?? {}) },
          lastDailyReset: (p as any).lastDailyReset ?? current.lastDailyReset,
          lastWeeklyReset: (p as any).lastWeeklyReset ?? current.lastWeeklyReset,
        };
      },
    }
  )
);

/** Troca o escopo de persistência (guest -> uid) e reidrata o estado. Use ao autenticar/deslogar. */
export async function setAuthScope(uid?: string | null) {
  const nextUid = uid ?? null;
  try { migrateLegacyStorage(nextUid); } catch { /* noop */ }
  if (nextUid) {
    try { migrateGuestToUid(nextUid); } catch { /* noop */ }
  }
  activeScopeUid = nextUid;
  try {
    const key = getUserStorageKey(nextUid);
    const raw = localStorage.getItem(key);
    if (raw) {
      await useGamificationStore.persist.rehydrate();
    } else {
      // sem dados no escopo destino: mantém estado atual em memória e persiste no novo escopo
      useGamificationStore.persist.setOptions({ name: key });
      useGamificationStore.setState((s) => ({ ...s }));
    }
  } catch {
    // noop
  }
  try { await setFitnessAuthScope(nextUid); } catch { /* noop */ }
}
