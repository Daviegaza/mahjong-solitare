// ─── Scoring System ──────────────────────────────────────────────────────────
// Pair scores combine a per-suit base value, a speed bonus for fast matches,
// a combo multiplier, and the difficulty multiplier. Completion/time bonuses,
// XP and coin rewards are derived from the session and configuration.

import type { ComboLabel, ComboState, GameConfig, GameSession, MahjongSuit, PlacedTile } from '@/types';

const SPEED_BONUS_WINDOW_MS = 5000;
const SPEED_BONUS_MAX = 10;

const BASE_SCORES: Record<MahjongSuit, number> = {
  characters: 10,
  bamboo: 10,
  dots: 10,
  winds: 15,
  dragons: 20,
  flowers: 25,
  seasons: 25,
};

const MAX_COMBO_MULTIPLIER = 5;

/** A short, repeatable goal that gives every few matches a payoff. */
export const BLOOM_PAIR_INTERVAL = 5;
export const BLOOM_BONUS_POINTS = 200;

export function calculateBloomBonus(
  pairsMatched: number,
  difficultyMultiplier: number,
): number {
  if (pairsMatched <= 0 || pairsMatched % BLOOM_PAIR_INTERVAL !== 0) return 0;
  return Math.round(BLOOM_BONUS_POINTS * difficultyMultiplier);
}

/**
 * Combo multiplier grows with the consecutive-match count, capped at 5x.
 */
export function getComboMultiplier(comboCount: number): number {
  return Math.min(1 + comboCount * 0.5, MAX_COMBO_MULTIPLIER);
}

/**
 * Human-readable label for a combo streak.
 */
export function getComboLabel(comboCount: number): ComboLabel {
  if (comboCount <= 0) return '';
  if (comboCount <= 2) return 'Nice Match';
  if (comboCount <= 4) return 'Sharp Eyes';
  if (comboCount <= 6) return 'Great Chain';
  if (comboCount <= 9) return 'Tile Master';
  if (comboCount <= 12) return 'Mahjong Expert';
  return 'Unstoppable';
}

/**
 * Score awarded for removing a pair.
 *
 *   base      = sum of the two tiles' suit base scores
 *   speed     = up to +10, decaying linearly over the first 5 seconds
 *   multiplier = combo multiplier (state's value when set, else derived from
 *                the combo count)
 *
 * The result is rounded after applying the difficulty multiplier.
 */
export function calculatePairScore(
  pair: [PlacedTile, PlacedTile],
  combo: ComboState,
  timeSinceLastMatch: number,
  difficultyMultiplier: number
): number {
  const [t1, t2] = pair;
  const base = BASE_SCORES[t1.tile.suit] + BASE_SCORES[t2.tile.suit];

  const speedRatio = Math.max(0, 1 - timeSinceLastMatch / SPEED_BONUS_WINDOW_MS);
  const speedBonus = speedRatio * SPEED_BONUS_MAX;

  const multiplier =
    combo.multiplier > 0 ? combo.multiplier : getComboMultiplier(combo.count);

  return Math.round((base + speedBonus) * multiplier * difficultyMultiplier);
}

/**
 * Time-remaining bonus for finishing fast, in tiers relative to the total
 * time limit.
 */
export function calculateTimeBonus(remainingMs: number, totalMs: number): number {
  if (totalMs <= 0 || remainingMs < 0) return 0;
  const ratio = remainingMs / totalMs;
  if (ratio > 0.75) return 500;
  if (ratio > 0.5) return 300;
  if (ratio > 0.25) return 150;
  if (ratio > 0) return 50;
  return 0;
}

/**
 * Bonus awarded for completing the board: flat completion reward, per-pair
 * contribution, time bonus (when the timer is on), no-hint and no-shuffle
 * clean-play bonuses, and rewards for completed bonus objectives.
 */
export function calculateCompletionBonus(session: GameSession, config: GameConfig): number {
  let bonus = 1000;
  bonus += session.pairsMatched * 10;

  if (config.useTimer && config.timeLimitMs > 0) {
    const remaining = Math.max(0, config.timeLimitMs - session.elapsedMs);
    bonus += calculateTimeBonus(remaining, config.timeLimitMs);
  }

  if (session.hintsUsed === 0) bonus += 250;
  if (session.shufflesUsed === 0) bonus += 250;

  const objectivesCompleted = config.bonusObjectives.filter((o) => o.completed).length;
  bonus += objectivesCompleted * 200;

  return Math.round(bonus * session.difficultyMultiplier);
}

/**
 * XP earned for a game: participation, pairs matched, win bonus, and small
 * clean-play bonuses.
 */
export function calculateXpGain(session: GameSession, config: GameConfig): number {
  let xp = 20 + session.pairsMatched * 2;

  if (session.status === 'won') xp += 100;
  if (session.hintsUsed === 0) xp += 15;
  if (session.shufflesUsed === 0) xp += 15;

  const objectivesCompleted = config.bonusObjectives.filter((o) => o.completed).length;
  xp += objectivesCompleted * 10;

  return Math.round(xp * session.difficultyMultiplier);
}

/**
 * Coins earned for a game: participation, pairs matched, win bonus, and
 * objectives.
 */
export function calculateCoinGain(session: GameSession, config: GameConfig): number {
  let coins = 10 + session.pairsMatched;

  if (session.status === 'won') coins += 50;
  if (session.hintsUsed === 0) coins += 10;

  const objectivesCompleted = config.bonusObjectives.filter((o) => o.completed).length;
  coins += objectivesCompleted * 25;

  return Math.round(coins * session.difficultyMultiplier);
}
