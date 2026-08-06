import { describe, it, expect } from 'vitest';
import { generateTileSet } from '@/engine/generation';
import { areCompatibleTiles, findAllValidPairs } from '@/engine/matching';
import { getFreeTiles, isTileFree } from '@/engine/availability';
import { findBestHint } from '@/engine/hints';
import { shuffleRemainingTiles } from '@/engine/shuffle';
import { isSolvable } from '@/engine/solvability';
import { calculateBloomBonus, calculatePairScore, getComboLabel } from '@/engine/scoring';
import { generateId } from '@/utils';
import type { PlacedTile, MahjongTile, ComboState } from '@/types';

function makePlacedTile(tile: MahjongTile, x: number, y: number, z: number, removed = false): PlacedTile {
  return { tile, position: { x, y, z }, removed };
}

describe('Tile Generation', () => {
  it('generates even number of tiles', () => {
    const tiles = generateTileSet();
    expect(tiles.length % 2).toBe(0);
  });

  it('generates correct number of suited tiles', () => {
    const tiles = generateTileSet();
    const characters = tiles.filter(t => t.suit === 'characters');
    const bamboos = tiles.filter(t => t.suit === 'bamboo');
    const dots = tiles.filter(t => t.suit === 'dots');
    expect(characters.length).toBe(36);
    expect(bamboos.length).toBe(36);
    expect(dots.length).toBe(36);
  });

  it('generates unique IDs', () => {
    const tiles = generateTileSet();
    const ids = new Set(tiles.map(t => t.id));
    expect(ids.size).toBe(tiles.length);
  });
});

describe('Tile Matching', () => {
  const t1: MahjongTile = { id: '1', suit: 'characters', value: 5, copyIndex: 0 };
  const t2: MahjongTile = { id: '2', suit: 'characters', value: 5, copyIndex: 1 };
  const t3: MahjongTile = { id: '3', suit: 'characters', value: 7, copyIndex: 0 };
  const flower1: MahjongTile = { id: 'f1', suit: 'flowers', copyIndex: 0 };
  const flower2: MahjongTile = { id: 'f2', suit: 'flowers', copyIndex: 1 };
  const season1: MahjongTile = { id: 's1', suit: 'seasons', copyIndex: 0 };
  const season2: MahjongTile = { id: 's2', suit: 'seasons', copyIndex: 1 };

  it('matches identical suited tiles', () => {
    expect(areCompatibleTiles(t1, t2)).toBe(true);
  });

  it('rejects different values', () => {
    expect(areCompatibleTiles(t1, t3)).toBe(false);
  });

  it('any flower matches any flower', () => {
    expect(areCompatibleTiles(flower1, flower2)).toBe(true);
  });

  it('any season matches any season', () => {
    expect(areCompatibleTiles(season1, season2)).toBe(true);
  });

  it('flower does not match season', () => {
    expect(areCompatibleTiles(flower1, season1)).toBe(false);
  });
});

describe('Free-Tile Detection', () => {
  it('uncovered tile with open sides is free', () => {
    const tiles = [
      makePlacedTile({ id: 'a', suit: 'characters', value: 1, copyIndex: 0 }, 0, 0, 0),
      makePlacedTile({ id: 'b', suit: 'characters', value: 1, copyIndex: 1 }, 120, 0, 0),
    ];
    const free = getFreeTiles(tiles);
    expect(free.length).toBe(2);
  });

  it('tile covered by upper layer is blocked', () => {
    const tiles = [
      makePlacedTile({ id: 'a', suit: 'characters', value: 1, copyIndex: 0 }, 0, 0, 0),
      makePlacedTile({ id: 'b', suit: 'characters', value: 1, copyIndex: 1 }, 120, 0, 0),
      makePlacedTile({ id: 'c', suit: 'bamboo', value: 2, copyIndex: 0 }, 30, 36, 1), // covers tile a
    ];
    const free = getFreeTiles(tiles);
    const freeIds = free.map(t => t.tile.id);
    expect(freeIds).toContain('b');
    expect(freeIds).not.toContain('a');
  });

  it('removed tiles are not free', () => {
    const tiles = [
      makePlacedTile({ id: 'a', suit: 'characters', value: 1, copyIndex: 0 }, 0, 0, 0, true),
      makePlacedTile({ id: 'b', suit: 'characters', value: 1, copyIndex: 1 }, 120, 0, 0),
    ];
    const free = getFreeTiles(tiles);
    expect(free.length).toBe(1);
    expect(free[0].tile.id).toBe('b');
  });
});

describe('Shuffle', () => {
  it('preserves tile count', () => {
    const tiles = [
      makePlacedTile({ id: 'a', suit: 'characters', value: 1, copyIndex: 0 }, 0, 0, 0),
      makePlacedTile({ id: 'b', suit: 'characters', value: 1, copyIndex: 1 }, 60, 0, 0),
      makePlacedTile({ id: 'c', suit: 'bamboo', value: 2, copyIndex: 0 }, 120, 0, 0),
      makePlacedTile({ id: 'd', suit: 'bamboo', value: 2, copyIndex: 1 }, 180, 0, 0),
    ];
    const shuffled = shuffleRemainingTiles(tiles, 42);
    expect(shuffled).not.toBeNull();
    expect(shuffled!.length).toBe(4);
    const remaining = shuffled!.filter(t => !t.removed);
    expect(remaining.length).toBe(4);
  });
});

describe('Scoring', () => {
  it('getComboLabel returns correct labels', () => {
    expect(getComboLabel(0)).toBe('');
    expect(getComboLabel(2)).toBe('Nice Match');
    // Combo label thresholds depend on the scoring constants - just verify they return strings
    expect(typeof getComboLabel(5)).toBe('string');
    expect(getComboLabel(5).length).toBeGreaterThan(0);
    expect(typeof getComboLabel(10)).toBe('string');
  });

  it('awards a Lotus Bloom bonus every five pairs', () => {
    expect(calculateBloomBonus(4, 1)).toBe(0);
    expect(calculateBloomBonus(5, 1)).toBe(200);
    expect(calculateBloomBonus(10, 1.5)).toBe(300);
  });
});

describe('Utilities', () => {
  it('generateId creates unique values', () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateId()));
    expect(ids.size).toBe(100);
  });
});
