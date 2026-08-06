// ─── Game Constants ─────────────────────────────────────────────────────────
// Central registry of gameplay constants: scoring, tiles, levels, XP, game
// rules, currency, audio, view configuration, and progression content
// (missions and achievements).
//
// Design tokens (colors, spacing, type, motion, ...) live in `./design` and
// are re-exported here so everything is available from one import surface:
//
//   import { SCORING, TILE, LEVELS, XP, GAME, CURRENCY, SOUNDS, LAYOUT,
//            MISSIONS, ACHIEVEMENTS, COLORS, SPACING } from '@/constants';

import type {
  AchievementRarity,
  LayoutDifficulty,
  MissionCategory,
  Reward,
} from '@/types';

export * from './design';

// ─── Scoring ───────────────────────────────────────────────────────────────

/**
 * Scoring rules for the game. The values are the source of truth; typed
 * helpers (combo multipliers, combo labels, fast-match bonuses) live in
 * `./scoring`.
 *
 * Scoring model:
 *   matchScore = (BASE_PAIR_SCORE + bonuses) * comboMultiplier * difficultyMultiplier
 *   clearBonus = COMPLETION_BONUS + NO_HINT_BONUS + NO_SHUFFLE_BONUS +
 *                NO_UNDO_BONUS + PERFECT_GAME_BONUS (per earned condition)
 */
export const SCORING = {
  /** Base points awarded for every matched pair (before multipliers). */
  BASE_PAIR_SCORE: 100,

  /**
   * Fast-match bonus thresholds. When a pair is matched within `maxTimeMs`
   * of the previous match, the first matching threshold's `bonus` is added
   * to the pair score. Matches slower than every threshold earn no
   * fast-match bonus.
   */
  FAST_MATCH_THRESHOLDS: [
    { maxTimeMs: 2_000, bonus: 50 },
    { maxTimeMs: 4_000, bonus: 30 },
    { maxTimeMs: 7_000, bonus: 15 },
  ] as const,

  /** Matches made within this window (ms) of the previous match extend the combo. */
  COMBO_TIME_WINDOW_MS: 5_000,

  /**
   * Score multipliers indexed by combo count (index 0 applies to combo
   * count 1). Counts beyond the table use the last multiplier.
   */
  COMBO_MULTIPLIERS: [1, 1.2, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6] as const,

  /** Highest combo count the scoring system distinguishes. */
  MAX_COMBO_COUNT: 10,

  /** Bonus points for matching a flower pair. */
  FLOWER_BONUS: 150,

  /** Bonus points for matching a season pair. */
  SEASON_BONUS: 150,

  /** Bonus awarded when the board is cleared without using a hint. */
  NO_HINT_BONUS: 500,

  /** Bonus awarded when the board is cleared without shuffling. */
  NO_SHUFFLE_BONUS: 500,

  /** Bonus awarded when the board is cleared without undoing a move. */
  NO_UNDO_BONUS: 300,

  /** Bonus awarded for a flawless clear: no hints, shuffles or undos. */
  PERFECT_GAME_BONUS: 1_000,

  /** Flat bonus awarded when the board is cleared. */
  COMPLETION_BONUS: 200,

  /** Final score multiplier applied per layout difficulty. */
  DIFFICULTY_MULTIPLIERS: {
    beginner: 1,
    easy: 1.2,
    medium: 1.5,
    hard: 2,
    expert: 3,
    master: 5,
  } satisfies Record<LayoutDifficulty, number>,
} as const;

// ─── Tiles ─────────────────────────────────────────────────────────────────

/** Logical tile metrics and tile interaction animation timings. */
export const TILE = {
  /** Logical tile width in board units (px at 1x zoom). */
  WIDTH: 60,
  /** Logical tile height in board units (px at 1x zoom). */
  HEIGHT: 72,
  /** Logical tile depth (layer height) in board units. */
  DEPTH: 8,
  /**
   * Fraction of a tile's area that must be overlapped for it to count as
   * covered/blocked. 0.5 means at least half of the tile must be covered
   * by another tile.
   */
  OVERLAP_THRESHOLD: 0.5,
  /** Animation durations for tile interactions, in ms. */
  ANIMATION: {
    select: 150,
    deselect: 120,
    match: 300,
    hintPulse: 600,
    shake: 250,
    entrance: 350,
    exit: 200,
    shuffle: 400,
    undo: 250,
  },
} as const;

// ─── Player Levels ─────────────────────────────────────────────────────────

const MAX_LEVEL = 50;

