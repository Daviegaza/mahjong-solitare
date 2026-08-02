import { describe, it, expect } from 'vitest';
import { layouts } from '@/data/layouts/index';
import { assignSolvableTilesToLayout } from '@/engine/generation';
import { findSolutionPath } from '@/engine/solvability';
import { isTileFree } from '@/engine/availability';

describe('dealer2', () => {
  it('dealt boards are solvable with a large budget', () => {
    const failures: string[] = [];
    for (const [id, layout] of Object.entries(layouts)) {
      const dealt = assignSolvableTilesToLayout(layout.positions, 12345)!;
      const t0 = Date.now();
      const path = findSolutionPath(dealt, 2_000_000);
      const ms = Date.now() - t0;
      if (!path) failures.push(`${id}: UNSOLVED with 2M budget (${ms}ms)`);
      else {
        console.log(`${id}: solved in ${ms}ms (${path.length} pairs)`);
        // Replay the path: every pair must be legal (both free at removal time).
        const working = dealt.map((p) => ({ ...p, position: { ...p.position } }));
        for (const [a, b] of path) {
          const ta = working.find((p) => p.tile.id === a)!;
          const tb = working.find((p) => p.tile.id === b)!;
          if (!isTileFree(ta, working) || !isTileFree(tb, working)) {
            failures.push(`${id}: replay failed for ${a} / ${b}`);
            break;
          }
          ta.removed = true;
          tb.removed = true;
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
