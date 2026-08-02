// ─── Tile Generation Engine ──────────────────────────────────────────────────
// Builds a full Mahjong set (144 tiles) and assigns it to a layout:
//   - Characters 1-9 (4 copies each = 36)
//   - Bamboo 1-9 (4 copies each = 36)
//   - Dots 1-9 (4 copies each = 36)
//   - 4 Winds (4 copies each = 16)
//   - 3 Dragons (4 copies each = 12)
//   - 4 Flowers (1 copy each = 4)
//   - 4 Seasons (1 copy each = 4)
// Total: 144 tiles.
//
// For layouts with a different (even) position count, whole pairs are removed
// from or added to the base set so that every tile still has a matching pair.

import type { Dragon, MahjongTile, PlacedTile, TilePosition, Wind } from '@/types';
import { getFreeTiles } from '@/engine/availability';

// ─── Seeded PRNG & Shuffle ───────────────────────────────────────────────────

/** Deterministic PRNG (mulberry32). Returns a function producing floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle with an optional deterministic seed. */
export function seededShuffle<T>(input: readonly T[], seed?: number): T[] {
  const arr = [...input];
  const rng = mulberry32(seed ?? Math.floor(Math.random() * 2 ** 31));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ─── Set Construction ────────────────────────────────────────────────────────

const CHARACTER_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const WIND_VALUES: readonly Wind[] = ['east', 'south', 'west', 'north'];
const DRAGON_VALUES: readonly Dragon[] = ['red', 'green', 'white'];
const FLOWER_NAMES = ['plum', 'orchid', 'chrysanthemum', 'bamboo'] as const;
const SEASON_NAMES = ['spring', 'summer', 'autumn', 'winter'] as const;
const COPIES_PER_KIND = 4;
// Flowers and seasons each exist as one physical tile per kind; the pair
// system allows extra copies only when a layout demands more than 144 tiles.
const BONUS_COPIES_PER_KIND = 1;

/** Stable key identifying a tile kind (suit + value/wind/dragon/bonus name). */
export function getTileKindKey(tile: MahjongTile): string {
  const detail = tile.value ?? tile.wind ?? tile.dragon ?? tile.bonusName ?? '';
  return `${tile.suit}:${detail}`;
}

/** Builds the full 144-tile Mahjong set with globally unique IDs. */
function buildBaseSet(): MahjongTile[] {
  const tiles: MahjongTile[] = [];

  for (const suit of ['characters', 'bamboo', 'dots'] as const) {
    for (const value of CHARACTER_VALUES) {
      for (let copy = 0; copy < COPIES_PER_KIND; copy++) {
        tiles.push({
          id: `${suit}:${value}:${copy}`,
          suit,
          value,
          copyIndex: copy,
        });
      }
    }
  }

  for (const wind of WIND_VALUES) {
    for (let copy = 0; copy < COPIES_PER_KIND; copy++) {
      tiles.push({
        id: `winds:${wind}:${copy}`,
        suit: 'winds',
        wind,
        copyIndex: copy,
      });
    }
  }

  for (const dragon of DRAGON_VALUES) {
    for (let copy = 0; copy < COPIES_PER_KIND; copy++) {
      tiles.push({
        id: `dragons:${dragon}:${copy}`,
        suit: 'dragons',
        dragon,
        copyIndex: copy,
      });
    }
  }

  for (const bonusName of FLOWER_NAMES) {
    for (let copy = 0; copy < BONUS_COPIES_PER_KIND; copy++) {
      tiles.push({
        id: `flowers:${bonusName}:${copy}`,
        suit: 'flowers',
        bonusName,
        copyIndex: copy,
      });
    }
  }

  for (const bonusName of SEASON_NAMES) {
    for (let copy = 0; copy < BONUS_COPIES_PER_KIND; copy++) {
      tiles.push({
        id: `seasons:${bonusName}:${copy}`,
        suit: 'seasons',
        bonusName,
        copyIndex: copy,
      });
    }
  }

  return tiles;
}

/** The complete 144-tile Mahjong set. */
export function generateTileSet(): MahjongTile[] {
  return buildBaseSet();
}

/**
 * Removes whole pairs (2 tiles that can be matched together) from the base
 * set so the remaining multiset is still pairable. Used when a layout has
 * fewer than 144 positions.
 *
 * Tiles are grouped by compatibility: suited/honor tiles pair only within
 * their own kind, while all flowers pair with any flower and all seasons
 * with any season — so the 4 flower tiles and the 4 season tiles each form
 * one group.
 */
function removePairs(base: MahjongTile[], pairCount: number, seed?: number): MahjongTile[] {
  const groups = new Map<string, MahjongTile[]>();
  for (const tile of base) {
    const key =
      tile.suit === 'flowers' || tile.suit === 'seasons' ? tile.suit : getTileKindKey(tile);
    const group = groups.get(key);
    if (group) group.push(tile);
    else groups.set(key, [tile]);
  }

  const removedIds = new Set<string>();
  let remaining = pairCount;
  for (const group of seededShuffle([...groups.values()], seed)) {
    if (remaining <= 0) break;
    const removablePairs = Math.min(Math.floor(group.length / 2), remaining);
    for (let p = 0; p < removablePairs; p++) {
      removedIds.add(group[p * 2].id);
      removedIds.add(group[p * 2 + 1].id);
    }
    remaining -= removablePairs;
  }

  return base.filter((tile) => !removedIds.has(tile.id));
}

/**
 * Adds whole pairs (2 extra copies of the same kind) to the base set so every
 * tile still has a matching pair. Used when a layout has more than 144
 * positions. Extra copies get fresh copyIndex values to keep IDs unique.
 */
function addPairs(base: MahjongTile[], pairCount: number, seed?: number): MahjongTile[] {
  const rng = mulberry32(seed ?? Math.floor(Math.random() * 2 ** 31));
  const kinds = new Map<string, MahjongTile>();
  const nextCopyIndex = new Map<string, number>();

  for (const tile of base) {
    const key = getTileKindKey(tile);
    kinds.set(key, tile);
    nextCopyIndex.set(key, Math.max(nextCopyIndex.get(key) ?? 0, tile.copyIndex + 1));
  }

  const result = [...base];
  const kindKeys = [...kinds.keys()];
  for (let i = 0; i < pairCount; i++) {
    const key = kindKeys[Math.floor(rng() * kindKeys.length)];
    const template = kinds.get(key);
    if (!template) continue;
    const next = nextCopyIndex.get(key) ?? 0;
    for (let c = 0; c < 2; c++) {
      const copyIndex = next + c;
      result.push({
        ...template,
        id: `${key}:${copyIndex}`,
        copyIndex,
      });
    }
    nextCopyIndex.set(key, next + 2);
  }

  return result;
}

/**
 * Zips tile definitions with layout positions into placed (non-removed) tiles.
 * If lengths differ, the shorter one wins and a warning is emitted.
 */
export function createPlacedTiles(tiles: MahjongTile[], positions: TilePosition[]): PlacedTile[] {
  const count = Math.min(tiles.length, positions.length);
  if (tiles.length !== positions.length) {
    console.warn(
      `createPlacedTiles: length mismatch (${tiles.length} tiles, ${positions.length} positions); truncating to ${count}`
    );
  }
  const placed: PlacedTile[] = [];
  for (let i = 0; i < count; i++) {
    placed.push({ tile: tiles[i], position: positions[i], removed: false });
  }
  return placed;
}

/**
 * Assigns a full (pairable) set of tiles to the given layout positions.
 *
 * The tile count is adjusted to match the position count in whole pairs: if
 * the layout has fewer positions than the standard 144, pairs are removed
 * from the base set; if more, pairs are added. When `seed` is provided the
 * assignment is fully deterministic. An odd position count is not pairable —
 * the extra position is dropped with a warning.
 */
export function assignTilesToLayout(positions: TilePosition[], seed?: number): PlacedTile[] {
  let layout = positions;
  if (positions.length % 2 !== 0) {
    console.warn(
      `assignTilesToLayout: odd position count (${positions.length}); dropping the last position`
    );
    layout = positions.slice(0, -1);
  }

  const target = layout.length;
  const base = buildBaseSet();
  let chosen: MahjongTile[];

  if (target === base.length) {
    chosen = base;
  } else if (target < base.length) {
    chosen = removePairs(base, (base.length - target) / 2, seed);
  } else {
    chosen = addPairs(base, (target - base.length) / 2, seed);
  }

  const shuffled = seededShuffle(chosen, seed);
  return createPlacedTiles(shuffled, layout);
}

/**
 * True when the tile count matches the position count and every tile has a
 * potential pair (even count).
 */
export function validateTileCount(positions: TilePosition[], tiles: MahjongTile[]): boolean {
  return tiles.length === positions.length && tiles.length % 2 === 0;
}

// ─── Solvable Dealing ────────────────────────────────────────────────────────

/** Key of the match group a tile belongs to (flowers pair with any flower, seasons with any season). */
function getMatchGroupKey(tile: MahjongTile): string {
  if (tile.suit === 'flowers' || tile.suit === 'seasons') return tile.suit;
  return getTileKindKey(tile);
}

/** Builds a unique tile instance from a group template, with a fresh copy index. */
function buildDealtTile(template: MahjongTile, copyIndex: number): MahjongTile {
  const detail = template.value ?? template.wind ?? template.dragon ?? template.bonusName ?? '';
  return {
    ...template,
    id: `${template.suit}:${detail}:${copyIndex}`,
    copyIndex,
  };
}

/**
 * One dealing attempt: repeatedly remove a pair of currently-free positions
 * from the full board and assign both the same tile kind. The removal order
 * is a legal forward play sequence, so the finished board is solvable by
 * construction. Returns null when the deal gets stuck (fewer than two free
 * positions while tiles remain).
 *
 * `order` (when requested) receives the tile ids of every dealt pair in
 * dealing order — the same order is a valid forward clearing sequence.
 */
function dealOnce(
  positions: TilePosition[],
  slots: MahjongTile[],
  seed: number,
  order?: string[][],
): PlacedTile[] | null {
  const rng = mulberry32(seed >>> 0);
  const ordered = seededShuffle(slots, seed);

  const working: PlacedTile[] = positions.map((position, index) => ({
    tile: { id: `deal-slot-${index}`, suit: 'characters', value: 1, copyIndex: 0 },
    position: { ...position },
    removed: false,
  }));

  const copiesPerGroup = new Map<string, number>();

  for (const template of ordered) {
    const free = getFreeTiles(working);
    if (free.length < 2) return null;

    // Pick two distinct free positions deterministically.
    const i = Math.floor(rng() * free.length);
    let j = Math.floor(rng() * (free.length - 1));
    if (j >= i) j += 1;
    const a = free[i];
    const b = free[j];

    const group = getMatchGroupKey(template);
    const copyIndex = copiesPerGroup.get(group) ?? 0;
    copiesPerGroup.set(group, copyIndex + 1);

    a.tile = buildDealtTile(template, copyIndex * 2);
    b.tile = buildDealtTile(template, copyIndex * 2 + 1);
    a.removed = true;
    b.removed = true;
    order?.push([a.tile.id, b.tile.id]);
  }

  return working;
}

/**
 * Assigns tiles to the layout positions such that the board is solvable by
 * construction ("dealing from the solution").
 *
 * The deck is decomposed into match groups (suited / honor kinds, plus one
 * group for all flowers and one for all seasons); pairs of currently-free
 * positions are then removed from the full board in a seeded order and each
 * pair receives the same group, so the dealing order itself is a valid play
 * sequence. Layouts larger than the standard deck receive extra pair slots
 * from random groups.
 *
 * Deterministic for a given seed; if a deal gets stuck the generator retries
 * with derived seeds. Returns null when no deal could be produced.
 */
export function assignSolvableTilesToLayout(
  positions: TilePosition[],
  seed = 1,
): PlacedTile[] | null {
  const layout = positions.length % 2 === 0 ? positions : positions.slice(0, -1);
  if (layout.length === 0) return null;

  const base = buildBaseSet();

  // Pair slots: each match group contributes floor(size / 2) pair templates.
  const groups = new Map<string, MahjongTile[]>();
  for (const tile of base) {
    const key = getMatchGroupKey(tile);
    const group = groups.get(key) ?? [];
    group.push(tile);
    groups.set(key, group);
  }
  const slots: MahjongTile[] = [];
  for (const group of groups.values()) {
    for (let p = 0; p < Math.floor(group.length / 2); p++) {
      slots.push(group[p]);
    }
  }

  // Extra pairs for layouts with more positions than the standard deck.
  if (layout.length > base.length) {
    const extraPairs = (layout.length - base.length) / 2;
    const rng = mulberry32(seed >>> 0);
    const keys = [...groups.keys()];
    for (let i = 0; i < extraPairs; i++) {
      const template = groups.get(keys[Math.floor(rng() * keys.length)])?.[0];
      if (template) slots.push(template, template);
    }
  }

  const needed = layout.length / 2;
  if (slots.length < needed) return null;

  // Retry with derived seeds when a deal gets stuck mid-way.
  for (let attempt = 0; attempt < 12; attempt++) {
    const dealt = dealOnce(layout, slots.slice(0, needed), seed + attempt * 7919);
    if (dealt) {
      // `dealOnce` marks tiles as removed while constructing the board (the
      // removal order is the play sequence); the starting board must have
      // every tile present.
      return dealt.map((placed) => ({ ...placed, removed: false }));
    }
  }
  return null;
}

/** Result of a successful deal: the placed tiles plus the clearing order. */
export interface DealtBoard {
  placed: PlacedTile[];
  /** Forward clearing sequence: tile id pairs in dealing order. */
  order: [string, string][];
}

/**
 * Like `assignSolvableTilesToLayout`, but also returns the dealing order —
 * the tile id pairs in the exact order they were removed during dealing.
 * Replaying that order forward clears the board, which makes it possible to
 * verify solvability without an expensive search.
 */
export function dealBoard(positions: TilePosition[], seed = 1): DealtBoard | null {
  const layout = positions.length % 2 === 0 ? positions : positions.slice(0, -1);
  if (layout.length === 0) return null;

  const base = buildBaseSet();

  // Pair slots: each match group contributes floor(size / 2) pair templates.
  const groups = new Map<string, MahjongTile[]>();
  for (const tile of base) {
    const key = getMatchGroupKey(tile);
    const group = groups.get(key) ?? [];
    group.push(tile);
    groups.set(key, group);
  }
  const slots: MahjongTile[] = [];
  for (const group of groups.values()) {
    for (let p = 0; p < Math.floor(group.length / 2); p++) {
      slots.push(group[p]);
    }
  }

  // Extra pairs for layouts with more positions than the standard deck.
  if (layout.length > base.length) {
    const extraPairs = (layout.length - base.length) / 2;
    const rng = mulberry32(seed >>> 0);
    const keys = [...groups.keys()];
    for (let i = 0; i < extraPairs; i++) {
      const template = groups.get(keys[Math.floor(rng() * keys.length)])?.[0];
      if (template) slots.push(template, template);
    }
  }

  const needed = layout.length / 2;
  if (slots.length < needed) return null;

  // Retry with derived seeds when a deal gets stuck mid-way.
  for (let attempt = 0; attempt < 12; attempt++) {
    const order: string[][] = [];
    const dealt = dealOnce(layout, slots.slice(0, needed), seed + attempt * 7919, order);
    if (dealt) {
      return {
        placed: dealt.map((placed) => ({ ...placed, removed: false })),
        order: order as [string, string][],
      };
    }
  }
  return null;
}
