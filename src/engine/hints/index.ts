// ─── Hint Engine ─────────────────────────────────────────────────────────────
// Finds every legal pair on the board and ranks them by strategic value: how
// many new tiles become free once the pair is removed. A tile becomes free
// when every tile blocking it (covering it from above, or blocking it on the
// same layer) is part of the removed pair.

import type { Hint, PlacedTile } from '@/types';
import { getBlockingTiles } from '@/engine/availability';
import { findAllValidPairs } from '@/engine/matching';

/** Precomputes, for every non-removed tile, the tiles blocking it. */
function computeBlockers(allTiles: PlacedTile[]): Map<string, PlacedTile[]> {
  const blockers = new Map<string, PlacedTile[]>();
  for (const placed of allTiles) {
    if (placed.removed) continue;
    blockers.set(placed.tile.id, getBlockingTiles(placed, allTiles));
  }
  return blockers;
}

/**
 * Counts how many currently-blocked tiles would become free if both tiles of
 * the pair were removed. Tiles that are already free are not counted.
 */
export function countExposedTiles(
  pair: [PlacedTile, PlacedTile],
  allTiles: PlacedTile[]
): number {
  const [a, b] = pair;
  if (a.removed || b.removed) return 0;

  const pairIds = new Set([a.tile.id, b.tile.id]);
  const blockers = computeBlockers(allTiles);

  let exposed = 0;
  for (const placed of allTiles) {
    if (placed.removed || pairIds.has(placed.tile.id)) continue;
    const blocking = blockers.get(placed.tile.id);
    if (!blocking || blocking.length === 0) continue; // already free
    if (blocking.every((blocker) => pairIds.has(blocker.tile.id))) exposed += 1;
  }
  return exposed;
}

function countExposedWithBlockers(
  blockers: Map<string, PlacedTile[]>,
  a: PlacedTile,
  b: PlacedTile
): number {
  const pairIds = new Set([a.tile.id, b.tile.id]);
  let exposed = 0;
  for (const [tileId, blocking] of blockers) {
    if (pairIds.has(tileId)) continue;
    if (blocking.length === 0) continue; // already free
    if (blocking.every((blocker) => pairIds.has(blocker.tile.id))) exposed += 1;
  }
  return exposed;
}

/**
 * Strategic value of a pair: the number of new tiles it exposes. Higher is
 * better — removing the pair unblocks other tiles.
 */
export function calculateStrategicValue(
  pair: [PlacedTile, PlacedTile],
  allTiles: PlacedTile[]
): number {
  return countExposedTiles(pair, allTiles);
}

function buildHint(
  a: PlacedTile,
  b: PlacedTile,
  exposed: number,
  allTiles: PlacedTile[]
): Hint {
  const depth = a.position.z + b.position.z;
  // Rank primarily by exposed tiles; break ties toward higher layers.
  const score = exposed * 100 + depth;
  return {
    tile1Id: a.tile.id,
    tile2Id: b.tile.id,
    score,
    strategicValue: exposed,
    exposesNewTiles: exposed,
  };
}

/**
 * All legal pairs on the board, ranked best-first by strategic value.
 */
export function findAllHints(tiles: PlacedTile[]): Hint[] {
  const pairs = findAllValidPairs(tiles);
  if (pairs.length === 0) return [];

  const blockers = computeBlockers(tiles);
  const hints: Hint[] = pairs.map(([a, b]) =>
    buildHint(a, b, countExposedWithBlockers(blockers, a, b), tiles)
  );
  hints.sort((x, y) => y.score - x.score);
  return hints;
}

/**
 * The best hint on the board, preferring a different pair than the one given
 * in `previousHint`. Returns null when no legal pair exists. If the only
 * legal pair is the previous one, it is returned anyway so the player still
 * gets guidance.
 */
export function findBestHint(tiles: PlacedTile[], previousHint?: Hint): Hint | null {
  const hints = findAllHints(tiles);
  if (hints.length === 0) return null;

  if (previousHint) {
    const samePair = (hint: Hint): boolean =>
      (hint.tile1Id === previousHint.tile1Id && hint.tile2Id === previousHint.tile2Id) ||
      (hint.tile1Id === previousHint.tile2Id && hint.tile2Id === previousHint.tile1Id);
    const alternatives = hints.filter((hint) => !samePair(hint));
    if (alternatives.length > 0) return alternatives[0];
  }

  return hints[0];
}