/**
 * Builds cumulative XP thresholds, one per level. The threshold for level L
 * is `25 * L * (L + 1) - 50` (level 1 starts at 0 XP), so the increment
 * between consecutive levels grows by 50 XP per level: 100, 150, 200, ...
 */
function buildLevelThresholds(maxLevel: number): number[] {
  const thresholds: number[] = [];
  for (let level = 1; level <= maxLevel; level++) {
    thresholds.push(25 * level * (level + 1) - 50);
  }
  return thresholds;
}

/** Builds the XP required to advance from each level to the next (49 entries). */
function buildLevelRequirements(maxLevel: number): number[] {
  const requirements: number[] = [];
  for (let level = 1; level < maxLevel; level++) {
    requirements.push(50 * (level + 1));
  }
  return requirements;
}

/** Player level progression data for levels 1-50. */
export const LEVELS = {
  MAX_LEVEL,
  /** Cumulative XP thresholds; `XP_THRESHOLDS[level - 1]` is the XP needed to reach `level`. */
  XP_THRESHOLDS: buildLevelThresholds(MAX_LEVEL),
  /** Per-level XP requirements; `REQUIREMENTS[i]` is the XP to advance from level `i + 1` to `i + 2`. */
  REQUIREMENTS: buildLevelRequirements(MAX_LEVEL),
} as const;

// ─── XP Rewards ────────────────────────────────────────────────────────────

/** XP granted for playing and completing games. */
export const XP = {
  /** XP awarded for playing a game to completion (win or loss). */
  PER_GAME: 25,
  /** Bonus XP awarded when the board is cleared. */
  PER_CLEAR: 50,
  /** Bonus XP awarded per layout difficulty. */
  PER_DIFFICULTY: {
    beginner: 0,
    easy: 5,
    medium: 10,
    hard: 20,
    expert: 35,
    master: 60,
  } satisfies Record<LayoutDifficulty, number>,
  /** Cumulative XP thresholds for levels 1-50 (mirrors LEVELS.XP_THRESHOLDS). */
  LEVEL_THRESHOLDS: LEVELS.XP_THRESHOLDS,
} as const;

// ─── Game Rules ────────────────────────────────────────────────────────────

/** Default rule limits and per-mode defaults. */
export const GAME = {
  /** Hints granted by default in classic and most modes. */
  DEFAULT_HINTS: 3,
  /** Shuffles granted by default in classic and most modes. */
  DEFAULT_SHUFFLES: 2,
  /** Window (ms) after a match during which the next match extends the combo. */
  COMBO_TIME_WINDOW_MS: SCORING.COMBO_TIME_WINDOW_MS,
  /** Time limit for Time Attack mode (300 seconds). */
  TIME_ATTACK_LIMIT_MS: 300_000,
  /** Zen mode defaults: no timer and effectively unlimited resources. */
  ZEN: {
    /** Effectively unlimited hints. Uses MAX_SAFE_INTEGER (Infinity is not JSON-safe). */
    HINTS: Number.MAX_SAFE_INTEGER,
    /** Effectively unlimited shuffles. */
    SHUFFLES: Number.MAX_SAFE_INTEGER,
    /** No time limit. */
    TIME_LIMIT_MS: null,
    /** The timer is not shown. */
    USE_TIMER: false,
  },
} as const;

// ─── Win Streak ("Butler's Gift") ───────────────────────────────────────────

/**
 * Consecutive-win streak rewards. Each tier grants boosters *at board start*
 * (Royal Match's "Butler's Gift" pattern): the reward is visible before the
 * player commits to the round, which is what makes it retentive.
 * A loss resets the streak to 0 (`playerStore.updateStreak(false)`).
 */
export const WIN_STREAK = {
  /** Streak needed for +1 starting hint. */
  HINT_TIER: 1,
  /** Streak needed for +1 starting shuffle (on top of the hint). */
  SHUFFLE_TIER: 3,
  /** Streak needed for a free highlighted pair at board start. */
  FREE_PAIR_TIER: 5,
  /** Extra hints granted at (or above) `HINT_TIER`. */
  BONUS_HINTS: 1,
  /** Extra shuffles granted at (or above) `SHUFFLE_TIER`. */
  BONUS_SHUFFLES: 1,
} as const;

// ─── Booster Cash-In ───────────────────────────────────────────────────────

/**
 * Unused hints/shuffles are cashed into coins on the victory screen (Candy
 * Crush's "sugar drop" beat). The grant happens exactly once, inside
 * `playerStore.updateAfterGame`; the win screen only *displays* the numbers.
 */
