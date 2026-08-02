// ─── Progress Store ───────────────────────────────────────────────────────────
// Missions, achievements and lifetime statistics. Missions and achievements
// are seeded from the mock data modules; statistics accumulate from finished
// games recorded through `recordMatch`. Persists under
// `mahjong-solitaire:progress`.

import { create } from 'zustand';
import type {
  Achievement,
  GameMode,
  GameStatistics,
  MatchHistory,
  Mission,
  Reward,
} from '@/types';
import { createDefaultMissions } from '@/data/missions';
import { createDefaultAchievements } from '@/data/achievements';
import { loadData, saveData } from '@/engine/persistence';
import { usePlayerStore } from './playerStore';
import { useRewardStore } from './rewardStore';
import { useInventoryStore } from './inventoryStore';
import { useAdventureStore } from './adventureStore';
import { applyReward } from './applyReward';

const STORAGE_KEY = 'mahjong-solitaire:progress';

/**
 * Event types the mission system listens to. `recordMatch` and friends call
 * `updateMissionProgress(type, amount)` with these.
 */
export type MissionEventType =
  | 'pairs-matched'
  | 'boards-cleared'
  | 'single-game-score'
  | 'combo'
  | 'no-hint-win'
  | 'no-shuffle-win'
  | 'games-won'
  | 'level'
  | 'clear-dragon'
  | 'clear-temple-fast';

/** Which missions react to each event type (ids from `@/data/missions`). */
const MISSION_IDS_BY_EVENT: Record<string, string[]> = {
  'pairs-matched': ['daily-pair-collector', 'career-pairs-5000'],
  'boards-cleared': ['daily-board-clearer', 'weekly-clear-boards', 'career-clear-100'],
  'single-game-score': ['daily-score', 'event-summer-butterflies'],
  combo: ['daily-combo-chain', 'weekly-combo-8'],
  'no-hint-win': ['daily-no-hints', 'career-no-hints-10'],
  'no-shuffle-win': ['weekly-no-shuffle'],
  'games-won': ['career-wins-50'],
  level: ['career-level-10'],
  'clear-dragon': ['event-dragon-festival'],
  'clear-temple-fast': ['event-moonlight-festival'],
};

/** Events whose progress tracks a high-water mark instead of a running total. */
const MAX_PROGRESS_EVENTS = new Set<string>(['single-game-score', 'combo', 'level']);

const ALL_MODES: GameMode[] = [
  'classic',
  'quick-play',
  'daily-challenge',
  'time-attack',
  'zen',
  'limited-shuffle',
  'memory',
  'adventure',
];

export function createDefaultStatistics(): GameStatistics {
  const modeStats = Object.fromEntries(
    ALL_MODES.map((mode) => [mode, { played: 0, cleared: 0 }]),
  ) as GameStatistics['modeStats'];
  return {
    gamesPlayed: 0,
    gamesCleared: 0,
    completionRate: 0,
    totalPairsMatched: 0,
    averageCompletionTimeMs: 0,
    bestTimeMs: null,
    averageHintsUsed: 0,
    averageShufflesUsed: 0,
    highestCombo: 0,
    noHintWins: 0,
    noShuffleWins: 0,
    dailyChallengesCompleted: 0,
    favoriteLayout: null,
    scoreHistory: [],
    completionHistory: [],
    modeStats,
  };
}

/** Merges stored achievements onto a fresh catalog so new ones appear after updates. */
function mergeAchievements(
  catalog: Achievement[],
  stored: Achievement[] | undefined,
): Achievement[] {
  if (!Array.isArray(stored)) return catalog;
  return catalog.map((base) => {
    const saved = stored.find((s) => s.id === base.id);
    return saved ? { ...base, ...saved } : { ...base };
  });
}

interface StoredProgress {
  missions?: Mission[];
  achievements?: Achievement[];
  statistics?: GameStatistics;
  matchHistory?: MatchHistory[];
  perfectGames?: number;
  fastClears?: number;
}

export interface ProgressState {
  missions: Mission[];
  achievements: Achievement[];
  statistics: GameStatistics;
  matchHistory: MatchHistory[];
  /** Flawless clears (no hints, no shuffles) — internal achievement tracker. */
  perfectGames: number;
  /** Clears finished in under 3 minutes — internal achievement tracker. */
  fastClears: number;

