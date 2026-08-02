import { describe, it, expect } from 'vitest';
import { layouts } from '@/data/layouts/index';
import { dealBoard } from '@/engine/generation';
import { isTileFree } from '@/engine/availability';

describe('dealer replay', () => {
  it('replaying the deal order clears every board', () => {
    const failures: string[] = [];
    for (const [id, layout] of Object.entries(layouts)) {
      for (const seed of [1, 42, 12345, 999]) {
        const t0 = Date.now();
        const dealt = dealBoard(layout.positions, seed);
        const ms = Date.now() - t0;
        if (!dealt) {
          failures.push(`${id} seed=${seed}: deal failed (${ms}ms)`);
          continue;
        }
        if (dealt.placed.length !== layout.positions.length) {
          failures.push(`${id} seed=${seed}: count ${dealt.placed.length}`);
          continue;
        }
        if (dealt.order.length !== dealt.placed.length / 2) {
          failures.push(`${id} seed=${seed}: order ${dealt.order.length}`);
          continue;
        }
        const working = dealt.placed.map((p) => ({ ...p, position: { ...p.position } }));
        for (const [a, b] of dealt.order) {
          const ta = working.find((p) => p.tile.id === a);
          const tb = working.find((p) => p.tile.id === b);
          if (!ta || !tb) {
            failures.push(`${id} seed=${seed}: missing tile in order`);
            break;
          }
          if (ta.removed || tb.removed) {
            failures.push(`${id} seed=${seed}: tile already removed in order`);
            break;
          }
          if (!isTileFree(ta, working) || !isTileFree(tb, working)) {
            failures.push(`${id} seed=${seed}: pair not free at its turn (${a}, ${b})`);
            break;
          }
          ta.removed = true;
          tb.removed = true;
        }
        const remaining = working.filter((p) => !p.removed).length;
        if (remaining !== 0) failures.push(`${id} seed=${seed}: ${remaining} tiles left after replay`);
        if (ms > 1500) failures.push(`${id} seed=${seed}: slow deal ${ms}ms`);
      }
    }
    expect(failures).toEqual([]);
  });
});