export const BOOSTER_CASH_IN = {
  /** Coins paid per unused booster. */
  COINS_EACH: 25,
  /** Safety cap so unlimited (Zen) budgets cannot mint coins. */
  MAX_CASHED: 5,
} as const;

// ─── Currency ──────────────────────────────────────────────────────────────

/** Starting balances for a new player profile. */
export const CURRENCY = {
  STARTING_COINS: 500,
  STARTING_GEMS: 10,
  STARTING_HINT_TOKENS: 3,
  STARTING_SHUFFLE_TOKENS: 2,
} as const;

// ─── Audio ─────────────────────────────────────────────────────────────────

/** Paths to all audio assets (all files live under the public `/audio/` folder). */
export const SOUNDS = {
  SELECT: '/audio/select.mp3',
  MATCH: '/audio/match.mp3',
  FLOWER: '/audio/flower.mp3',
  COMBO: '/audio/combo.mp3',
  ERROR: '/audio/error.mp3',
  HINT: '/audio/hint.mp3',
  SHUFFLE: '/audio/shuffle.mp3',
  UNDO: '/audio/undo.mp3',
  CLICK: '/audio/click.mp3',
  BUTTON: '/audio/button.mp3',
  WIN: '/audio/win.mp3',
  LOSE: '/audio/lose.mp3',
  MUSIC: '/audio/background.mp3',
} as const;

// ─── Board Layout / View ───────────────────────────────────────────────────

/** Viewport and board-view configuration. */
export const LAYOUT = {
  /** Default board zoom (1x). */
  DEFAULT_ZOOM: 1,
  /** Minimum board zoom. */
  MIN_ZOOM: 0.5,
  /** Maximum board zoom. */
  MAX_ZOOM: 3,
  /** Step used by discrete zoom controls (buttons / double-tap). */
  ZOOM_STEP: 0.1,
  /** Maximum stack depth of a generated layout. */
  MAX_LAYERS: 5,
} as const;

// ─── Missions ──────────────────────────────────────────────────────────────

/**
 * Static part of a mission, used to instantiate `Mission` records. Game
 * logic fills in the dynamic fields (`progress`, `completed`, `claimed`,
 * `expiresAt`).
 */
export interface MissionTemplate {
  id: string;
  category: MissionCategory;
  title: string;
  description: string;
  icon: string;
  target: number;
  reward: Reward;
  /** How long the mission stays active, in days. `null` for career missions (no expiry). */
  durationDays: number | null;
}

