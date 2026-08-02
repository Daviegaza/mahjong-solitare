// ─── Daily Challenge Engine ──────────────────────────────────────────────────
// Deterministic daily challenge generation: one seeded challenge per local
// calendar day (UTC date key, matching the hook in `src/hooks/useDailyChallenge`)
// so the same board appears for everyone on the same day and the board shown
// on the Daily Challenge page always matches the game that starts.

import type { ChallengeObjective, DailyChallenge, LayoutDifficulty } from '@/types';
import { getLayoutMeta } from '@/data/layouts';

/** UTC `YYYY-MM-DD` key for a date (matches `toDateString` in `@/utils/dates`). */
function dateKey(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Layout ids the daily challenge rotates through. Keep the order identical
 * to `DAILY_LAYOUT_POOL` in `src/hooks/useDailyChallenge.ts` so both sources
 * generate the same challenge for the same day.
 */
const DAILY_LAYOUT_POOL = [
  'turtle',
  'dragon',
  'pagoda',
  'temple',
  'bridge',
  'spiral',
  'classic-stack',
  'mini-turtle',
  'beginner-flat',
  'heart',
  'fish',
  'butterfly',
  'pyramid',
  'fortress',
] as const;

/** FNV-1a 32-bit hash — the same deterministic seed the hook uses. */
function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** The deterministic board seed for the given date. */
export function getDailySeedForDate(date: Date): number {
  return hashString(dateKey(date));
}

/** Builds today's (or any day's) challenge from its date. */
export function getDailyChallengeForDate(date: Date): DailyChallenge {
  const key = dateKey(date);
  const seed = hashString(key);
  const layoutId = DAILY_LAYOUT_POOL[seed % DAILY_LAYOUT_POOL.length];
  const objectives: ChallengeObjective[] = [
    { type: 'clear-board', description: 'Clear the board' },
  ];
  const difficulty: LayoutDifficulty = getLayoutMeta(layoutId).difficulty;
  return {
    date: key,
    layoutId,
    seed,
    difficulty,
    objectives,
    reward: { coins: 100, gems: 5 },
    completed: false,
    bestScore: 0,
    bestTime: null,
  };
}
