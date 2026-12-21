import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { HunterStats, Mission, Achievement } from './types';
import { xpForNextLevel, calculateXP } from './constants';

interface GamificationState {
  stats: HunterStats;
  missions: Mission[];
  achievements: Achievement[];
  lastMissionReset: string | null;
  addXP: (amount: number, attribute?: keyof HunterStats) => void;
  completeWorkout: () => void;
  completeSet: () => void;
  recordPersonalRecord: () => void;
  checkAchievements: () => void;
  resetDailyMissions: () => void;
  resetWeeklyMissions: () => void;
}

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
  { id: 'level10', title: 'Despertar', description: 'Alcance o Nível 10', icon: '⚡', unlocked: false, condition: s => s.level >= 10 },
  { id: 'level30', title: 'Caminho do Herói', description: 'Alcance o Nível 30', icon: '🔥', unlocked: false, condition: s => s.level >= 30 },
  { id: 'level50', title: 'Mestre', description: 'Alcance o Nível 50', icon: '👑', unlocked: false, condition: s => s.level >= 50 },
  { id: 'level80', title: 'Lenda', description: 'Alcance o Rank S', icon: '🌟', unlocked: false, condition: s => s.level >= 80 },
];

function applyXP(stats: HunterStats, amount: number, attribute?: keyof HunterStats): HunterStats {
  let newXP = stats.xp + amount;
  let newLevel = stats.level;

  while (newXP >= xpForNextLevel(newLevel)) {
    newXP -= xpForNextLevel(newLevel);
    newLevel++;
  }

  const attrUpdate = attribute && typeof stats[attribute] === 'number'
    ? { [attribute]: (stats[attribute] as number) + 1 }
    : {};

  return {
    ...stats,
    xp: newXP,
    level: newLevel,
    totalXP: stats.totalXP + amount,
    ...attrUpdate,
  };
}

function unlockAchievements(achievements: Achievement[], stats: HunterStats): Achievement[] {
  const now = new Date().toISOString();
  return achievements.map(a => {
    const earned = a.condition(stats);
    return {
      ...a,
      unlocked: a.unlocked || earned,
      unlockedAt: a.unlockedAt ?? (earned ? now : undefined),
    };
  });
}

function progressMission(mission: Mission, amount = 1): { mission: Mission; reward: number } {
  if (mission.completed) return { mission, reward: 0 };
  const newProgress = Math.min(mission.progress + amount, mission.target);
  const completed = newProgress >= mission.target;
  return {
    mission: { ...mission, progress: newProgress, completed },
    reward: completed ? mission.rewardXP : 0,
  };
}

export const useGamificationStore = create<GamificationState>()(
  persist(
    (set, get) => ({
      stats: initialStats,
      missions: [...initialDailyMissions, ...initialWeeklyMissions],
      achievements: initialAchievements,
      lastMissionReset: null,

      addXP: (amount, attribute) => set(state => {
        const stats = applyXP(state.stats, amount, attribute);
        return { stats, achievements: unlockAchievements(state.achievements, stats) };
      }),

      completeWorkout: () => set(state => {
        let stats = { ...state.stats, totalWorkouts: state.stats.totalWorkouts + 1 };
        let totalReward = calculateXP.workout;
        const missions = state.missions.map(m => {
          if (m.id === 'workout_1' || m.id === 'week_5') {
            const { mission, reward } = progressMission(m, 1);
            totalReward += reward;
            return mission;
          }
          return m;
        });
        stats = applyXP(stats, totalReward, 'discipline');
        return { stats, missions, achievements: unlockAchievements(state.achievements, stats) };
      }),

      completeSet: () => set(state => {
        let stats = applyXP(state.stats, calculateXP.setCompleted);
        let totalReward = 0;
        const missions = state.missions.map(m => {
          if (m.id === 'sets_5') {
            const { mission, reward } = progressMission(m, 1);
            totalReward += reward;
            return mission;
          }
          return m;
        });
        if (totalReward > 0) stats = applyXP(stats, totalReward);
        return { stats, missions, achievements: unlockAchievements(state.achievements, stats) };
      }),

      recordPersonalRecord: () => set(state => {
        let stats = applyXP(state.stats, calculateXP.personalRecord, 'strength');
        let totalReward = 0;
        const missions = state.missions.map(m => {
          if (m.id === 'pr_1') {
            const { mission, reward } = progressMission(m, 1);
            totalReward += reward;
            return mission;
          }
          return m;
        });
        if (totalReward > 0) stats = applyXP(stats, totalReward);
        return { stats, missions, achievements: unlockAchievements(state.achievements, stats) };
      }),

      checkAchievements: () => set(state => ({
        achievements: unlockAchievements(state.achievements, state.stats),
      })),

      resetDailyMissions: () => set(state => ({
        missions: [
          ...initialDailyMissions.map(m => ({ ...m, progress: 0, completed: false })),
          ...state.missions.filter(m => m.type === 'weekly'),
        ],
        lastMissionReset: new Date().toISOString(),
      })),

      resetWeeklyMissions: () => set(state => ({
        missions: [
          ...state.missions.filter(m => m.type === 'daily'),
          ...initialWeeklyMissions.map(m => ({ ...m, progress: 0, completed: false })),
        ],
      })),
    }),
    {
      name: 'ascend-fit-gamification',
      version: 1,
      partialize: (state) => ({
        stats: state.stats,
        missions: state.missions.map(({ id, progress, completed }) => ({ id, progress, completed })),
        achievements: state.achievements.map(({ id, unlocked, unlockedAt }) => ({ id, unlocked, unlockedAt })),
        lastMissionReset: state.lastMissionReset,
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
        };
      },
    }
  )
);
