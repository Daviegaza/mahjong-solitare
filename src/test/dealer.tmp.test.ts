import { describe, it, expect } from 'vitest';
import { layouts } from '@/data/layouts/index';
import { assignSolvableTilesToLayout, getTileKindKey } from '@/engine/generation';
import { isSolvable } from '@/engine/solvability';
import { findAllValidPairs } from '@/engine/matching';

describe('dealer', () => {
  it('deals solvable boards for every layout and several seeds', () => {
    const failures: string[] = [];
    for (const [id, layout] of Object.entries(layouts)) {
      for (const seed of [1, 42, 12345, 999, 20260802]) {
        const start = Date.now();
        const dealt = assignSolvableTilesToLayout(layout.positions, seed);
        const ms = Date.now() - start;
        if (!dealt) {
          failures.push(`${id} seed=${seed}: dealer returned null`);
          continue;
        }
        if (!isSolvable(dealt)) {
          failures.push(`${id} seed=${seed}: NOT solvable`);
          continue;
        }
        if (dealt.length !== layout.positions.length) {
          failures.push(`${id} seed=${seed}: count ${dealt.length} != ${layout.positions.length}`);
          continue;
        }
        const ids = new Set(dealt.map((p) => p.tile.id));
        if (ids.size !== dealt.length) {
          failures.push(`${id} seed=${seed}: duplicate tile ids`);
          continue;
        }
        // Every remaining kind group must have at least 2 members.
        const groups = new Map<string, number>();
        for (const p of dealt) {
          const key = getTileKindKey(p.tile);
          groups.set(key, (groups.get(key) ?? 0) + 1);
        }
        for (const [key, count] of groups) {
          if (count < 2) failures.push(`${id} seed=${seed}: kind ${key} has ${count} copies`);
        }
        if (ms > 2000) failures.push(`${id} seed=${seed}: slow deal ${ms}ms`);
      }
    }
    expect(failures).toEqual([]);
  });

  it('deals a board with valid pairs immediately', () => {
    const dealt = assignSolvableTilesToLayout(layouts['classic-stack'].positions, 12345)!;
    const pairs = findAllValidPairs(dealt);
    console.log('classic-stack seed 12345 free pairs:', pairs.length);
    expect(pairs.length).toBeGreaterThan(0);
  });
});