/** All mission templates, grouped by category. */
export const MISSIONS = {
  DAILY: [
    {
      id: 'daily-clear-board',
      category: 'daily',
      title: 'Daily Clear',
      description: 'Clear any board',
      icon: '🏆',
      target: 1,
      reward: { coins: 60 },
      durationDays: 1,
    },
    {
      id: 'daily-match-pairs',
      category: 'daily',
      title: 'Pair Collector',
      description: 'Match 80 pairs',
      icon: '🀄',
      target: 80,
      reward: { coins: 100 },
      durationDays: 1,
    },
    {
      id: 'daily-target-score',
      category: 'daily',
      title: 'Score Hunter',
      description: 'Score 4,000 points in a single game',
      icon: '💯',
      target: 4_000,
      reward: { coins: 120 },
      durationDays: 1,
    },
    {
      id: 'daily-combo-chain',
      category: 'daily',
      title: 'Chain Reaction',
      description: 'Reach a 5x combo',
      icon: '⚡',
      target: 5,
      reward: { hintTokens: 1 },
      durationDays: 1,
    },
    {
      id: 'daily-no-hint-clear',
      category: 'daily',
      title: 'Sharpshooter',
      description: 'Clear a board without using hints',
      icon: '🎯',
      target: 1,
      reward: { gems: 1 },
      durationDays: 1,
    },
    {
      id: 'daily-play-games',
      category: 'daily',
      title: 'Lucky Session',
      description: 'Play 3 games',
      icon: '🎮',
      target: 3,
      reward: { coins: 90 },
      durationDays: 1,
    },
  ] satisfies readonly MissionTemplate[],
  WEEKLY: [
    {
      id: 'weekly-clear-boards',
      category: 'weekly',
      title: 'Board Crusher',
      description: 'Clear 10 boards',
      icon: '🏆',
      target: 10,
      reward: { coins: 400 },
      durationDays: 7,
    },
    {
      id: 'weekly-match-pairs',
      category: 'weekly',
      title: 'Pair Machine',
      description: 'Match 400 pairs',
      icon: '🀄',
      target: 400,
      reward: { gems: 4 },
      durationDays: 7,
    },
    {
      id: 'weekly-total-score',
      category: 'weekly',
      title: 'Point Farmer',
      description: 'Score 25,000 points in total',
      icon: '💯',
      target: 25_000,
      reward: { coins: 350 },
      durationDays: 7,
    },
    {
      id: 'weekly-perfect-clear',
      category: 'weekly',
      title: 'Flawless Week',
      description: 'Clear 3 boards without hints, shuffles, or undos',
      icon: '✨',
      target: 3,
      reward: { hintTokens: 3 },
      durationDays: 7,
    },
    {
      id: 'weekly-time-attack',
      category: 'weekly',
      title: 'Against the Clock',
      description: 'Win 3 Time Attack games',
      icon: '⏱️',
      target: 3,
      reward: { shuffleTokens: 2 },
      durationDays: 7,
    },
    {
      id: 'weekly-max-combo',
      category: 'weekly',
      title: 'Combo Legend',
      description: 'Reach a 10x combo',
      icon: '🔥',
      target: 10,
      reward: { gems: 8 },
      durationDays: 7,
    },
  ] satisfies readonly MissionTemplate[],
  CAREER: [
    {
      id: 'career-clear-25',
      category: 'career',
      title: 'Fresh Start',
      description: 'Clear 25 boards',
      icon: '🏆',
      target: 25,
      reward: { coins: 250 },
      durationDays: null,
    },
    {
      id: 'career-clear-100',
      category: 'career',
      title: 'Seasoned Veteran',
      description: 'Clear 100 boards',
      icon: '⭐',
      target: 100,
      reward: { gems: 20 },
      durationDays: null,
    },
    {
      id: 'career-clear-500',
      category: 'career',
      title: 'Mahjong Legend',
      description: 'Clear 500 boards',
      icon: '👑',
      target: 500,
      reward: { gems: 75 },
      durationDays: null,
    },
    {
      id: 'career-pairs-1000',
      category: 'career',
      title: 'Pair Collector',
      description: 'Match 1,000 pairs',
      icon: '🀄',
      target: 1_000,
      reward: { coins: 500 },
      durationDays: null,
    },
    {
      id: 'career-pairs-5000',
      category: 'career',
      title: 'Pair Perfectionist',
      description: 'Match 5,000 pairs',
      icon: '🀄',
      target: 5_000,
      reward: { gems: 100 },
      durationDays: null,
    },
    {
      id: 'career-total-score',
      category: 'career',
      title: 'Century Club',
      description: 'Score 100,000 points in total',
      icon: '💯',
      target: 100_000,
      reward: { gems: 40 },
      durationDays: null,
    },
    {
      id: 'career-level-10',
      category: 'career',
      title: 'Rising Star',
      description: 'Reach player level 10',
      icon: '🚀',
      target: 10,
      reward: { coins: 400 },
      durationDays: null,
    },
    {
      id: 'career-level-25',
      category: 'career',
      title: 'Mahjong Master',
      description: 'Reach player level 25',
      icon: '🏅',
      target: 25,
      reward: { gems: 60 },
      durationDays: null,
    },
    {
      id: 'career-streak-7',
      category: 'career',
      title: 'Weekly Warrior',
      description: 'Keep a 7-day daily streak',
      icon: '📅',
      target: 7,
      reward: { gems: 15 },
      durationDays: null,
    },
    {
      id: 'career-zen-10',
      category: 'career',
      title: 'Zen Master',
      description: 'Clear 10 Zen mode boards',
      icon: '🧘',
      target: 10,
      reward: { coins: 300 },
      durationDays: null,
    },
  ] satisfies readonly MissionTemplate[],
} as const;

// ─── Achievements ──────────────────────────────────────────────────────────

/**
 * Static part of an achievement, used to instantiate `Achievement` records.
 * Game logic fills in the dynamic fields (`progress`, `unlocked`,
 * `unlockedAt`).
 */
export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  rarity: AchievementRarity;
  target: number;
  reward: Reward;
}

