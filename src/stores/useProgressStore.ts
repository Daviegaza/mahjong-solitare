// ─── Progress Store ─────────────────────────────────────────────────────────
// Missions, achievements, game statistics and match history. After each game
// `recordGameResult` updates the statistics, refreshes mission progress,
// evaluates achievements (auto-granting their rewards on unlock), and keeps
// the player profile counters in sync.

import { create } from 'zustand';
import { XP } from '@/constants';
import { createDefaultAchievements } from '@/data/achievements';
import { createDefaultMissions } from '@/data/missions';
import { loadData, saveData } from '@/engine/persistence';
import type {
  Achievement,
  GameMode,
  GameStatistics,
  MatchHistory,
  Mission,
  Reward,
} from '@/types';
import { toDateKey } from '@/utils/format';
import { applyReward } from './applyReward';
import { useInventoryStore } from './useInventoryStore';
import { usePlayerStore } from './playerStore';

const PROGRESS_KEY = 'mahjong-solitaire:progress';
const MAX_HISTORY = 100;
const MAX_SCORE_HISTORY = 30;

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

function defaultModeStats(): Record<GameMode, { played: number; cleared: number }> {
  return Object.fromEntries(
    ALL_MODES.map((mode) => [mode, { played: 0, cleared: 0 }]),
  ) as Record<GameMode, { played: number; cleared: number }>;
}

export function createDefaultStatistics(): GameStatistics {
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
    modeStats: defaultModeStats(),
  };
}

interface ProgressSave {
  missions: Mission[];
  achievements: Achievement[];
  statistics: GameStatistics;
  matchHistory: MatchHistory[];
  perfectGames: number;
  totalClearedTimeMs: number;
}

const defaultSave: ProgressSave = {
  missions: createDefaultMissions(),
  achievements: createDefaultAchievements(),
  statistics: createDefaultStatistics(),
  matchHistory: [],
  perfectGames: 0,
  totalClearedTimeMs: 0,
};

const initialSave =
  typeof window === 'undefined' ? defaultSave : loadData<ProgressSave>(PROGRESS_KEY, defaultSave);

/** Everything a finished game reports to the progress system. */
export interface GameResultInput {
  mode: GameMode;
  layoutId: string;
  layoutName: string;
  score: number;
  timeMs: number;
  cleared: boolean;
  pairsMatched: number;
  highestCombo: number;
  hintsUsed: number;
  shufflesUsed: number;
  undosUsed: number;
  /** Regions completed so far (adventure mode), for achievements. */
  adventureRegionsCompleted?: number;
  /** Boss levels cleared so far (adventure mode), for achievements. */
  bossLevelsCleared?: number;
}

/** Missions that were completed (but unclaimed) and achievements unlocked by a game. */
export interface GameProgressResult {
  completedMissions: Mission[];
  unlockedAchievements: Achievement[];
}

/** Advances one mission's progress after a game. */
function advanceMission(
  mission: Mission,
  result: GameResultInput,
  playerLevel: number,
): Mission {
  let progress = mission.progress;
  switch (mission.id) {
    case 'daily-pair-collector':
    case 'career-pairs-5000':
      progress += result.pairsMatched;
      break;
    case 'daily-board-clearer':
    case 'weekly-clear-boards':
    case 'career-clear-100':
    case 'career-wins-50':
      if (result.cleared) progress += 1;
      break;
    case 'daily-no-hints':
    case 'career-no-hints-10':
      if (result.cleared && result.hintsUsed === 0) progress += 1;
      break;
    case 'daily-score':
      progress = Math.min(mission.target, Math.max(progress, result.score));
      break;
    case 'daily-combo-chain':
    case 'weekly-combo-8':
      progress = Math.min(mission.target, Math.max(progress, result.highestCombo));
      break;
    case 'weekly-score-total':
      progress += result.score;
      break;
    case 'weekly-no-shuffle':
      if (result.cleared && result.shufflesUsed === 0) progress += 1;
      break;
    case 'career-level-10':
      progress = Math.min(mission.target, Math.max(progress, playerLevel));
      break;
    case 'event-dragon-festival':
      if (result.cleared && result.layoutId === 'dragon') progress += 1;
      break;
    case 'event-moonlight-festival':
      if (result.cleared && result.layoutId === 'temple' && result.timeMs <= 300_000) {
        progress = Math.max(progress, 1);
      }
      break;
    case 'event-summer-butterflies':
      if (result.cleared && result.layoutId === 'butterfly') {
        progress = Math.min(mission.target, Math.max(progress, result.score));
      }
      break;
    default:
      break;
  }
  return {
    ...mission,
    progress: Math.min(mission.target, Math.max(0, progress)),
    completed: mission.completed || progress >= mission.target,
  };
}

