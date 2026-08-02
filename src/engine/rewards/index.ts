// ─── Post-Game Rewards ──────────────────────────────────────────────────────
// Derives stars, XP, coins and performance badges from a finished game
// session. Pure functions — callers (e.g. the results page) apply the results
// to the player store.

import type { GameSession } from '@/types';
import { getLayoutMeta } from '@/data/layouts';

export interface RewardsInput {
  won: boolean;
  score: number;
  timeMs: number;
  hintsUsed: number;
  shufflesUsed: number;
  undosUsed?: number;
  pairsMatched: number;
  totalPairs: number;
  highestCombo: number;
  estimatedMinutes: number;
}

export interface RewardsResult {
  stars: number;
  xp: number;
  coins: number;
  fastTime: boolean;
  noHints: boolean;
  perfect: boolean;
  badges: string[];
}

export interface BadgeDef {
  id: string;
  label: string;
  icon: string;
  description: string;
}

export const BADGE_DEFS: Record<string, BadgeDef> = {
  'perfect-game': {
    id: 'perfect-game',
    label: 'Perfect Game',
    icon: '💯',
    description: 'Cleared the board without hints, shuffles or undos',
  },
  'no-hints': {
    id: 'no-hints',
    label: 'No Hints',
    icon: '💡',
    description: 'Cleared the board without using any hints',
  },
  'no-shuffles': {
    id: 'no-shuffles',
    label: 'No Shuffles',
    icon: '🔀',
    description: 'Cleared the board without shuffling',
  },
  'speed-demon': {
    id: 'speed-demon',
    label: 'Speed Demon',
    icon: '⚡',
    description: 'Finished faster than the estimated time',
  },
  'combo-master': {
    id: 'combo-master',
    label: 'Combo Master',
    icon: '🔥',
    description: 'Reached a combo chain of 6 or more',
  },
};

/**
 * Computes stars, XP, coins and badges for a finished game.
 *
 * Stars (win only):
 *   1 – board cleared
 *   +1 – no hints used
 *   +1 – fast time (under the layout's estimated time)
 */
export function calculateRewards(input: RewardsInput): RewardsResult {
  const {
    won,
    score,
    timeMs,
    hintsUsed,
    shufflesUsed,
    undosUsed = 0,
    pairsMatched,
    highestCombo,
    estimatedMinutes,
  } = input;

  const fastTime = won && timeMs <= estimatedMinutes * 60_000;
  const noHints = won && hintsUsed === 0;
  const perfect = won && noHints && shufflesUsed === 0 && undosUsed === 0;

  const stars = won ? 1 + (noHints ? 1 : 0) + (fastTime ? 1 : 0) : 0;
  const xp = won
    ? Math.max(10, Math.round(score / 100) + stars * 15)
    : Math.max(5, Math.round(score / 250));
  const coins = won
    ? 20 + stars * 10 + Math.round(score / 400)
    : Math.max(5, Math.round(score / 300));

  const badges: string[] = [];
  if (perfect) badges.push('perfect-game');
  if (noHints) badges.push('no-hints');
  if (won && shufflesUsed === 0) badges.push('no-shuffles');
  if (fastTime) badges.push('speed-demon');
  if (won && highestCombo >= 6) badges.push('combo-master');

  return { stars, xp, coins, fastTime, noHints, perfect, badges };
}

/** Convenience wrapper computing rewards from a finished game session. */
export function calculateSessionRewards(session: GameSession): RewardsResult {
  const meta = getLayoutMeta(session.layoutId);
  return calculateRewards({
    won: session.status === 'won',
    score: session.score,
    timeMs: session.elapsedMs,
    hintsUsed: session.hintsUsed,
    shufflesUsed: session.shufflesUsed,
    undosUsed: session.undosUsed,
    pairsMatched: session.pairsMatched,
    totalPairs: session.totalPairs,
    highestCombo: session.combo.count,
    estimatedMinutes: meta.estimatedMinutes,
  });
}
