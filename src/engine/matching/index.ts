// ─── Match Validation Engine ─────────────────────────────────────────────────
// Rules:
//   - Both tiles must exist and not be removed.
//   - The two tiles must be different instances (different IDs).
//   - Flowers match any flower; seasons match any season.
//   - All other suits require an exact match (same suit and same
//     value / wind / dragon).

import type { MahjongTile, PlacedTile } from '@/types';
import { isTileFree } from '@/engine/availability';

/**
 * True when two tile definitions can form a pair under the matching rules.
 * Flowers pair with any flower, seasons with any season; every other suit
 * requires an exact value/wind/dragon.
 */
export function areCompatibleTiles(t1: MahjongTile, t2: MahjongTile): boolean {
  if (t1.suit !== t2.suit) return false;
  switch (t1.suit) {
    case 'flowers':
    case 'seasons':
      return true;
    case 'characters':
    case 'bamboo':
    case 'dots':
      return t1.value === t2.value;
    case 'winds':
      return t1.wind === t2.wind;
    case 'dragons':
      return t1.dragon === t2.dragon;
  }
}

/**
 * Structural pair validity: both tiles exist (not removed) and are distinct
 * instances whose definitions are compatible. Board context (freedom) is not
 * considered here.
 */
export function isValidPair(tile1: PlacedTile, tile2: PlacedTile): boolean {
  if (tile1.removed || tile2.removed) return false;
  if (tile1.tile.id === tile2.tile.id) return false;
  return areCompatibleTiles(tile1.tile, tile2.tile);
}

/**
 * A pair can be matched when it is structurally valid AND both tiles are
 * currently free on the board.
 */
export function canMatch(
  tile1: PlacedTile,
  tile2: PlacedTile,
  allTiles: PlacedTile[]
): boolean {
  if (!isValidPair(tile1, tile2)) return false;
  return isTileFree(tile1, allTiles) && isTileFree(tile2, allTiles);
}

/**
 * Enumerates every playable pair on the board (each unordered pair once).
 */
export function findAllValidPairs(tiles: PlacedTile[]): [PlacedTile, PlacedTile][] {
  const pairs: [PlacedTile, PlacedTile][] = [];
  for (let i = 0; i < tiles.length; i++) {
    const a = tiles[i];
    if (a.removed) continue;
    for (let j = i + 1; j < tiles.length; j++) {
      const b = tiles[j];
      if (b.removed) continue;
      if (canMatch(a, b, tiles)) pairs.push([a, b]);
    }
  }
  return pairs;
}