/** Derives an achievement's current progress from the live statistics. */
function achievementProgress(
  achievement: Achievement,
  statistics: GameStatistics,
  history: MatchHistory[],
  perfectGames: number,
  playerLevel: number,
  dailyStreak: number,
  adventureRegionsCompleted: number,
  bossLevelsCleared: number,
  ownedTileSets: number,
): number {
  const maxHistoryScore = history.reduce((max, entry) => Math.max(max, entry.score), 0);
  switch (achievement.id) {
    case 'ach-first-board':
    case 'ach-ten-boards':
    case 'ach-clear-25':
    case 'ach-clear-100':
      return statistics.gamesCleared;
    case 'ach-no-hints':
      return statistics.noHintWins;
    case 'ach-streak-3':
    case 'ach-streak-7':
    case 'ach-streak-30':
    case 'ach-daily-5':
      return statistics.dailyChallengesCompleted;
    case 'ach-combo-5':
    case 'ach-combo-10':
      return statistics.highestCombo;
    case 'ach-turtle':
      return history.some((entry) => entry.cleared && entry.layoutId === 'turtle') ? 1 : 0;
    case 'ach-speed-demon':
      return history.some((entry) => entry.cleared && entry.timeMs > 0 && entry.timeMs <= 180_000)
        ? 1
        : 0;
    case 'ach-pairs-1000':
    case 'ach-pairs-5000':
      return statistics.totalPairsMatched;
    case 'ach-no-shuffle-5':
      return statistics.noShuffleWins;
    case 'ach-perfect-game':
      return perfectGames;
    case 'ach-score-50k':
      return maxHistoryScore >= 50_000 ? 1 : 0;
    case 'ach-score-100k':
      return maxHistoryScore >= 100_000 ? 1 : 0;
    case 'ach-adventure-region':
      return adventureRegionsCompleted;
    case 'ach-boss-slayer':
      return bossLevelsCleared;
    case 'ach-tile-set-5':
      return ownedTileSets;
    case 'ach-legend':
      return achievement.unlocked ? achievement.target : 0;
    default:
      return achievement.progress;
  }
}

interface ProgressState {
  missions: Mission[];
  achievements: Achievement[];
  statistics: GameStatistics;
  matchHistory: MatchHistory[];
  perfectGames: number;
  /** Accumulated completion time of cleared games (for the average). */
  totalClearedTimeMs: number;

  /** Records a finished game: statistics, history, missions, achievements, player counters. */
  recordGameResult: (result: GameResultInput) => GameProgressResult;
  /** Claims the reward of a completed mission. Returns null when not claimable. */
  claimMissionReward: (missionId: string) => Reward | null;
  /** Resets expired daily / weekly missions to a fresh state. */
  refreshExpiredMissions: () => void;
  /** Resets all progress (statistics, history, missions, achievements). */
  resetProgress: () => void;
}

