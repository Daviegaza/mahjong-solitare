// ─── Solvability Validator ───────────────────────────────────────────────────
// Depth-first search with backtracking over free-tile pairs. A board is
// solvable when a sequence of legal matches exists that removes every tile.
// The search is bounded by a node budget (maxDepth, default 5000) so it can
// never run away on pathological boards.

import type { PlacedTile } from '@/types';
import { getFreeTiles } from '@/engine/availability';
import { isValidPair } from '@/engine/matching';

/**
 * Checks structural board integrity:
 *   - every tile id is unique,
 *   - the tile count is even (each tile can have a partner),
 *   - every position has finite coordinates.
 */
export function validateBoard(tiles: PlacedTile[]): { valid: boolean; reason?: string } {
  const seen = new Set<string>();
  for (const placed of tiles) {
    if (seen.has(placed.tile.id)) {
      return { valid: false, reason: `Duplicate tile id: ${placed.tile.id}` };
    }
    seen.add(placed.tile.id);

    const { x, y, z } = placed.position;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
      return {
        valid: false,
        reason: `Invalid position (${x}, ${y}, ${z}) for tile ${placed.tile.id}`,
      };
    }
  }

  if (tiles.length % 2 !== 0) {
    return { valid: false, reason: `Odd tile count: ${tiles.length}` };
  }

  return { valid: true };
}

export type SolvabilityVerdict = 'found' | 'none' | 'exhausted';

/** Result of a bounded solvability search. */
export interface SolutionSearchResult {
  /** Ordered list of tile-id pairs that clears the board, or null. */
  path: [string, string][] | null;
  /** True when the node budget ran out before a verdict was reached. */
  budgetExhausted: boolean;
}

/**
 * Depth-first search that tries every legal pair of free tiles, removing both
 * and recursing. Returns the ordered list of tile-id pairs that clears the
 * board, or null when the board is unsolvable (or the node budget runs out).
 */
export function findSolutionPath(
  tiles: PlacedTile[],
  maxDepth = 5000
): [string, string][] | null {
  return findSolutionPathDetailed(tiles, maxDepth).path;
}

/**
 * Bounded solvability search with an explicit verdict. `'found'` means a
 * clearing path exists, `'none'` means the board is provably unsolvable, and
 * `'exhausted'` means the node budget ran out before a verdict (callers that
 * treat "unknown" differently from "unsolvable" — e.g. the shuffle engine —
 * can distinguish the two cases).
 */
export function findSolutionPathDetailed(
  tiles: PlacedTile[],
  maxDepth = 5000
): SolutionSearchResult {
  const integrity = validateBoard(tiles);
  if (!integrity.valid) return { path: null, budgetExhausted: false };

  // Work on a copy so the caller's tiles are never mutated.
  const working: PlacedTile[] = tiles.map((placed) => ({
    tile: placed.tile,
    position: placed.position,
    removed: placed.removed,
  }));

  let budget = Math.max(1, Math.floor(maxDepth));

  const path: [string, string][] = [];

  const solve = (): SolvabilityVerdict => {
    if (budget <= 0) return 'exhausted';
    budget -= 1;

    const remaining = working.filter((t) => !t.removed);
    if (remaining.length === 0) return 'found';

    // Only free tiles can be matched; check pairs among them.
    const free = getFreeTiles(working);
    const pairs: [PlacedTile, PlacedTile][] = [];
    for (let i = 0; i < free.length; i++) {
      for (let j = i + 1; j < free.length; j++) {
        if (isValidPair(free[i], free[j])) pairs.push([free[i], free[j]]);
      }
    }
    if (pairs.length === 0) return 'none';

    for (const [a, b] of pairs) {
      a.removed = true;
      b.removed = true;
      path.push([a.tile.id, b.tile.id]);
      const result = solve();
      if (result === 'found' || result === 'exhausted') return result;
      path.pop();
      a.removed = false;
      b.removed = false;
    }
    return 'none';
  };

  const verdict = solve();
  return {
    path: verdict === 'found' ? path : null,
    budgetExhausted: verdict === 'exhausted',
  };
}

/** True when a legal sequence of matches exists that clears the whole board. */
export function isSolvable(tiles: PlacedTile[], maxDepth?: number): boolean {
  return findSolutionPath(tiles, maxDepth) !== null;
}
