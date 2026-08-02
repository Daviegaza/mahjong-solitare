// ─── Free-Tile Detection Engine ─────────────────────────────────────────────
// Determines which tiles are available to be matched:
//   - A tile is free when it is not covered by a tile on a higher layer and
//     not horizontally blocked by tiles on its own layer.
//   - Overlap detection uses axis-aligned bounding-box intersection with the
//     logical tile dimensions (TILE_WIDTH x TILE_HEIGHT).
//   - Removed tiles are never considered.

import type { PlacedTile, TilePosition } from '@/types';

export const TILE_WIDTH = 60;
export const TILE_HEIGHT = 72;

/** Tolerance used when comparing edges, so exact grid adjacency is not treated as overlap. */
const EPSILON = 0.001;

function overlapsVertically(a: TilePosition, b: TilePosition): boolean {
  return (
    a.y < b.y + TILE_HEIGHT - EPSILON &&
    b.y < a.y + TILE_HEIGHT - EPSILON
  );
}

/** True when `a`'s bounding box overlaps `b`'s bounding box. */
function rectsIntersect(a: TilePosition, b: TilePosition): boolean {
  return (
    a.x < b.x + TILE_WIDTH - EPSILON &&
    b.x < a.x + TILE_WIDTH - EPSILON &&
    a.y < b.y + TILE_HEIGHT - EPSILON &&
    b.y < a.y + TILE_HEIGHT - EPSILON
  );
}

/** `a` sits on a higher layer than `b` and overlaps it. */
function covers(a: PlacedTile, b: PlacedTile): boolean {
  return a.position.z > b.position.z && rectsIntersect(a.position, b.position);
}

/** `a` horizontally overlaps the left edge region of `b` on the same layer. */
function blocksLeftOf(a: PlacedTile, b: PlacedTile): boolean {
  if (a.position.z !== b.position.z) return false;
  if (!overlapsVertically(a.position, b.position)) return false;
  return (
    a.position.x < b.position.x - EPSILON &&
    a.position.x + TILE_WIDTH > b.position.x + EPSILON
  );
}

/** `a` horizontally overlaps the right edge region of `b` on the same layer. */
function blocksRightOf(a: PlacedTile, b: PlacedTile): boolean {
  if (a.position.z !== b.position.z) return false;
  if (!overlapsVertically(a.position, b.position)) return false;
  return (
    a.position.x > b.position.x + EPSILON &&
    a.position.x < b.position.x + TILE_WIDTH - EPSILON
  );
}

/** True when `other` prevents `tile` from being free (covers or blocks it). */
function isBlockerOf(other: PlacedTile, tile: PlacedTile): boolean {
  return covers(other, tile) || blocksLeftOf(other, tile) || blocksRightOf(other, tile);
}

/**
 * A tile is covered when any non-removed tile on a strictly higher layer
 * overlaps its bounding box.
 */
export function isTileCovered(tile: PlacedTile, allTiles: PlacedTile[]): boolean {
  if (tile.removed) return false;
  for (const other of allTiles) {
    if (other.removed || other.tile.id === tile.tile.id) continue;
    if (covers(other, tile)) return true;
  }
  return false;
}

/**
 * A tile is left-blocked when a non-removed tile on the same layer overlaps
 * its left edge region horizontally (and overlaps it vertically).
 */
export function isLeftBlocked(tile: PlacedTile, allTiles: PlacedTile[]): boolean {
  if (tile.removed) return false;
  for (const other of allTiles) {
    if (other.removed || other.tile.id === tile.tile.id) continue;
    if (blocksLeftOf(other, tile)) return true;
  }
  return false;
}

/**
 * A tile is right-blocked when a non-removed tile on the same layer overlaps
 * its right edge region horizontally (and overlaps it vertically).
 */
export function isRightBlocked(tile: PlacedTile, allTiles: PlacedTile[]): boolean {
  if (tile.removed) return false;
  for (const other of allTiles) {
    if (other.removed || other.tile.id === tile.tile.id) continue;
    if (blocksRightOf(other, tile)) return true;
  }
  return false;
}

/** A tile is free when it is not removed, not covered, and not blocked on either side. */
export function isTileFree(tile: PlacedTile, allTiles: PlacedTile[]): boolean {
  if (tile.removed) return false;
  return (
    !isTileCovered(tile, allTiles) &&
    !isLeftBlocked(tile, allTiles) &&
    !isRightBlocked(tile, allTiles)
  );
}

/** All non-removed tiles that are currently free. */
export function getFreeTiles(tiles: PlacedTile[]): PlacedTile[] {
  return tiles.filter((tile) => !tile.removed && isTileFree(tile, tiles));
}

/**
 * Returns every non-removed tile that is currently preventing `tile` from
 * being free: tiles covering it from above, plus same-layer tiles blocking
 * it on the left or right.
 */
export function getBlockingTiles(tile: PlacedTile, allTiles: PlacedTile[]): PlacedTile[] {
  if (tile.removed) return [];
  const blockers: PlacedTile[] = [];
  for (const other of allTiles) {
    if (other.removed || other.tile.id === tile.tile.id) continue;
    if (isBlockerOf(other, tile)) blockers.push(other);
  }
  return blockers;
}

/**
 * Returns every non-removed tile that `tile` is currently blocking: tiles it
 * covers from above, plus same-layer tiles it blocks on the left or right.
 */
export function getTilesBlockedBy(tile: PlacedTile, allTiles: PlacedTile[]): PlacedTile[] {
  if (tile.removed) return [];
  const blocked: PlacedTile[] = [];
  for (const other of allTiles) {
    if (other.removed || other.tile.id === tile.tile.id) continue;
    if (isBlockerOf(tile, other)) blocked.push(other);
  }
  return blocked;
}

/** Convenience summariser — returns coverage/lateral-block state + blocker ids. */
export function getBlockingInfo(
  tile: PlacedTile,
  allTiles: PlacedTile[],
): { covered: boolean; leftBlocked: boolean; rightBlocked: boolean; blockerIds: string[] } {
  return {
    covered: isTileCovered(tile, allTiles),
    leftBlocked: isLeftBlocked(tile, allTiles),
    rightBlocked: isRightBlocked(tile, allTiles),
    blockerIds: getBlockingTiles(tile, allTiles).map(t => t.tile.id),
  };
}
