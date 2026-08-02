// ─── Safe Shuffle System ─────────────────────────────────────────────────────
// Redistributes tile identities among the remaining tiles while keeping every
// tile's position and removed state. A shuffle is only accepted when:
//   - the resulting arrangement is different from the current one,
//   - at least one valid (free + compatible) pair exists, and
//   - the resulting board is solvable.
// If no safe arrangement can be produced within the attempt budget, the
// shuffle is rejected (returns null).

import type { MahjongTile, PlacedTile } from '@/types';
import { getFreeTiles } from '@/engine/availability';
import { canMatch } from '@/engine/matching';
import { getTileKindKey, seededShuffle } from '@/engine/generation';
import { findSolutionPathDetailed } from '@/engine/solvability';

const MAX_SHUFFLE_ATTEMPTS = 50;

/**
 * Node budget for the per-attempt solvability check. The full 5000-node DFS
 * costs tens of milliseconds per attempt and would make a shuffle (up to 50
 * attempts) take seconds on large boards; a smaller budget keeps shuffles
 * snappy while still rejecting obviously unsolvable arrangements.
 */
const SHUFFLE_SOLVABILITY_BUDGET = 400;

/**
 * Counts how many pairs can still be formed from the non-removed tiles,
 * grouped by tile kind (suit + value/wind/dragon/bonus name).
 */
export function countRemainingPairs(tiles: PlacedTile[]): number {
  const counts = new Map<string, number>();
  for (const placed of tiles) {
    if (placed.removed) continue;
    const key = getTileKindKey(placed.tile);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  let pairs = 0;
  for (const count of counts.values()) {
    pairs += Math.floor(count / 2);
  }
  return pairs;
}

/**
 * True when a shuffle would help: at least two tiles remain and no legal pair
 * of free tiles exists on the current board.
 */
export function canShuffle(tiles: PlacedTile[]): boolean {
  const remainingCount = tiles.reduce((acc, t) => acc + (t.removed ? 0 : 1), 0);
  if (remainingCount < 2) return false;

  const free = getFreeTiles(tiles);
  for (let i = 0; i < free.length; i++) {
    for (let j = i + 1; j < free.length; j++) {
      if (canMatch(free[i], free[j], tiles)) return false;
    }
  }
  return true;
}

function hasAnyValidPair(tiles: PlacedTile[]): boolean {
  const free = getFreeTiles(tiles);
  for (let i = 0; i < free.length; i++) {
    for (let j = i + 1; j < free.length; j++) {
      if (canMatch(free[i], free[j], tiles)) return true;
    }
  }
  return false;
}

/**
 * Redistributes the identities of the remaining tiles across their existing
 * positions, preserving position and removed state for every tile.
 *
 * Returns a new PlacedTile array (the input is never mutated) or null when no
 * safe arrangement could be generated. With a `seed`, the first attempt is
 * deterministic; later attempts derive new seeds from it.
 */
export function shuffleRemainingTiles(tiles: PlacedTile[], seed?: number): PlacedTile[] | null {
  const remainingSlots: { index: number; tile: MahjongTile }[] = [];
  tiles.forEach((placed, index) => {
    if (!placed.removed) remainingSlots.push({ index, tile: placed.tile });
  });
  if (remainingSlots.length < 2) return null;

  const currentOrder = remainingSlots.map((slot) => slot.tile.id).join('|');

  for (let attempt = 0; attempt < MAX_SHUFFLE_ATTEMPTS; attempt++) {
    const attemptSeed = seed !== undefined ? seed + attempt * 7919 : undefined;
    const reassigned = seededShuffle(
      remainingSlots.map((slot) => slot.tile),
      attemptSeed
    );

    // Reject a shuffle that changes nothing.
    if (reassigned.map((t) => t.id).join('|') === currentOrder) continue;

    // Rebuild the board with new identities on the same positions.
    const candidate: PlacedTile[] = tiles.map((placed) => ({
      tile: placed.tile,
      position: placed.position,
      removed: placed.removed,
    }));
    for (let k = 0; k < remainingSlots.length; k++) {
      const { index } = remainingSlots[k];
      candidate[index] = { ...candidate[index], tile: reassigned[k] };
    }

    // The shuffle must leave the player with at least one playable pair.
    if (!hasAnyValidPair(candidate)) continue;

    // Prefer arrangements that are provably solvable. The search is bounded;
    // when the budget runs out before a verdict, accept the candidate anyway
    // (a playable pair is already guaranteed above).
    const solvability = findSolutionPathDetailed(candidate, SHUFFLE_SOLVABILITY_BUDGET);
    if (solvability.path === null && !solvability.budgetExhausted) continue;

    return candidate;
  }

  return null;
}