export const useProgressStore = create<ProgressState>()((set, get) => {
  /** Persists the mutable progress payload. */
  function persist(next: ProgressSave): void {
    saveData(PROGRESS_KEY, next);
  }

  return {
    missions: initialSave.missions,
    achievements: initialSave.achievements,
    statistics: initialSave.statistics,
    matchHistory: initialSave.matchHistory,
    perfectGames: initialSave.perfectGames,
    totalClearedTimeMs: initialSave.totalClearedTimeMs,

    recordGameResult: (result) => {
      const { missions, achievements, statistics, matchHistory, perfectGames } = get();
      const player = usePlayerStore.getState().player;
      const playerLevel = player?.level ?? 1;
      const date = toDateKey(new Date());

      // ─── Statistics ──────────────────────────────────────
      const modeStat = statistics.modeStats[result.mode] ?? { played: 0, cleared: 0 };
      const gamesPlayed = statistics.gamesPlayed + 1;
      const gamesCleared = statistics.gamesCleared + (result.cleared ? 1 : 0);
      const totalPairsMatched = statistics.totalPairsMatched + result.pairsMatched;
      const noHintWins =
        statistics.noHintWins + (result.cleared && result.hintsUsed === 0 ? 1 : 0);
      const noShuffleWins =
        statistics.noShuffleWins + (result.cleared && result.shufflesUsed === 0 ? 1 : 0);
      const isPerfect = result.cleared && result.hintsUsed === 0 && result.shufflesUsed === 0 && result.undosUsed === 0;
      const nextPerfectGames = perfectGames + (isPerfect ? 1 : 0);

      const entry: MatchHistory = {
        date,
        mode: result.mode,
        layoutId: result.layoutId,
        layoutName: result.layoutName,
        score: result.score,
        timeMs: result.timeMs,
        cleared: result.cleared,
        pairsMatched: result.pairsMatched,
        highestCombo: result.highestCombo,
        hintsUsed: result.hintsUsed,
        shufflesUsed: result.shufflesUsed,
      };
      const history = [entry, ...matchHistory].slice(0, MAX_HISTORY);

      const clearedCount = history.filter((e) => e.cleared).length;
      const totalClearedTimeMs =
        get().totalClearedTimeMs + (result.cleared ? result.timeMs : 0);
      const layoutCounts = new Map<string, number>();
      for (const e of history) {
        layoutCounts.set(e.layoutId, (layoutCounts.get(e.layoutId) ?? 0) + 1);
      }
      let favoriteLayout: string | null = null;
      let favoriteCount = 0;
      for (const [layoutId, count] of layoutCounts) {
        if (count > favoriteCount) {
          favoriteLayout = layoutId;
          favoriteCount = count;
        }
      }

      const statisticsNext: GameStatistics = {
        ...statistics,
        gamesPlayed,
        gamesCleared,
        completionRate: Math.round((gamesCleared / gamesPlayed) * 100),
        totalPairsMatched,
        averageCompletionTimeMs:
          clearedCount > 0 ? Math.round(totalClearedTimeMs / clearedCount) : 0,
        bestTimeMs:
          result.cleared
            ? statistics.bestTimeMs === null
              ? result.timeMs
              : Math.min(statistics.bestTimeMs, result.timeMs)
            : statistics.bestTimeMs,
        averageHintsUsed:
          Math.round(
            ((statistics.averageHintsUsed * statistics.gamesPlayed) + result.hintsUsed) /
              gamesPlayed,
          ),
        averageShufflesUsed:
          Math.round(
            ((statistics.averageShufflesUsed * statistics.gamesPlayed) + result.shufflesUsed) /
              gamesPlayed,
          ),
        highestCombo: Math.max(statistics.highestCombo, result.highestCombo),
        noHintWins,
        noShuffleWins,
        dailyChallengesCompleted:
          statistics.dailyChallengesCompleted +
          (result.mode === 'daily-challenge' && result.cleared ? 1 : 0),
        favoriteLayout,
        scoreHistory: [...statistics.scoreHistory, { date, score: result.score }].slice(
          -MAX_SCORE_HISTORY,
        ),
        completionHistory: [...statistics.completionHistory, { date, cleared: result.cleared }].slice(
          -MAX_SCORE_HISTORY,
        ),
        modeStats: {
          ...statistics.modeStats,
          [result.mode]: {
            played: modeStat.played + 1,
            cleared: modeStat.cleared + (result.cleared ? 1 : 0),
          },
        },
      };

      // ─── Player profile ──────────────────────────────────
      const current = usePlayerStore.getState().player;
      if (current) {
        usePlayerStore.getState().updatePlayer({
          boardsPlayed: current.boardsPlayed + 1,
          boardsCleared: current.boardsCleared + (result.cleared ? 1 : 0),
          totalPairsMatched: current.totalPairsMatched + result.pairsMatched,
          bestTime:
            result.cleared
              ? current.bestTime === null
                ? result.timeMs
                : Math.min(current.bestTime, result.timeMs)
              : current.bestTime,
          highestScore: Math.max(current.highestScore, result.score),
          highestCombo: Math.max(current.highestCombo, result.highestCombo),
          favoriteLayout,
          lastPlayedAt: Date.now(),
        });
      }

      // ─── Missions ────────────────────────────────────────
      const missionsNext = missions.map((mission) => advanceMission(mission, result, playerLevel));
      const completedMissions = missionsNext.filter(
        (mission) => mission.completed && !mission.claimed,
      );

      // ─── Achievements ────────────────────────────────────
      const ownedTileSets = useInventoryStore.getState().tileSets.filter((t) => t.purchased).length;
      const unlocked: Achievement[] = [];
      const achievementsNext = achievements.map((achievement) => {
        const progress = achievementProgress(
          achievement,
          statisticsNext,
          history,
          nextPerfectGames,
          playerLevel,
          current?.currentStreak ?? 0,
          result.adventureRegionsCompleted ?? 0,
          result.bossLevelsCleared ?? 0,
          ownedTileSets,
        );
        if (!achievement.unlocked && progress >= achievement.target) {
          const unlockedAchievement = {
            ...achievement,
            progress,
            unlocked: true,
            unlockedAt: Date.now(),
          };
          unlocked.push(unlockedAchievement);
          applyReward(unlockedAchievement.reward);
          return unlockedAchievement;
        }
        return { ...achievement, progress };
      });

      // ─── XP for playing ──────────────────────────────────
      applyReward({ xp: XP.PER_GAME + (result.cleared ? XP.PER_CLEAR : 0) });

      const nextSave: ProgressSave = {
        missions: missionsNext,
        achievements: achievementsNext,
        statistics: statisticsNext,
        matchHistory: history,
        perfectGames: nextPerfectGames,
        totalClearedTimeMs,
      };
      persist(nextSave);
      set({
        missions: missionsNext,
        achievements: achievementsNext,
        statistics: statisticsNext,
        matchHistory: history,
        perfectGames: nextPerfectGames,
        totalClearedTimeMs,
      });

      return { completedMissions, unlockedAchievements: unlocked };
    },

    claimMissionReward: (missionId) => {
      const { missions } = get();
      const mission = missions.find((candidate) => candidate.id === missionId);
      if (!mission || !mission.completed || mission.claimed) return null;

      applyReward(mission.reward);
      const next = missions.map((candidate) =>
        candidate.id === missionId ? { ...candidate, claimed: true } : candidate,
      );
      const state = get();
      saveData(PROGRESS_KEY, {
        missions: next,
        achievements: state.achievements,
        statistics: state.statistics,
        matchHistory: state.matchHistory,
        perfectGames: state.perfectGames,
        totalClearedTimeMs: state.totalClearedTimeMs,
      });
      set({ missions: next });
      return mission.reward;
    },

    refreshExpiredMissions: () => {
      const { missions } = get();
      const now = Date.now();
      const fresh = createDefaultMissions();
      const next = missions.map((mission) => {
        if (mission.expiresAt !== null && mission.expiresAt < now) {
          return fresh.find((candidate) => candidate.id === mission.id) ?? mission;
        }
        return mission;
      });
      const state = get();
      saveData(PROGRESS_KEY, {
        missions: next,
        achievements: state.achievements,
        statistics: state.statistics,
        matchHistory: state.matchHistory,
        perfectGames: state.perfectGames,
        totalClearedTimeMs: state.totalClearedTimeMs,
      });
      set({ missions: next });
    },

    resetProgress: () => {
      const nextSave = defaultSave;
      persist(nextSave);
      set({
        missions: nextSave.missions,
        achievements: nextSave.achievements,
        statistics: nextSave.statistics,
        matchHistory: nextSave.matchHistory,
        perfectGames: nextSave.perfectGames,
        totalClearedTimeMs: nextSave.totalClearedTimeMs,
      });
    },
  };
});