  /** Increments (or, for high-water events, raises) progress of matching missions. */
  updateMissionProgress: (type: string, amount: number) => void;
  /** Claims a completed mission, applies its reward and returns it. */
  claimMission: (missionId: string) => Reward | null;
  /** Evaluates achievements, unlocks + rewards new ones, and returns them. */
  checkAchievements: () => Achievement[];
  /** Prepends a finished game to the match history. */
  addMatchHistory: (entry: MatchHistory) => void;
  /** Applies a finished game to statistics, missions and achievements. */
  recordMatch: (entry: MatchHistory) => void;
  /** Regenerates today's daily missions (fresh progress). */
  refreshDailyMissions: () => void;
  /** Regenerates this week's weekly missions (fresh progress). */
  refreshWeeklyMissions: () => void;
  loadProgress: () => void;
  saveProgress: () => void;
}

export const useProgressStore = create<ProgressState>()((set, get) => ({
  missions: createDefaultMissions(),
  achievements: createDefaultAchievements(),
  statistics: createDefaultStatistics(),
  matchHistory: [],
  perfectGames: 0,
  fastClears: 0,

  updateMissionProgress: (type, amount) => {
    const ids = MISSION_IDS_BY_EVENT[type];
    if (!ids || ids.length === 0 || amount <= 0) return;
    const useMax = MAX_PROGRESS_EVENTS.has(type);
    const missions = get().missions.map((mission) => {
      if (!ids.includes(mission.id) || mission.completed) return mission;
      const progress = useMax ? Math.max(mission.progress, amount) : mission.progress + amount;
      return { ...mission, progress, completed: progress >= mission.target };
    });
    set({ missions });
  },

  claimMission: (missionId) => {
    const mission = get().missions.find((m) => m.id === missionId);
    if (!mission || !mission.completed || mission.claimed) return null;
    set({ missions: get().missions.map((m) => (m.id === missionId ? { ...m, claimed: true } : m)) });
    get().saveProgress();
    // Apply the mission's full reward (coins, gems, xp, hint/shuffle tokens) exactly once.
    applyReward(mission.reward);
    return mission.reward;
  },

  checkAchievements: () => {
    const playerLevel = usePlayerStore.getState().player?.level ?? 1;
    const loginStreak = useRewardStore.getState().loginStreak;
    const regions = useAdventureStore.getState().regions;
    const tileSets = useInventoryStore.getState().tileSets;

    const current = get().achievements;
    let unlockedCount = current.filter((a) => a.unlocked).length;
    const context: AchievementContext = {
      statistics: get().statistics,
      loginStreak,
      perfectGames: get().perfectGames,
      fastClears: get().fastClears,
      completedRegions: regions.filter((r) => r.completed).length,
      bossClears: regions.reduce(
        (total, region) => total + region.levels.filter((l) => l.isBoss && l.completed).length,
        0,
      ),
      ownedTileSets: tileSets.filter((t) => t.purchased).length,
      matchHistory: get().matchHistory,
      unlockedCount,
    };

    const newlyUnlocked: Achievement[] = [];
    const achievements = current.map((achievement) => {
      if (achievement.unlocked) return achievement;
      const progress = Math.max(
        achievement.progress,
        achievementProgress(achievement.id, { ...context, unlockedCount }),
      );
      if (progress >= achievement.target) {
        const next: Achievement = { ...achievement, progress, unlocked: true, unlockedAt: Date.now() };
        newlyUnlocked.push(next);
        unlockedCount += 1;
        // Apply the achievement's full reward exactly once.
        applyReward(next.reward);
        return next;
      }
      return progress === achievement.progress ? achievement : { ...achievement, progress };
    });

    set({ achievements });
    // Career missions that track the player level are re-evaluated here.
    get().updateMissionProgress('level', playerLevel);
    get().saveProgress();
    return newlyUnlocked;
  },

  addMatchHistory: (entry) => {
    set({ matchHistory: [entry, ...get().matchHistory].slice(0, 200) });
    get().saveProgress();
  },

  recordMatch: (entry) => {
    const s = get().statistics;
    const gamesPlayed = s.gamesPlayed + 1;
    const gamesCleared = s.gamesCleared + (entry.cleared ? 1 : 0);

    const prevClears = s.completionHistory.filter((c) => c.cleared).length;
    const clears = prevClears + (entry.cleared ? 1 : 0);
    const averageCompletionTimeMs =
      clears === 0
        ? 0
        : Math.round((s.averageCompletionTimeMs * prevClears + (entry.cleared ? entry.timeMs : 0)) / clears);
    const averageHintsUsed =
      gamesPlayed === 0 ? 0 : Math.round((s.averageHintsUsed * (gamesPlayed - 1) + entry.hintsUsed) / gamesPlayed);
    const averageShufflesUsed =
      gamesPlayed === 0 ? 0 : Math.round((s.averageShufflesUsed * (gamesPlayed - 1) + entry.shufflesUsed) / gamesPlayed);

    const modeStats = {
      ...s.modeStats,
      [entry.mode]: {
        played: (s.modeStats[entry.mode]?.played ?? 0) + 1,
        cleared: (s.modeStats[entry.mode]?.cleared ?? 0) + (entry.cleared ? 1 : 0),
      },
    };

    // Most-played layout across history (including the new entry).
    const layoutCounts = new Map<string, number>();
    for (const h of get().matchHistory) {
      layoutCounts.set(h.layoutId, (layoutCounts.get(h.layoutId) ?? 0) + 1);
    }
    layoutCounts.set(entry.layoutId, (layoutCounts.get(entry.layoutId) ?? 0) + 1);
    let favoriteLayout: string | null = null;
    let favoriteCount = 0;
    for (const [layoutId, count] of layoutCounts) {
      if (count > favoriteCount) {
        favoriteLayout = layoutId;
        favoriteCount = count;
      }
    }

    const statistics: GameStatistics = {
      ...s,
      gamesPlayed,
      gamesCleared,
      completionRate: gamesPlayed > 0 ? Math.round((gamesCleared / gamesPlayed) * 1000) / 10 : 0,
      totalPairsMatched: s.totalPairsMatched + entry.pairsMatched,
      averageCompletionTimeMs,
      bestTimeMs:
        entry.cleared && (s.bestTimeMs === null || entry.timeMs < s.bestTimeMs)
          ? entry.timeMs
          : s.bestTimeMs,
      averageHintsUsed,
      averageShufflesUsed,
      highestCombo: Math.max(s.highestCombo, entry.highestCombo),
      noHintWins: s.noHintWins + (entry.cleared && entry.hintsUsed === 0 ? 1 : 0),
      noShuffleWins: s.noShuffleWins + (entry.cleared && entry.shufflesUsed === 0 ? 1 : 0),
      dailyChallengesCompleted:
        s.dailyChallengesCompleted + (entry.mode === 'daily-challenge' && entry.cleared ? 1 : 0),
      favoriteLayout,
      scoreHistory: [...s.scoreHistory, { date: entry.date, score: entry.score }].slice(-200),
      completionHistory: [...s.completionHistory, { date: entry.date, cleared: entry.cleared }].slice(-200),
      modeStats,
    };

    const perfectGames =
      get().perfectGames +
      (entry.cleared && entry.hintsUsed === 0 && entry.shufflesUsed === 0 ? 1 : 0);
    const fastClears = get().fastClears + (entry.cleared && entry.timeMs <= 180_000 ? 1 : 0);

    set({
      statistics,
      matchHistory: [entry, ...get().matchHistory].slice(0, 200),
      perfectGames,
      fastClears,
    });

    // Missions.
    get().updateMissionProgress('pairs-matched', entry.pairsMatched);
    get().updateMissionProgress('single-game-score', entry.score);
    get().updateMissionProgress('combo', entry.highestCombo);
    if (entry.cleared) {
      get().updateMissionProgress('boards-cleared', 1);
      get().updateMissionProgress('games-won', 1);
      if (entry.hintsUsed === 0) get().updateMissionProgress('no-hint-win', 1);
      if (entry.shufflesUsed === 0) get().updateMissionProgress('no-shuffle-win', 1);
      if (entry.layoutId === 'dragon') get().updateMissionProgress('clear-dragon', 1);
      if (entry.layoutId === 'temple' && entry.timeMs <= 300_000) {
        get().updateMissionProgress('clear-temple-fast', 1);
      }
    }

    get().checkAchievements();
    get().saveProgress();
  },

  refreshDailyMissions: () => {
    const dailies = createDefaultMissions()
      .filter((m) => m.category === 'daily')
      .map((m) => ({ ...m, progress: 0, completed: false, claimed: false }));
    set({ missions: [...dailies, ...get().missions.filter((m) => m.category !== 'daily')] });
    get().saveProgress();
  },

  refreshWeeklyMissions: () => {
    const weeklies = createDefaultMissions()
      .filter((m) => m.category === 'weekly')
      .map((m) => ({ ...m, progress: 0, completed: false, claimed: false }));
    set({ missions: [...weeklies, ...get().missions.filter((m) => m.category !== 'weekly')] });
    get().saveProgress();
  },

  loadProgress: () => {
    const stored = loadData<StoredProgress | null>(STORAGE_KEY, null);
    const now = Date.now();
    const defaults = createDefaultMissions();

    let missions: Mission[] = [];
    if (Array.isArray(stored?.missions)) {
      // Expired missions are dropped and regenerated below.
      missions = stored.missions.filter((m) => m.expiresAt === null || m.expiresAt >= now);
    }
    missions = [...defaults.filter((d) => !missions.some((m) => m.id === d.id)), ...missions];

    const achievements = mergeAchievements(createDefaultAchievements(), stored?.achievements);
    const statistics = stored?.statistics
      ? {
          ...createDefaultStatistics(),
          ...stored.statistics,
          modeStats: { ...createDefaultStatistics().modeStats, ...(stored.statistics.modeStats ?? {}) },
        }
      : createDefaultStatistics();

    set({
      missions,
      achievements,
      statistics,
      matchHistory: Array.isArray(stored?.matchHistory) ? stored.matchHistory : [],
      perfectGames: stored?.perfectGames ?? 0,
      fastClears: stored?.fastClears ?? 0,
    });
  },

  saveProgress: () => {
    const { missions, achievements, statistics, matchHistory, perfectGames, fastClears } = get();
    saveData<StoredProgress>(STORAGE_KEY, {
      missions,
      achievements,
      statistics,
      matchHistory,
      perfectGames,
      fastClears,
    });
  },
}));

