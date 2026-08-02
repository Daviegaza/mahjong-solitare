// ─── Scoring Module ────────────────────────────────────────────────────────
// Detailed scoring constants and typed helpers for the scoring system.
//
// The raw constant values are defined in `@/constants` (see `SCORING`) and
// re-exported here so game logic can import everything scoring-related from
// a single module:
//
//   import { SCORING, getComboMultiplier, getComboLabel, getFastMatchBonus } from '@/constants/scoring';
//
// Scoring model (see SCORING in `@/constants` for the values):
//   matchScore = (BASE_PAIR_SCORE + bonuses) * comboMultiplier * difficultyMultiplier
//   - Bonuses: fast-match bonus (FAST_MATCH_THRESHOLDS), flower/season bonus.
//   - Combo: each match made within COMBO_TIME_WINDOW_MS of the previous
//     match increments the combo; COMBO_MULTIPLIERS maps the count to a
//     score multiplier.
//   - Clear bonuses: NO_HINT_BONUS, NO_SHUFFLE_BONUS, NO_UNDO_BONUS,
//     PERFECT_GAME_BONUS and COMPLETION_BONUS.

import { SCORING } from '@/constants';
import type { ComboLabel } from '@/types';

export { SCORING } from '@/constants';

/**
 * Combo labels awarded at milestone combo counts, ordered ascending.
 * Counts below the first milestone (2) produce no label.
 */
export const COMBO_LABELS: ReadonlyArray<readonly [count: number, label: ComboLabel]> = [
  [2, 'Nice Match'],
  [3, 'Sharp Eyes'],
  [5, 'Great Chain'],
  [7, 'Tile Master'],
  [9, 'Mahjong Expert'],
  [10, 'Unstoppable'],
];

/** Clamps `value` into the inclusive range [min, max]. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Score multiplier applied to a match scored at the given combo count.
 * Combo counts below 1 are treated as 1; counts above the multiplier table
 * use the highest multiplier.
 */
export function getComboMultiplier(comboCount: number): number {
  const multipliers = SCORING.COMBO_MULTIPLIERS;
  const index = clamp(comboCount, 1, multipliers.length) - 1;
  return multipliers[index];
}

/**
 * Fast-match bonus for a pair matched `elapsedMs` after the previous match.
 * Returns 0 when there is no previous match (`null`) or the match was too
 * slow to earn a fast-match bonus.
 */
export function getFastMatchBonus(elapsedMs: number | null): number {
  if (elapsedMs === null || elapsedMs < 0) return 0;
  const threshold = SCORING.FAST_MATCH_THRESHOLDS.find((t) => elapsedMs <= t.maxTimeMs);
  return threshold ? threshold.bonus : 0;
}

/**
 * The combo label earned at the given combo count, or '' when the count is
 * below the first milestone. Higher milestones replace lower ones (e.g. a
 * count of 5 yields 'Great Chain', not 'Nice Match').
 */
export function getComboLabel(comboCount: number): ComboLabel {
  if (comboCount <= 0) return '';
  let label: ComboLabel = '';
  for (const [count, candidate] of COMBO_LABELS) {
    if (comboCount >= count) {
      label = candidate;
    }
  }
  return label;
}
