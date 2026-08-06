// ─── Game Config Builder ─────────────────────────────────────────────────────
// Builds a `GameConfig` for a mode with sensible per-mode defaults. This is the
// single source of truth for per-mode budgets — GamePage, the mode/layout
// select pages and the resume flow all route through `buildGameConfig`, so a
// rule change only has to happen here.
//
// `layoutId` may be empty (resolved by the caller) and `timeLimitMs` overrides
// the Time Attack limit or enables a timed classic round. `winStreak` folds the
// consecutive-win ("Butler's Gift") boosters into the hint/shuffle budgets.

import { GAME, WIN_STREAK } from '@/constants';
import type { GameConfig, GameMode } from '@/types';

/** Starting boosters unlocked by the player's consecutive-win streak. */
export interface StreakBonuses {
  /** Extra hints added to the round's hint budget. */
  extraHints: number;
  /** Extra shuffles added to the round's shuffle budget. */
  extraShuffles: number;
  /** Whether one matching pair is highlighted for free when the board opens. */
  freeStarterPair: boolean;
  /** 0 = none, 1 = hint tier, 2 = shuffle tier, 3 = free-pair tier. */
  tier: 0 | 1 | 2 | 3;
}

/** Copy for the "next win unlocks …" teaser on the win screen. */
export function getNextStreakRewardLabel(streak: number): string | null {
  const next = streak + 1;
  if (next === WIN_STREAK.HINT_TIER) return '+1 hint';
  if (next === WIN_STREAK.SHUFFLE_TIER) return '+1 shuffle';
  if (next === WIN_STREAK.FREE_PAIR_TIER) return 'a free opening pair';
  return null;
}

/** Maps a consecutive-win streak onto its starting boosters. */
export function getStreakBonuses(streak: number): StreakBonuses {
  const safe = Math.max(0, Math.floor(streak) || 0);
  return {
    extraHints: safe >= WIN_STREAK.HINT_TIER ? WIN_STREAK.BONUS_HINTS : 0,
    extraShuffles: safe >= WIN_STREAK.SHUFFLE_TIER ? WIN_STREAK.BONUS_SHUFFLES : 0,
    freeStarterPair: safe >= WIN_STREAK.FREE_PAIR_TIER,
    tier:
      safe >= WIN_STREAK.FREE_PAIR_TIER
        ? 3
        : safe >= WIN_STREAK.SHUFFLE_TIER
          ? 2
          : safe >= WIN_STREAK.HINT_TIER
            ? 1
            : 0,
  };
}

/** Budgets are "unlimited" (Zen) well before MAX_SAFE_INTEGER; never top those up. */
const UNLIMITED_THRESHOLD = 999;

function withStreakBonus(base: number, bonus: number): number {
  return base >= UNLIMITED_THRESHOLD ? base : base + bonus;
}

export function buildGameConfig(
  mode: GameMode,
  layoutId?: string,
  seed?: number,
  timeLimitMs?: number,
  winStreak = 0,
): GameConfig {
  const base: GameConfig = {
    mode,
    layoutId: layoutId ?? '',
    seed,
    shufflesAllowed: GAME.DEFAULT_SHUFFLES,
    hintsAllowed: GAME.DEFAULT_HINTS,
    timeLimitMs: 0,
    // Every mode but Zen shows a running clock.
    timedScore: false,
    useTimer: mode !== 'zen',
    bonusObjectives: [],
    winStreak,
  };

  const config = ((): GameConfig => {
    switch (mode) {
      case 'time-attack':
        return {
          ...base,
          timeLimitMs: timeLimitMs ?? GAME.TIME_ATTACK_LIMIT_MS,
          timedScore: true,
          useTimer: true,
        };
      case 'zen':
        // No pressure: effectively unlimited hints and shuffles, no timer.
        return {
          ...base,
          shufflesAllowed: GAME.ZEN.SHUFFLES,
          hintsAllowed: GAME.ZEN.HINTS,
          timeLimitMs: 0,
          timedScore: false,
          useTimer: false,
        };
      case 'limited-shuffle':
        return {
          ...base,
          shufflesAllowed: 3,
          bonusObjectives: [
            {
              type: 'limited-shuffles',
              target: 3,
              description: 'Clear the board using no more than 3 shuffles',
            },
          ],
        };
      case 'daily-challenge':
        return { ...base, timedScore: true };
      case 'classic':
        // Classic can be untimed (default) or timed when a limit is provided.
        return timeLimitMs && timeLimitMs > 0
          ? { ...base, timeLimitMs, timedScore: true }
          : { ...base, timedScore: true };
      case 'memory':
      case 'quick-play':
      case 'adventure':
      default:
        return base;
    }
  })();

  const bonuses = getStreakBonuses(winStreak);
  return {
    ...config,
    hintsAllowed: withStreakBonus(config.hintsAllowed, bonuses.extraHints),
    shufflesAllowed: withStreakBonus(config.shufflesAllowed, bonuses.extraShuffles),
  };
}
