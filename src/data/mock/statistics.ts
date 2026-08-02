// ─── Mock Statistics & Match History ────────────────────────────────────────
// Placeholder statistics used by the profile and statistics pages until the
// game flow records finished sessions into a persisted history store. The
// player profile itself is live (see `@/stores/playerStore`); only the
// session-level aggregates below are mocked.

import type { GameMode, GameStatistics, MatchHistory } from '@/types';
import { getLayoutMeta } from '@/data/layouts';

/** Local `YYYY-MM-DD` date key `days` days before today. */
function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Display name for a layout id, falling back to the id itself. */
function layoutName(layoutId: string): string {
  return getLayoutMeta(layoutId).name;
}

/**
 * Recent finished games, newest first. Once finished sessions are persisted,
 * this module should be replaced by a store backed by `SaveData.matchHistory`.
 */
export const mockMatchHistory: MatchHistory[] = [
  {
    date: daysAgo(1),
    mode: 'classic',
    layoutId: 'classic-stack',
    layoutName: layoutName('classic-stack'),
    score: 18450,
    timeMs: 298000,
    cleared: true,
    pairsMatched: 72,
    highestCombo: 6,
    hintsUsed: 1,
    shufflesUsed: 0,
  },
  {
    date: daysAgo(2),
    mode: 'quick-play',
    layoutId: 'mini-turtle',
    layoutName: layoutName('mini-turtle'),
    score: 6240,
    timeMs: 96000,
    cleared: true,
    pairsMatched: 24,
    highestCombo: 4,
    hintsUsed: 0,
    shufflesUsed: 0,
  },
  {
    date: daysAgo(3),
    mode: 'time-attack',
    layoutId: 'spiral',
    layoutName: layoutName('spiral'),
    score: 15300,
    timeMs: 282000,
    cleared: true,
    pairsMatched: 70,
    highestCombo: 7,
    hintsUsed: 2,
    shufflesUsed: 1,
  },
  {
    date: daysAgo(4),
    mode: 'zen',
    layoutId: 'butterfly',
    layoutName: layoutName('butterfly'),
    score: 8210,
    timeMs: 214000,
    cleared: true,
    pairsMatched: 36,
    highestCombo: 3,
    hintsUsed: 0,
    shufflesUsed: 0,
  },
  {
    date: daysAgo(5),
    mode: 'classic',
    layoutId: 'pyramid',
    layoutName: layoutName('pyramid'),
    score: 21300,
    timeMs: 372000,
    cleared: true,
    pairsMatched: 84,
    highestCombo: 9,
    hintsUsed: 0,
    shufflesUsed: 0,
  },
  {
    date: daysAgo(6),
    mode: 'quick-play',
    layoutId: 'beginner-flat',
    layoutName: layoutName('beginner-flat'),
    score: 5180,
    timeMs: 84000,
    cleared: true,
    pairsMatched: 21,
    highestCombo: 5,
    hintsUsed: 0,
    shufflesUsed: 0,
  },
  {
    date: daysAgo(7),
    mode: 'classic',
    layoutId: 'turtle',
    layoutName: layoutName('turtle'),
    score: 9900,
    timeMs: 410000,
    cleared: false,
    pairsMatched: 58,
    highestCombo: 4,
    hintsUsed: 3,
    shufflesUsed: 2,
  },
  {
    date: daysAgo(8),
    mode: 'time-attack',
    layoutId: 'pagoda',
    layoutName: layoutName('pagoda'),
    score: 7400,
    timeMs: 360000,
    cleared: false,
    pairsMatched: 49,
    highestCombo: 2,
    hintsUsed: 2,
    shufflesUsed: 1,
  },
  {
    date: daysAgo(9),
    mode: 'zen',
    layoutId: 'butterfly',
    layoutName: layoutName('butterfly'),
    score: 9680,
    timeMs: 238000,
    cleared: true,
    pairsMatched: 40,
    highestCombo: 6,
    hintsUsed: 0,
    shufflesUsed: 0,
  },
  {
    date: daysAgo(10),
    mode: 'classic',
    layoutId: 'dragon',
    layoutName: layoutName('dragon'),
    score: 16780,
    timeMs: 356000,
    cleared: true,
    pairsMatched: 76,
    highestCombo: 8,
    hintsUsed: 1,
    shufflesUsed: 1,
  },
  {
    date: daysAgo(11),
    mode: 'quick-play',
    layoutId: 'mini-turtle',
    layoutName: layoutName('mini-turtle'),
    score: 3410,
    timeMs: 152000,
    cleared: false,
    pairsMatched: 27,
    highestCombo: 3,
    hintsUsed: 2,
    shufflesUsed: 2,
  },
  {
    date: daysAgo(12),
    mode: 'time-attack',
    layoutId: 'bridge',
    layoutName: layoutName('bridge'),
    score: 14800,
    timeMs: 318000,
    cleared: true,
    pairsMatched: 64,
    highestCombo: 5,
    hintsUsed: 1,
    shufflesUsed: 0,
  },
];

/**
 * Lifetime statistics consistent with the mock history above (the four modes
 * that appear in history sum to 230 played / 198 cleared).
 */
export const mockStatistics: GameStatistics = {
  gamesPlayed: 230,
  gamesCleared: 198,
  completionRate: 86.1,
  totalPairsMatched: 6214,
  averageCompletionTimeMs: 264000,
  bestTimeMs: 84000,
  averageHintsUsed: 0.8,
  averageShufflesUsed: 0.4,
  highestCombo: 9,
  noHintWins: 96,
  noShuffleWins: 121,
  dailyChallengesCompleted: 18,
  favoriteLayout: 'butterfly',
  scoreHistory: [
    { date: daysAgo(12), score: 14800 },
    { date: daysAgo(11), score: 3410 },
    { date: daysAgo(10), score: 16780 },
    { date: daysAgo(9), score: 9680 },
    { date: daysAgo(8), score: 7400 },
    { date: daysAgo(7), score: 9900 },
    { date: daysAgo(6), score: 5180 },
    { date: daysAgo(5), score: 21300 },
    { date: daysAgo(4), score: 8210 },
    { date: daysAgo(3), score: 15300 },
  ],
  completionHistory: [
    { date: daysAgo(12), cleared: true },
    { date: daysAgo(11), cleared: false },
    { date: daysAgo(10), cleared: true },
    { date: daysAgo(9), cleared: true },
    { date: daysAgo(8), cleared: false },
    { date: daysAgo(7), cleared: false },
    { date: daysAgo(6), cleared: true },
    { date: daysAgo(5), cleared: true },
    { date: daysAgo(4), cleared: true },
    { date: daysAgo(3), cleared: true },
  ],
  modeStats: {
    classic: { played: 86, cleared: 74 },
    'quick-play': { played: 64, cleared: 58 },
    'daily-challenge': { played: 0, cleared: 0 },
    'time-attack': { played: 41, cleared: 32 },
    zen: { played: 39, cleared: 34 },
    'limited-shuffle': { played: 0, cleared: 0 },
    memory: { played: 0, cleared: 0 },
    adventure: { played: 0, cleared: 0 },
  },
};

/** Short labels for each game mode, used across profile and statistics. */
export const MODE_LABELS: Record<GameMode, string> = {
  classic: 'Classic',
  'quick-play': 'Quick Play',
  'daily-challenge': 'Daily',
  'time-attack': 'Time Attack',
  zen: 'Zen',
  'limited-shuffle': 'Limited Shuffle',
  memory: 'Memory',
  adventure: 'Adventure',
};