/** All achievement definitions in the game. */
export const ACHIEVEMENTS = [
  {
    id: 'first-match',
    title: 'First Steps',
    description: 'Match your first pair',
    icon: '🀄',
    rarity: 'bronze',
    target: 1,
    reward: { coins: 25 },
  },
  {
    id: 'first-clear',
    title: 'Board Clearer',
    description: 'Clear your first board',
    icon: '🏆',
    rarity: 'bronze',
    target: 1,
    reward: { coins: 50 },
  },
  {
    id: 'clear-10',
    title: 'Warming Up',
    description: 'Clear 10 boards',
    icon: '📋',
    rarity: 'bronze',
    target: 10,
    reward: { coins: 100 },
  },
  {
    id: 'clear-50',
    title: 'Seasoned Player',
    description: 'Clear 50 boards',
    icon: '⭐',
    rarity: 'silver',
    target: 50,
    reward: { gems: 10 },
  },
  {
    id: 'clear-200',
    title: 'Mahjong Virtuoso',
    description: 'Clear 200 boards',
    icon: '👑',
    rarity: 'gold',
    target: 200,
    reward: { gems: 30 },
  },
  {
    id: 'pairs-500',
    title: 'Pair Collector',
    description: 'Match 500 pairs',
    icon: '🀄',
    rarity: 'silver',
    target: 500,
    reward: { coins: 200 },
  },
  {
    id: 'pairs-2000',
    title: 'Pair Machine',
    description: 'Match 2,000 pairs',
    icon: '🤖',
    rarity: 'diamond',
    target: 2_000,
    reward: { gems: 50 },
  },
  {
    id: 'combo-5',
    title: 'Hot Streak',
    description: 'Reach a 5x combo',
    icon: '⚡',
    rarity: 'bronze',
    target: 5,
    reward: { coins: 75 },
  },
  {
    id: 'combo-10',
    title: 'Unstoppable',
    description: 'Reach a 10x combo',
    icon: '🔥',
    rarity: 'gold',
    target: 10,
    reward: { gems: 20 },
  },
  {
    id: 'perfect-game',
    title: 'Flawless Victory',
    description: 'Clear a board without hints, shuffles, or undos',
    icon: '✨',
    rarity: 'silver',
    target: 1,
    reward: { gems: 15 },
  },
  {
    id: 'no-hint-win',
    title: 'Pure Skill',
    description: 'Clear a board without using hints',
    icon: '🎯',
    rarity: 'bronze',
    target: 1,
    reward: { coins: 75 },
  },
  {
    id: 'no-shuffle-win',
    title: 'Fortune Favors the Bold',
    description: 'Clear a board without shuffling',
    icon: '🍀',
    rarity: 'bronze',
    target: 1,
    reward: { coins: 75 },
  },
  {
    id: 'score-10000',
    title: 'High Roller',
    description: 'Score 10,000 points in a single game',
    icon: '💯',
    rarity: 'silver',
    target: 10_000,
    reward: { coins: 250 },
  },
  {
    id: 'time-attack-win',
    title: 'Speed Demon',
    description: 'Win a Time Attack game',
    icon: '⏱️',
    rarity: 'silver',
    target: 1,
    reward: { gems: 5 },
  },
  {
    id: 'daily-streak-3',
    title: 'Daily Devotee',
    description: 'Keep a 3-day daily streak',
    icon: '📅',
    rarity: 'bronze',
    target: 3,
    reward: { coins: 100 },
  },
  {
    id: 'daily-streak-7',
    title: 'Weekly Warrior',
    description: 'Keep a 7-day daily streak',
    icon: '📅',
    rarity: 'gold',
    target: 7,
    reward: { gems: 25 },
  },
  {
    id: 'level-10',
    title: 'Rising Star',
    description: 'Reach player level 10',
    icon: '🚀',
    rarity: 'silver',
    target: 10,
    reward: { coins: 250 },
  },
  {
    id: 'level-25',
    title: 'Mahjong Legend',
    description: 'Reach player level 25',
    icon: '🏅',
    rarity: 'gold',
    target: 25,
    reward: { gems: 50 },
  },
  {
    id: 'master-clear',
    title: "Master's Touch",
    description: 'Clear a board at Master difficulty',
    icon: '🗻',
    rarity: 'legendary',
    target: 1,
    reward: { gems: 100 },
  },
  {
    id: 'zen-clear',
    title: 'Zen Master',
    description: 'Clear a Zen mode board',
    icon: '🧘',
    rarity: 'bronze',
    target: 1,
    reward: { coins: 100 },
  },
  {
    id: 'memory-win',
    title: 'Memory Mogul',
    description: 'Win a Memory mode game',
    icon: '🧠',
    rarity: 'silver',
    target: 1,
    reward: { gems: 10 },
  },
] as const satisfies readonly AchievementDefinition[];