// ─── Achievement progress derivation ─────────────────────────────────────────

interface AchievementContext {
  statistics: GameStatistics;
  loginStreak: number;
  perfectGames: number;
  fastClears: number;
  completedRegions: number;
  bossClears: number;
  ownedTileSets: number;
  matchHistory: MatchHistory[];
  unlockedCount: number;
}

/** Computes the current progress value for an achievement from live game data. */
function achievementProgress(achievementId: string, ctx: AchievementContext): number {
  const s = ctx.statistics;
  switch (achievementId) {
    case 'ach-first-board':
    case 'ach-ten-boards':
    case 'ach-clear-25':
    case 'ach-clear-100':
      return s.gamesCleared;
    case 'ach-pairs-1000':
    case 'ach-pairs-5000':
      return s.totalPairsMatched;
    case 'ach-combo-5':
    case 'ach-combo-10':
      return s.highestCombo;
    case 'ach-no-hints':
      return s.noHintWins;
    case 'ach-no-shuffle-5':
      return s.noShuffleWins;
    case 'ach-perfect-game':
      return ctx.perfectGames;
    case 'ach-speed-demon':
      return ctx.fastClears;
    case 'ach-daily-5':
      return s.dailyChallengesCompleted;
    case 'ach-streak-3':
    case 'ach-streak-7':
    case 'ach-streak-30':
      return ctx.loginStreak;
    case 'ach-score-50k':
      return s.scoreHistory.some((h) => h.score >= 50_000) ? 1 : 0;
    case 'ach-score-100k':
      return s.scoreHistory.some((h) => h.score >= 100_000) ? 1 : 0;
    case 'ach-turtle':
      return ctx.matchHistory.filter((m) => m.cleared && m.layoutId === 'turtle').length;
    case 'ach-adventure-region':
      return ctx.completedRegions;
    case 'ach-boss-slayer':
      return ctx.bossClears;
    case 'ach-tile-set-5':
      return ctx.ownedTileSets;
    case 'ach-legend':
      return ctx.unlockedCount;
    default:
      return 0;
  }
}

// Restore persisted progress on startup.
if (typeof window !== 'undefined') {
  useProgressStore.getState().loadProgress();
}
